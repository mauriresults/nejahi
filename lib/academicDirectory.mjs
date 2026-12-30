export const DEGREES = {licence:"ليسانس",master:"ماستر",doctorat:"دكتوراه",bachelor:"بكالوريوس",ingenieur:"مهندس",classes_preparatoires:"أقسام تحضيرية",programme:"تكوين آخر"};
export const LEVELS = {L1:"السنة الأولى · جذع مشترك",L2:"السنة الثانية",L3:"السنة الثالثة"};
export const normalizeAcademic = v => String(v||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").trim();
export const programmeHref=(institution,programme)=>"/orientation/institutions/"+encodeURIComponent(institution)+"/"+encodeURIComponent(programme);
export const institutionHref=id=>"/orientation/institutions/"+encodeURIComponent(id);
export const searchProgramme=(p,i,q)=>normalizeAcademic([p.ar,p.fr,p.id,p.id==="L1-MPI"?"MPIC":"",i.ar,i.fr,i.acronym].join(" ")).includes(normalizeAcademic(q));
export function buildAcademicDirectory(catalogue,groups){
  const institutions=catalogue.institutions.map(i=>({id:i.id,ar:i.ar,fr:i.fr,acronym:i.acronym,city:i.city?.ar||"",programmes:catalogue.programmes.filter(p=>p.institution===i.id).map(({id,ar,fr,degree,subjectCount,level})=>({id,ar,fr,degree,subjectCount,level}))}));
  const assigned=new Set(groups.flatMap(g=>g.institutions));
  return [...groups.map(g=>({...g,children:g.institutions.map(id=>institutions.find(i=>i.id===id)).filter(Boolean)})),...institutions.filter(i=>!assigned.has(i.id)).map(i=>({...i,children:[i]}))];
}
// A valid earlier branch is linked by the actual immediately preceding level, never by a similar name.
export function pathwayOptions(record,programmes){
  const byId=new Map(programmes.filter(p=>p.institution===record.institution).map(p=>[p.id,p]));
  function walk(p,seen=new Set()){
    if(seen.has(p.id))return [];
    const level=Number(p.level?.slice(1));
    const previous=(p.previous||[]).map(id=>byId.get(id)).filter(x=>x&&Number(x.level?.slice(1))===level-1);
    if(!previous.length)return [[p]];
    return previous.flatMap(x=>walk(x,new Set([...seen,p.id])).map(path=>[...path,p]));
  }
  return walk(record);
}
export function programmeContext(record,programmes){
  const ancestors=new Set(pathwayOptions(record,programmes).flat().map(p=>p.id));
  const links=new Set([...(record.previous||[]),...(record.next||[])]);
  return programmes.filter(p=>ancestors.has(p.id)||links.has(p.id)).map(p=>ancestors.has(p.id)?p:{...p,periods:[]});
}
