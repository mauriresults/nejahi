import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {academicMark} from "../lib/academicMarks.mjs";
test("original institutional marks restored with local images",()=>{
 for(const id of ["un","undb","polytech","supnum","usia","fm","flsh","iscae","iseri"]){
  const mark=academicMark(id);
  assert.equal(mark.parentName,null);
  assert.ok(existsSync(new URL("../public"+mark.src,import.meta.url)),id);
 }
});
test("unverified colleges use their actual parent identity or a neutral icon",()=>{
 assert.deepEqual(academicMark("fst"),{src:"/institution-marks/un.webp",parentName:"جامعة نواكشوط"});
 assert.equal(academicMark("undbfst").parentName,"جامعة نواذيبو");
 assert.equal(academicMark("usiafc").parentName,"جامعة العلوم الإسلامية بالعيون");
 assert.equal(academicMark("esp").parentName,"مجمع بوليتكنيك");
 assert.equal(academicMark("nbs"),null);
});
