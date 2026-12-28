import "server-only";
import { after } from "next/server";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { partition } from "./partition.mjs";

const project="/accounts/a60aa0e4321bdcde83f58320ea828f61/pages/projects/mauri-results";
const site="https://mauri-results.pages.dev";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex").slice(0,32);
async function api(path:string,body?:FormData|string,token=process.env.CLOUDFLARE_API_TOKEN){
  const res=await fetch("https://api.cloudflare.com/client/v4"+path,{
    method:body?"POST":"GET",body,cache:"no-store",redirect:"error",
    signal:AbortSignal.timeout(22000),headers:{Authorization:"Bearer "+token,
      ...(typeof body==="string"?{"Content-Type":"application/json"}:{})}});
  if(!res.ok)throw Error("Cloudflare status "+res.status);
  const data=await res.json();
  if(!data.success)throw Error("Cloudflare operation failed");
  return data.result;
}
async function getJson(url:string){
  const response=await fetch(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error("Asset unavailable");
  return response.json();
}
async function deploy(branch:string,files:Record<string,string>){
  const form=new FormData();
  form.set("branch",branch);form.set("manifest",JSON.stringify(files));
  form.set("commit_message","Validated public results");
  for(const name of ["_headers","_routes.json","_worker.js"]){
    const bytes=await readFile(join(process.cwd(),"cloudflare-pages/public",name),"utf8");
    form.set(name,new Blob([bytes],{type:name.endsWith(".js")?"application/javascript":name.endsWith(".json")?"application/json":"text/plain"}),name);
  }
  const deployment=await api(project+"/deployments",form);
  for(let i=0;i<16;i++){
    await new Promise(r=>setTimeout(r,1800));
    const d=await api(project+"/deployments/"+deployment.id);
    if(d.latest_stage.status==="failure")break;
    if(d.latest_stage.name==="deploy"&&d.latest_stage.status==="success")return d;
  }
  throw Error("Deployment not confirmed");
}
async function publish(source:string) {
  if(!/^upload:[A-Za-z_][A-Za-z0-9_]{1,62}$/.test(source))throw Error("Unknown source");
  const sql=neon(process.env.NEON_DATABASE_URL!);
  const getExam=async()=> (await sql`SELECT source_key,table_name,title_ar,title_fr,description_ar,description_fr,
   year,tone,search_mode,number_column,name_column,score_column,decision_column,track_column,wilaya_column,
   moughataa_column,school_column,centre_column,birth_place_column,birth_date_column,total_rows,created_at,updated_at
   FROM published_exams WHERE source_key=${source} AND is_active`)[0];
  const current=await api(project);
  if(current.production_branch!=="main")throw Error("Unexpected project branch");
  const prior=await api(project+"/deployments/"+current.canonical_deployment.id);
  const files:Record<string,string>={...prior.files};
  if(!files["/404.html"] || !files["/release.json"] || files["/index.html"])throw Error("Unsafe deployment");
  const release=await getJson(site+"/release.json");
  if(release.version!=="v1")throw Error("Unknown release");
  const old=release.exams.find(e=>e.source_key===source);
  if(old){
    for(const p of Object.keys(files))if(p.startsWith("/v1/d/"+old.static_id+"/"))delete files[p];
    release.exams=release.exams.filter(e=>e.source_key!==source);
  }
  // Never carry obsolete ranking data from the previous snapshot.
  delete files["/catalog.json"];
  const exam=await getExam();
  const blobs=new Map<string,string>();
  function add(path:string,value:unknown){
    const json=JSON.stringify(value),key=hash(json+"json");
    if(Buffer.byteLength(json)>2000000)throw Error("Shard too large");
    files[path]=key;blobs.set(key,Buffer.from(json).toString("base64"));
  }
  let probe="";
  if(exam){
    if(source!=="upload:"+exam.table_name)throw Error("Catalog mismatch");
    const centre=exam.search_mode==="concours";
    const column=(key:string,pattern:RegExp)=>{
      const name=exam[key];
      if(!name||!pattern.test(name)||!/^[\p{L}\p{N}_ ]{1,120}$/u.test(name) ||
         [exam.name_column,exam.birth_date_column,exam.birth_place_column,exam.school_column].includes(name))
        throw Error("Public schema not approved");
      return '"'+name+'"::text';
    };
    const fields=[column("number_column",/^(num[ée]?ro|num_|nodoss|numéro_|رقم)/i),
       column("score_column",/^(moy|mgex|mod|total|score|المعدل|المجموع)/i),
       exam.decision_column&&!centre?column("decision_column",/^(decision|décision|kr|القرار)$/i):"null",
       '"rank"',exam.track_column?column("track_column",/^(ts|serie|série|الشعبة)$/i):"null"];
    if(centre)fields.push(column("wilaya_column",/^wilaya/i),column("moughataa_column",/^moughataa/i),column("centre_column",/^centr[e]/i));
    // Return only the selected columns. No names, school, date, or place of birth.
    const rows=await sql.query('SELECT '+fields.join(",")+' FROM public."'+exam.table_name+'"',[],{arrayMode:true});
    const data=partition(exam,rows);
    const id="r"+hash(source+exam.updated_at+JSON.stringify(data));
    const prefix="/v1/d/"+id+"/";
    data.files.forEach((arr,i)=>add(prefix+i+".json",arr));
    if(centre)add(prefix+"centres.json",data.centres);
    probe=prefix+data.files.findIndex(a=>a.length>0)+".json";
    release.exams.push({...exam,static_id:id,stats:data.stats});
  }
  delete release.peakHome;
  // Only publish the public homepage projection, never tokens, storage paths
  // or raw result columns. A stale or incomplete catalogue disables the shortcut.
  if (exam && Date.now()-Date.parse(exam.updated_at)<21600000) {
    try {
      const home=await getJson("https://mauri-results.vercel.app/api/bootstrap?rev="+encodeURIComponent(String(exam.updated_at)));
      const matched=home.exams.length===release.exams.length && home.exams.every(e=>
        release.exams.some(r=>r.source_key===e.source_key && r.year===e.year &&
          (r.updated_at||"")===(e.updated_at||"") && Number(r.total_rows)===Number(e.total_rows)));
      if(matched) {
        release.exams=home.exams.map(e=>({...release.exams.find(r=>r.source_key===e.source_key),...e}));
        const content=home.content.filter(c=>/^(?:ui_(?:show|label)_\w+|developer_\w+|logo|hero_background|footer_banner|home_banner_image|result_card_image|favicon)$/.test(c.content_key))
          .map(({content_key,value})=>({content_key,value}));
        const controls=Object.fromEntries(content.filter(c=>c.content_key.startsWith("ui_")).map(c=>[c.content_key,c.value]));
        release.peakHome={at:Date.now(),content,controls,count:home.count,online:home.online};
      }
    } catch { /* no snapshot is safer than delaying publication */ }
  }
  add("/release.json",release);
  if(Object.keys(files).length>20000)throw Error("Asset capacity reached");
  const {jwt}=await api(project+"/upload-token");
  const pending=[...blobs].map(([key,value])=>({key,value,base64:true,metadata:{contentType:"application/json"}}));
  for(let i=0;i<pending.length;i+=100)await api("/pages/assets/upload",JSON.stringify(pending.slice(i,i+100)),jwt);
  const preview=await deploy("data-validation",files);
  if(preview.environment!=="preview" || !/^https:\/\/[a-z0-9-]+\.mauri-results\.pages\.dev$/.test(preview.url))throw Error("Preview missing");
  for(const path of ["/release.json",probe].filter(Boolean)){
    const data=await getJson(preview.url+path);
    if(hash(JSON.stringify(data)+"json")!==files[path])throw Error("Mismatch");
  }
  if(JSON.stringify(await getExam())!==JSON.stringify(exam) ||
    (await api(project)).canonical_deployment.id!==prior.id)throw Error("Concurrent publication");
  await deploy("main",files);
}
export function scheduleAssets(source:string){
  if(process.env.VERCEL_ENV!=="production"||!process.env.CLOUDFLARE_API_TOKEN)return "unconfigured";
  after(async()=>{try{await publish(source);}catch{console.error("Pages publication failed. Check catalogue revisions.");}});
  return "queued";
}
