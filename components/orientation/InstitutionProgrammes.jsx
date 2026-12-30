"use client";
import Link from "next/link";
import {ChevronLeft,Search} from "lucide-react";
import {useNavigationState} from "../../hooks/useNavigationState";
import {DEGREES,LEVELS,programmeHref,searchProgramme} from "../../lib/academicDirectory.mjs";
export default function InstitutionProgrammes({institution,programmes}){
 const degrees=Object.keys(DEGREES).filter(d=>programmes.some(p=>p.degree===d));
 const [degree,setDegree]=useNavigationState("academicInstitutionDegree",degrees[0]||""),[query,setQuery]=useNavigationState("academicInstitutionQuery","");
 const filtered=programmes.filter(p=>(query||p.degree===degree)&&searchProgramme(p,institution,query));
 const sections=query?[["نتائج البحث",filtered]]:degree==="licence"&&filtered.some(p=>p.level)?[...Object.entries(LEVELS).map(([l,label])=>[label,filtered.filter(p=>p.level===l)]),["تكوينات أخرى",filtered.filter(p=>!p.level)]]:[[DEGREES[degree]||"البرامج",filtered]];
 return <><label className="academic-directory-search"><Search aria-hidden="true" size={18}/><input type="search" aria-label="البحث في برامج المؤسسة" placeholder="اسم التخصص أو رمز المسار…" value={query} onChange={e=>setQuery(e.target.value,{replace:true})}/></label><div className="academic-degree-tabs" aria-label="الشهادة">{degrees.map(d=><button key={d} type="button" aria-pressed={degree===d&&!query} onClick={()=>{setDegree(d,{replace:true});setQuery("",{replace:true})}}>{DEGREES[d]}</button>)}</div>{sections.filter(([,items])=>items.length).map(([title,items])=><section key={title} className="grid gap-2"><h2 className="font-black">{title} <small className="text-xs font-medium text-slate-500">({items.length})</small></h2><div className="grid gap-2 md:grid-cols-2">{items.map(p=><Link key={p.id} className="academic-directory-row" href={programmeHref(institution.id,p.id)} prefetch={false}><span className="min-w-0 flex-1"><strong className="block text-sm leading-6">{p.ar}</strong><small className="block text-xs text-slate-500 dark:text-slate-300" dir="auto">{p.id} · {p.fr}</small><small className="block mt-1 text-xs text-mauri-green dark:text-emerald-300">{p.subjectCount?p.subjectCount+" مادة في المستوى":"المواد غير متاحة"}</small></span><ChevronLeft size={18} className="shrink-0" aria-hidden="true"/></Link>)}</div></section>)}{!filtered.length&&<p className="rounded-lg border border-dashed p-4">لا توجد نتائج مطابقة.</p>}</>
}
