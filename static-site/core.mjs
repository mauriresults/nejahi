export function sqlFor(t,part=0,parts=1){
const col=s=>{if(!s)return "NULL";if(!/^[\p{L}\p{M}\d_ ]+$/u.test(s))throw Error("column");return '"'+s+'"'}
const c=t.search_mode==="concours",n=col(t.number_column),q=col(t.score_column),k=c?'NULL':col(t.decision_column)
const w=c?[t.wilaya_column,t.moughataa_column,t.centre_column].map(v=>'trim('+col(v)+'::text)').join(','):'NULL::text,NULL::text,NULL::text'
const tag=c?"NULL":col(t.track_column), extra=t.id==="e426"?'trim("CENTRE_AR"::text)':'NULL'
const rank=c?'NULL':'"rank"'
return 'WITH a AS (SELECT btrim('+n+'::text)::bigint AS num, '+q+'::text AS sc, '+k+'::text AS d, '+rank+' AS r, '+tag+'::text AS tr, '+extra+' AS ext, '+w.replace(/^(.+?)$/, '$1')+' FROM public.'+col(t.table_name)+') , b(num,sc,d,r,tr,ext,w,m,z) AS (SELECT * FROM a) SELECT '+(c?'w,m,z':'num%256 AS p')+',json_agg(json_build_array(num,sc,d,r,tr,ext) order by num,ext,sc,r)::text AS batch FROM b WHERE '+(c?'mod(abs(hashtext(coalesce(z, \'\'))::bigint),':'mod(num,')+parts+')='+part+' GROUP BY '+(c?'1,2,3':'1')
}
export function assemble(t,groups){
  const files={}, centres=[], tops=[], simple=t.search_mode!=="concours";
  const stats={id:t.id,year:t.year,ar:t.title_ar,fr:t.title_fr,centre:!simple,count:0,passed:0,known:0,top:[],duplicates:0};
  if(!/^[a-zA-Z0-9_]+$/.test(t.id))throw Error("Invalid exam id");
  groups.sort((a,b)=>simple? +a.p- +b.p : JSON.stringify([a.w,a.m,a.z]).localeCompare(JSON.stringify([b.w,b.m,b.z]),'ar'));
  const digits=x=>String(x??'').trim().replace(/[٫,]/g,'.');
  const classify=x=>{
    const s=String(x||'').trim().toLowerCase();
    if(/^(admis(\(e\)|e)?|ناجح|ناجحة)$/.test(s))return 1;
    if(/^(ajourné(\(e\)|e)?|راسب|راسبة)$/.test(s))return 2;
    if(/abs|غائب/.test(s))return 3;
    if(/session|تكميل/.test(s))return 4;
    if(/annul|elimin|إلغاء/.test(s))return 5;
    return 0
  };
  for(const g of groups){
    const p=simple?+g.p:centres.length;
    if(!simple){
      if(!g.w||!g.m||!g.z)throw Error("Missing centre "+t.id);
      centres.push([g.w,g.m,g.z])
    }
    const list=JSON.parse(g.batch);
    const repeated=new Set();
    const seen=new Set();
    for(const [id] of list){if(seen.has(id))repeated.add(id);seen.add(id)}
    const rows=list.map(([id,raw,decision,rank,track,extra])=>{
      if(!Number.isSafeInteger(id)||id<0||(simple&&id%256!==p))throw Error("Invalid number");
      let sc=digits(raw);
      if(!/^\d{1,5}(\.\d{1,24})?$/.test(sc))sc='';else sc=(Math.round((Number(sc)+1e-10)*100)/100).toFixed(2);
      const code=classify(decision),r=Number.isSafeInteger(+rank)&&+rank>0?+rank:0;
      stats.count++;
      if(code===1)stats.passed++;
      if(code)stats.known++;
      if(sc!==''&&code!==3&&code!==5&&!repeated.has(id)){
        tops.push([id,sc,!simple?p:null]);
      }
      const tr=String(track??'').trim();
      return [id,sc,code,r,/^[a-zA-Z0-9 -]{1,12}$/.test(tr)?tr:'',repeated.has(id)?extra||'':'']
    });
    stats.duplicates+=repeated.size;
    const file='d/'+t.id+'/'+p+'.json';
    if(files[file])throw Error("Duplicate shard");
    files[file]=JSON.stringify(rows);
  }
  if(!stats.count||Number(t.total_rows)&&stats.count!==+t.total_rows)throw Error("Row count "+t.id+" "+stats.count);
  if(simple)for(let i=0;i<256;i++)files['d/'+t.id+'/'+i+'.json']??='[]';
  else files['d/'+t.id+'/centres.json']=JSON.stringify(centres);
  stats.top=tops.sort((a,b)=>+b[1]- +a[1]||a[0]-b[0]).slice(0,10);
  return {files,stats}
}
export const known=[
  {
    "table_name": "brevet_2026",
    "year": "2026",
    "search_mode": "simple",
    "number_column": "Numéro",
    "score_column": "Moyg",
    "decision_column": "Decision",
    "centre_column": "Centre",
    "total_rows": 75694,
    "id": "bepc26",
    "track_column": null,
    "title_ar": "ابريفه",
    "title_fr": "BEPC"
  },
  {
    "table_name": "concour_2026",
    "year": "2026",
    "search_mode": "concours",
    "number_column": "Numéro_C1AS",
    "score_column": "TOTAL",
    "decision_column": null,
    "centre_column": "Centre Examen_AR",
    "total_rows": 121140,
    "id": "c26",
    "track_column": null,
    "wilaya_column": "WILAYA_AR",
    "moughataa_column": "MOUGHATAA_AR",
    "title_ar": "كونكور",
    "title_fr": "Concours"
  },
  {
    "table_name": "results_bac_2026",
    "year": "2026",
    "search_mode": "simple",
    "number_column": "Num_Bac",
    "score_column": "Moy_Bac",
    "decision_column": "Decision",
    "centre_column": "Centre Examen  FR",
    "total_rows": 64532,
    "id": "bac26",
    "track_column": "SERIE",
    "title_ar": "الباكالوريا",
    "title_fr": "Baccalauréat"
  },
  {
    "table_name": "results_bac_ses_2026",
    "year": "2026",
    "search_mode": "simple",
    "number_column": "NUM_BAC",
    "score_column": "MOY_BAC_SESSION",
    "decision_column": "DECISION",
    "centre_column": "CENTRE_AR",
    "total_rows": 6639,
    "id": "s26",
    "track_column": "SERIE",
    "title_ar": "الدورة التكميلية",
    "title_fr": "Session complémentaire"
  },
  {
    "table_name": "results_concours_exe_2026",
    "year": "2026",
    "search_mode": "simple",
    "number_column": "NODOSS",
    "score_column": "Mgex",
    "decision_column": "Decision",
    "centre_column": "CENTRE_AR",
    "total_rows": 6246,
    "id": "e126",
    "track_column": "SERIE",
    "title_ar": "الامتياز · الأولى إعدادية",
    "title_fr": "Excellence · 1AS"
  },
  {
    "table_name": "results_excellence_4as_2026",
    "year": "2026",
    "search_mode": "simple",
    "number_column": "NODOSS",
    "score_column": "Mgex",
    "decision_column": "Decision",
    "centre_column": "CENTRE_AR",
    "total_rows": 2435,
    "id": "e426",
    "track_column": "SERIE",
    "title_ar": "الامتياز · الرابعة إعدادية",
    "title_fr": "Excellence · 4AS"
  },
  {
    "table_name": "bac_results",
    "year": "2025",
    "number_column": "Numero",
    "score_column": "MOD",
    "decision_column": "KR",
    "centre_column": "MD",
    "search_mode": "simple",
    "id": "bac25",
    "track_column": "TS",
    "total_rows": 53148,
    "title_ar": "الباكالوريا",
    "title_fr": "Baccalauréat"
  },
  {
    "table_name": "brevet_results",
    "year": "2025",
    "number_column": "Num_Bepc",
    "score_column": "Moyenne_Bepc",
    "decision_column": "Decision",
    "centre_column": "Centre",
    "search_mode": "simple",
    "id": "bepc25",
    "track_column": null,
    "total_rows": 74821,
    "title_ar": "ابريفه",
    "title_fr": "BEPC"
  },
  {
    "table_name": "concours_results_view",
    "year": "2025",
    "number_column": "Numéro_C1AS",
    "score_column": "total_num",
    "decision_column": null,
    "centre_column": "Centre Examen_AR",
    "search_mode": "concours",
    "id": "c25",
    "track_column": null,
    "wilaya_column": "WILAYA_AR",
    "moughataa_column": "MOUGHATAA_AR",
    "total_rows": 117624,
    "title_ar": "كونكور",
    "title_fr": "Concours"
  },
  {
    "table_name": "excellence_1as_results",
    "year": "2025",
    "number_column": "Num_Excellence_1AS",
    "score_column": "Mgex",
    "decision_column": "Decision",
    "centre_column": "CENTRE_AR",
    "search_mode": "simple",
    "id": "e125",
    "track_column": "SERIE",
    "total_rows": 6896,
    "title_ar": "الامتياز · الأولى إعدادية",
    "title_fr": "Excellence · 1AS"
  },
  {
    "table_name": "bac_session2_results",
    "year": "2025",
    "number_column": "NODOSS",
    "score_column": "Moy Bac_Session",
    "decision_column": "Decision",
    "centre_column": "Centre Examen_AR",
    "search_mode": "simple",
    "id": "s25",
    "track_column": "SERIE",
    "total_rows": 7072,
    "title_ar": "الدورة التكميلية",
    "title_fr": "Session complémentaire"
  }
]
