import test from "node:test";
import assert from "node:assert/strict";
import {examVisual,programmeVisual,studyVisual,institutionVisual} from "../lib/cardVisuals.mjs";
test("exam choices distinguish the actual competitions, not publishing metadata",()=>{
 const items=["باكالوريا 2026","ابريفه 2026","نتائج الامتياز - السنة الأولى الإعدادية","كونكور","الامتياز - دخول الثانوية","باكالوريا الدورة التكميلية"];
 assert.deepEqual(items.map(x=>examVisual(x).tone),["green","blue","gold","teal","rose","plum"]);
 assert.equal(examVisual({source:"concours",title:{fr:"Baccalauréat"}}).glyph,"graduation");
});
test("common trunks and subject fields have stable visual categories",()=>{
 assert.deepEqual(["L1-BG","L1-PC","L1-MPI"].map(id=>programmeVisual({id}).glyph),["dna","atom","code"]);
 assert.equal(programmeVisual({ar:"العلوم القانونية",fr:"Droit"}).glyph,"scale");
 assert.equal(studyVisual("2025","year").glyph,"calendar");
 assert.equal(institutionVisual({id:"undb"}).tone,"blue");
});
