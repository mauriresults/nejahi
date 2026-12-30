import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {pathwayOptions,buildAcademicDirectory,programmeContext,searchProgramme} from "../lib/academicDirectory.mjs";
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

test("current Mesar pathways preserve all available levels and stage-only semesters",()=>{
  const fst=read("public/academic-catalogue/fst.json");
  const pathway=fst.programmes.find(p=>p.id==="L3-B(PBMP)");
  assert.deepEqual(pathway.periods.map(t=>t.term),["S5","S6"]);
  const paths=pathwayOptions(pathway,fst.programmes);
  assert.deepEqual(paths.map(path=>path.map(p=>p.id)),[["L1-BG","L2-Bio","L3-B(PBMP)"]]);
  assert.deepEqual(paths[0].flatMap(p=>p.periods.map(t=>t.term)),["S1","S2","S3","S4","S5","S6"]);
  const multi=fst.programmes.find(p=>p.id==="L3-ABC");
  assert.deepEqual(pathwayOptions(multi,fst.programmes).map(path=>path.map(p=>p.id)),[["L1-BG","L2-ABC","L3-ABC"],["L1-PC","L2-ABC","L3-ABC"]]);
  for (const path of pathwayOptions(multi,programmeContext(multi,fst.programmes))) assert.equal(new Set(path.flatMap(p=>p.periods.map(t=>t.term))).size,6);
  const geology=fst.programmes.find(p=>p.id==="L3-GA(PGM)").periods.find(t=>t.term==="S6");
  assert.equal(geology.status,"review");assert.ok(geology.subjects.length>0);assert.ok(geology.subjects.every(s=>s.weight==null));
  const supnum=read("public/academic-catalogue/supnum.json");
  assert.equal(supnum.programmes.find(p=>p.id==="RSS").periods.find(t=>t.term==="S6").status,"stage");
  assert.ok(catalogue.programmes.reduce((n,p)=>n+p.subjectCount,0)>=4900);
});
test("official orientation statistics match the source totals and year metadata",()=>{
  const summaries=read("data/academic/orientation-stats.json");
  for(const s of summaries){
    const data=read("public/orientation-stats/"+s.degree+"-"+s.year+".json");
    assert.deepEqual(data.summary,s);
    assert.equal(data.rows.length,s.rows);
    assert.equal(data.rows.reduce((n,r)=>n+r.count,0),s.students);
    assert.ok(data.rows.every(r=>r.code&&r.series&&Number.isInteger(r.count)&&r.count>=0));
  }
  assert.equal(summaries.find(s=>s.year===2026&&s.degree==="lic").students,12856);
  assert.equal(summaries.find(s=>s.year===2026&&s.degree==="master").students,1790);
});

 test("all academic institutions appear once in the real university directory and every legacy match is scoped",()=>{
 const directory=buildAcademicDirectory(catalogue,read("data/academic/groups.json"));
 const members=directory.flatMap(g=>g.children.map(i=>i.id));
 assert.equal(members.length,34);assert.equal(new Set(members).size,34);
 assert.ok(directory.find(g=>g.id==="un").children.some(i=>i.id==="fst"));
 const legacy=read("data/academic/legacy-map.json");
 for(const map of Object.values(legacy)){assert.ok(catalogue.institutions.some(i=>i.id===map.institution));if(map.programme)assert.ok(catalogue.programmes.some(p=>p.institution===map.institution&&p.id===map.programme));}
 assert.ok(searchProgramme(catalogue.programmes.find(p=>p.id==="L1-MPI"),catalogue.institutions.find(i=>i.id==="fst"),"MPIC"));
 });
 test("public orientation routes never expose generic subject lists or source labels",()=>{
 for(const path of ["app/orientation/[id]/page.jsx","components/orientation/SpecialtyGuideExplorer.jsx","components/orientation/AcademicCatalogue.jsx","components/orientation/AcademicProgrammeDetail.jsx","components/orientation/OrientationHub.jsx","components/orientation/OrientationStats.jsx","components/orientation/OrientationExplorer.jsx"]){const text=fs.readFileSync(new URL("../"+path,import.meta.url),"utf8");assert.doesNotMatch(text,/guide\.subjects|مواد تُدرّس عادة|المصدر:|مصدر المعدلات|https:\/\/mesar\.org/);}
 });
