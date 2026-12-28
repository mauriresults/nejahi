import {normalizeCandidateNumber} from "./candidateNumber.js";
import {assets,bootstrap} from "./bootstrap.mjs";
import {busy,backoff} from "./traffic.mjs";

const decisions=["","Admis","Ajourné","Absent","Sessionnaire","Annulé"];
const shards=new Map(), requests=new Map();
let blocked=0, failures=0, active=0, nextFallback=0;

export function selectRows(rows,key) {
  if(!Array.isArray(rows)) throw Error("Invalid shard");
  return rows.filter(row=>Array.isArray(row) && String(row[0])===key).map(row=>{
    if(row.length!==6 || !/^\d+(?:\.\d+)?$/.test(row[1]) ||
       !Number.isInteger(row[2]) || decisions[row[2]]===undefined ||
       !Number.isInteger(row[3]) || row[3]<0) throw Error("Invalid score");
    return row;
  });
}

function single(map,key,load,keep=false){
  if(map.has(key)) return map.get(key);
  const task=Promise.resolve().then(load);
  map.set(key,task);
  task.then(()=>{if(!keep)map.delete(key)},()=>map.delete(key));
  if(keep && map.size>24) map.delete(map.keys().next().value);
  return task;
}

async function read(path,cache=true) {
  if(Date.now()<blocked) throw Error("Asset cooldown");
  return single(cache?shards:requests,path,async()=>{
    try {
      const r=await fetch(assets+path,{credentials:"omit",redirect:"error",
        cache:cache?"default":"no-store",signal:AbortSignal.timeout(4000)});
      if(!r.ok || !r.headers.get("content-type")?.includes("application/json")) throw Error("Unavailable");
      const data=await r.json();
      if (cache) failures=0;
      return data;
    }catch(e){
      if(++failures>=2) blocked=Date.now()+30000;
      throw e;
    }
  },cache);
}

async function snapshot(source) {
  const current=await bootstrap();
  const exam=current.exams.find(x=>x.source_key===source);
  if(!exam) return {withdrawn:true};
  const release=await read("/release.json",false);
  const entry=release.exams.find(x=>x.source_key===source);
  if(!entry || !/^[a-zA-Z0-9_-]+$/.test(entry.static_id) ||
      !/^[a-zA-Z0-9_-]+$/.test(release.version) || entry.year!==exam.year ||
      Number(entry.total_rows)!==Number(exam.total_rows) ||
      Date.parse(entry.updated_at||"2000-01-01")!==Date.parse(exam.updated_at||"2000-01-01")) return null;
  return {exam,base:"/"+release.version+"/d/"+entry.static_id+"/"};
}

export async function locations(source) {
  try {
    const release=await snapshot(source);
    if(!release?.exam || release.exam.search_mode!=="concours")return null;
    return await read(release.base+"centres.json");
  } catch {return null}
}

function project(exam,[n,score,decision,rank,track,label],place) {
  const row={ [exam.number_column]:String(n),[exam.score_column]:score,rank:rank||null };
  if(exam.decision_column && !place) row[exam.decision_column]=decisions[decision];
  if(exam.track_column)row[exam.track_column]=track;
  if(exam.centre_column)row[exam.centre_column]=place?.[2]||label;
  if(place){
    row[exam.wilaya_column]=place[0];row[exam.moughataa_column]=place[1];
    if(exam.source_key==="concours") {
      delete row.NODOSS;
      row["Numéro_C1AS"]=String(n);row.TOTAL=score;
    }
  }
  return row;
}

// Exact, private lookup only for fields that cannot be distributed as static data.
// Do not retry private requests or fan out to other providers during an outage.
let recent={}, privateCooldown=0;
async function exact(path,fallback,signal,explicit=false) {
  signal?.throwIfAborted();
  if((busy() && fallback && !explicit) || active>=3) {
    if(fallback)return fallback;
    throw Error("Busy");
  }
  try {
    const rows=await single(requests,path,async()=>{
      active++;
      try{
        const r=await fetch(path,{cache:"no-store",signal:AbortSignal.timeout(5500)});
        if(r.status===404)return [];
        if(!r.ok)throw Error("Unavailable");
        const data=await r.json();
        if(!Array.isArray(data.rows))throw Error("Malformed response");
        return data.rows;
      }finally{active--}
    });
    signal?.throwIfAborted();
    return rows;
  }catch(e){
    signal?.throwIfAborted();
    privateCooldown=Date.now()+60000;
    backoff();
    if(fallback)return fallback;
    throw e;
  }
}

export async function search(source,value,place,signal){
  const key=normalizeCandidateNumber(value);
  if(!key || !/^(?:bac|brevet|bac_session|excellence_1as|concours|upload:[A-Za-z_][A-Za-z0-9_]{1,62})$/.test(source))return [];
  const token=source.replace(/^upload:/,"upload--");
  const path=place ? ["/api/concours-number",token,...place.map(encodeURIComponent),key].join("/")
    : "/api/result-number/"+token+"/"+key;
  let rows=null, releaseReady=false;
  try {
    const release=await snapshot(source);
    if(release?.withdrawn) return [];
    if(release && (release.exam.search_mode==="concours")===Boolean(place)){
      let index=Number(BigInt(key)%BigInt(256));
      if(place){
        const options=await read(release.base+"centres.json");
        index=options.findIndex(arr=>arr.length===3 && arr.every((s,i)=>s===place[i]));
      }
      if(index>=0){
        const data=await read(release.base+index+".json");
        releaseReady=!(await bootstrap()).emergency;
        rows=selectRows(data,key).map(row=>project(release.exam,row,place));
        // A centre index carries the printed number only. NODOSS remains valid via API.
        if(!rows.length && !place && key.length<16)return [];
        if(!rows.length)rows=null;
      }
    }
  }catch{
    // A short, bounded fallback for a failed file. Do not flood Neon.
    if(busy() || nextFallback>Date.now())throw Error("Static data unavailable");
    nextFallback=Date.now()+15000;
  }
  signal?.throwIfAborted();
  // During a surge retain private access on intentional repeat, without
  // recording the number in persistent storage or caching personal replies.
  if (rows && busy() && rows.length===1 && releaseReady) {
    const repeat=recent.path===path && Date.now()-recent.at<60000;
    recent={path,at:Date.now()};
    if(repeat && Date.now()>=privateCooldown) return exact(path,rows,signal,true);
  }
  return exact(path,rows,signal);
}
