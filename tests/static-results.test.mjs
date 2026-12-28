import assert from "node:assert/strict";
import test from "node:test";
import {partition} from "../lib/partition.mjs";
import {selectRows,search,locations} from "../lib/edgeSearch.mjs";
import {resetHome} from "../lib/bootstrap.mjs";
import {limit} from "../lib/pressure.js";

test("publish only scores with validated counts, maintain duplicate ranks",()=>{
  const data=partition({total_rows:2},[["١٢","9,50","Sessionnaire",7,"LM"],["12","10.20","Admis",3,"SN"]]);
  assert.deepEqual(selectRows(data.files[12],"12"),[[12,"9.50",4,7,"LM",""],[12,"10.20",1,3,"SN",""]]);
  assert.deepEqual(data.stats,{count:2,known:2,passed:1});
  assert.throws(()=>partition({total_rows:2},[["1","10","",1]]));
  assert.throws(()=>partition({total_rows:1},[["1","secret","",1]]));
});
test("separate duplicate numbers by centre, reject invalid score payload",()=>{
  const data=partition({search_mode:"concours",total_rows:2},[["12","123","",7,null,"w","m","A"],["12","124","",5,null,"w","m","B"]]);
  assert.equal(data.centres.length,2);
  assert.equal(data.files[1][0][1],"124");
  assert.throws(()=>selectRows([[12,"15.5",1,1,"T","","private"]],"12"));
});
test("offline Neon, deduplication, non-match, version change and recovery",async t=>{
  let calls=0,privateCalls=0,revision="2026-12-28T00:00:00Z",outage=false,active=true;
  const exam={year:"2026",source_key:"upload:test",search_mode:"simple",number_column:"num",score_column:"score",decision_column:"decision",total_rows:1,updated_at:revision};
  const result={...exam,static_id:"sample"};
  t.mock.method(globalThis,"fetch",async u=>{
    if(u==="/api/bootstrap")return outage?new Response(null,{status:503}):Response.json({exams:active?[{...exam,updated_at:revision}]:[]});
    if(u.endsWith("release.json"))return Response.json({version:"v1",exams:[result]});
    if(u.endsWith("/12.json")){calls++;return Response.json([[12,"11.50",1,8,"",""]])}
    if(u.startsWith("/api/result-number/")){privateCalls++;return Response.json({rows:[{num:12,score:"12.75"}]})}
    throw Error("Unexpected request");
  });
  assert.deepEqual(await search(exam.source_key,"268"),[]);
  assert.equal(privateCalls,0);
  revision="2026-12-28T12:12:12Z";resetHome();
  assert.equal((await search(exam.source_key,"12"))[0].score,"12.75");
  active=false;resetHome();assert.deepEqual(await search(exam.source_key,"12"),[]);
  outage=true;resetHome();
  assert.deepEqual(await search(exam.source_key,"12"),[]);
  active=true;revision=exam.updated_at;outage=false;resetHome();
  await search(exam.source_key,"268");
  outage=true;resetHome();
  const all=await Promise.all(Array.from({length:500},()=>search(exam.source_key,"٠۱۲")));
  assert.ok(all.every(a=>a[0].score==="11.50" && a[0].rank===8 && !a[0].name));
  assert.equal(privateCalls,1);assert.equal(calls,1);resetHome();
});
test("rate limit stays private",()=>{
  const req=new Request("https://example.test");
  assert.equal(limit(req,"smoke",1),null);
  assert.equal(limit(req,"smoke",1).status,429);
});
test("accept long decimal source scores, retain SQL order and omit decision reasons",()=>{
  const data=partition({total_rows:3},[
    ["12","11,134567891","Annulation de l’examen",8,"LM"],
    ["13","11.135678912","Examen-Annulé-Téléphone",7,"LM"],
    ["14","11.134567892","Eliminé",6,"LM"]
  ]);
  assert.deepEqual(data.files[12][0],[12,"11.13",5,8,"LM",""]);
  assert.deepEqual(data.files[13][0],[13,"11.14",5,7,"LM",""]);
  assert.deepEqual(data.files[14][0],[14,"11.13",5,6,"LM",""]);
  assert.throws(()=>partition({total_rows:1},[["14","12.3e2","",2]]));
});

import {announcement,peakHome} from "../lib/traffic.mjs";
test("announcement guard expires and accepts only a recent complete snapshot",()=>{
 const now=Date.now(),exams=[{source_key:"upload:exam",updated_at:new Date(now).toISOString()}];
 const release={version:"v1",exams,peakHome:{at:now,content:[],controls:{}}};
 assert.equal(announcement(exams,now),true);
 assert.equal(announcement(exams,now-1),false);
 assert.equal(announcement(exams,now+21600000),false);
 assert.equal(peakHome(release,now).peak,true);
 assert.equal(peakHome(release,now+1800000),null);
 assert.equal(peakHome({...release,version:"v2"},now),null);
 assert.equal(peakHome({...release,exams:[]},now),null);
});

import {sameCatalogue} from "../lib/releaseMatch.mjs";
test("Neon release dates match across JSON formats without accepting a stale exam",()=>{
 const e={source_key:"upload:test",year:"2026",total_rows:42,updated_at:"2026-08-12T21:00:30.113409+00:00"};
 assert.ok(sameCatalogue([e],[{...e,updated_at:new Date(e.updated_at)}]));
 assert.ok(!sameCatalogue([e],[{...e,updated_at:"2026-08-12T21:00:30.114Z"}]));
 assert.ok(!sameCatalogue([e],[{...e,total_rows:43}]));
 assert.ok(!sameCatalogue([e],[]));
});
