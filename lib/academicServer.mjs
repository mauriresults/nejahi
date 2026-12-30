import "server-only";
import fs from "node:fs";
import path from "node:path";
import catalogue from "../data/academic/index.json";
export function loadAcademicInstitution(id){
  if(!catalogue.institutions.some(i=>i.id===id))return null;
  return JSON.parse(fs.readFileSync(path.join(process.cwd(),"public","academic-catalogue",id+".json"),"utf8"));
}
