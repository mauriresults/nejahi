import { normalizeCandidateNumber } from "./candidateNumber.js";

// No arbitrary object serialization. Keep only the six public scalar fields.
function decision(value) {
  const v=String(value||"").trim().toLowerCase();
  if (!v) return 0;
  if (/^(admis(e)?|ناجح|ناجحة)$/.test(v)) return 1;
  if (/^(ajourn[ée]e?|راسب|راسبة)$/.test(v)) return 2;
  if (/^(absent[e]?|غائب)$/.test(v)) return 3;
  if (/^(sessionnaire|دورة تكميلية|دورة استدراكية)$/.test(v)) return 4;
  if (/^(?:annul|[ée]limin|examen[ -]+annul)/i.test(v)) return 5;
  // An unknown decision is never inferred from a grade.
  return 0;
}
export function partition(exam,records){
  const byCentre=exam.search_mode==="concours";
  if (!records.length || Number(exam.total_rows)!==records.length) throw Error("Count mismatch");
  const files=Array.from({length:byCentre?0:256},()=>[]);
  const centres=[],ids=new Map();
  let passed=0,known=0;
  for (const record of records){
    const [raw,grade,status,rank,track,w,m,c]=record;
    const key=normalizeCandidateNumber(raw);
    const score=String(grade??"").trim().replace(",",".");
    if (!key || !Number.isSafeInteger(Number(key)) || !/^\d{1,3}(\.\d{1,18})?$/.test(score) ||
       !Number.isSafeInteger(Number(rank)) || Number(rank)<0) throw Error("Invalid public row");
    let i=Number(key)%256;
    if (byCentre) {
      const place=[w,m,c].map(x=>String(x??"").trim());
      if(place.some(x=>!x||x.length>160))throw Error("Missing centre");
      const id=JSON.stringify(place);
      if(!ids.has(id)){ids.set(id,centres.length);centres.push(place);files.push([]);}
      i=ids.get(id);
    }
    const code=byCentre?0:decision(status);
    if(code)known++;
    if(code===1)passed++;
    const stream=/^[A-Za-z0-9_-]{1,10}$/.test(track||"")?track:"";
    // Match the two-decimal result card without rounding the source used for ranks.
    const displayed=score.split(".")[1]?.length>2?Number(score).toFixed(2):score;
    files[i].push([Number(key),displayed,code,Number(rank)||0,stream,""]);
  }
  if(files.reduce((n,a)=>n+a.length,0)!==records.length)throw Error("Incomplete release");
  return {files,centres,stats:{count:records.length,known,passed}};
}
