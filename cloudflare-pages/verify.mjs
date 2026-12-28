import assert from "node:assert/strict";
const official="https://mauri-results.vercel.app";
const assets="https://mauri-results.pages.dev";
async function get(url){
  for(let i=0;i<2;i++){
    try{
      const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
      assert.ok(r.ok,"HTTP "+r.status);
      return r;
    }catch(err){if(i)throw err;await new Promise(resolve=>setTimeout(resolve,1500));}
  }
}
const home=await (await get(official+"/")).text();
assert.ok(home.includes("MauriResults") && home.includes('id="years"'));
const {exams}=await (await get(official+"/api/bootstrap")).json();
const release=await (await get(assets+"/release.json")).json();
assert.ok(exams.length && exams.length===release.exams.length);
for(const exam of exams){
  const row=release.exams.find(r=>r.source_key===exam.source_key);
  assert.ok(row && row.year===exam.year && (row.updated_at?Date.parse(row.updated_at):0)===(exam.updated_at?Date.parse(exam.updated_at):0));
  assert.match(row.static_id,/^[a-zA-Z0-9_-]+$/);
  const r=await get(assets+"/"+release.version+"/d/"+row.static_id+"/0.json");
  assert.match(r.headers.get("x-robots-tag")||"",/noindex/);
  const rows=await r.json();
  assert.ok(Array.isArray(rows)&&rows.every(r=>r.length===6 && Number.isSafeInteger(r[0]) && typeof r[1]==="string" && Number.isInteger(r[2]) && Number.isInteger(r[3])));
}
console.log("Official home, catalogue and asset probes OK",exams.length);
