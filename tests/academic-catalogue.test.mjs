import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = path => JSON.parse(fs.readFileSync(new URL("../"+path,import.meta.url),"utf8"));
const catalogue = read("data/academic/index.json");
test("academic catalogue joins each unique programme to a valid institution and source",()=>{
  const institutions=new Set(catalogue.institutions.map(x=>x.id));
  const keys=new Set();
  for(const item of catalogue.programmes){
    assert.ok(institutions.has(item.institution));
    assert.ok(item.ar&&item.fr&&item.degree);
    assert.ok(item.source.startsWith("https://mesar.org/ar/etablissements/"));
    const key=item.institution+":"+item.id; assert.ok(!keys.has(key)); keys.add(key);
    assert.ok(Number.isInteger(item.subjectCount)&&item.subjectCount>=0);
  }
  assert.ok(keys.size>=250);
});
test("curricula match the index, and no fabricated scores or subjects are added",()=>{
  for(const institution of catalogue.institutions){
    const detail=read("public/academic-catalogue/"+institution.id+".json");
    assert.equal(detail.institution.id,institution.id);
    const entries=catalogue.programmes.filter(p=>p.institution===institution.id);
    assert.equal(detail.programmes.length,entries.length);
    for(const item of detail.programmes){
      const indexed=entries.find(p=>p.id===item.id);assert.ok(indexed);
      assert.equal(item.periods.reduce((n,p)=>n+p.subjects.length,0),indexed.subjectCount);
      for(const period of item.periods) for(const subject of period.subjects){assert.ok(subject.name); if(subject.weight!=null)assert.ok(Number.isFinite(subject.weight));}
      assert.ok(!("lastScore" in item));
    }
  }
});
