"use client";
import Link from "next/link";
import InstitutionMark from "./InstitutionMark";
import OfficialOrientationGuide from "./OfficialOrientationGuide";
import {ArrowRight,BarChart3,BookOpen,Building2,ChevronLeft,GraduationCap,Search,SlidersHorizontal} from "lucide-react";
import {useMemo,useState} from "react";
import {useNavigationState} from "../../hooks/useNavigationState";
import {institutionHref,normalizeAcademic} from "../../lib/academicDirectory.mjs";
const nav=[
["/orientation/catalogue","البرامج والمواد الجامعية","ابحث في جميع البرامج والفصول",BookOpen],
["/orientation/specialties","دليل التخصصات","التخصصات وآفاق الدراسة",GraduationCap],
["/orientation/match","حسب معدلي وشعبتي","معدلات التوجيه التاريخية",SlidersHorizontal],
["/orientation/stats","إحصاءات التوجيه","ليسانس وماستر · 2026–2027",BarChart3],
];
function InstitutionRow({i,asGroup,onClick}) {
 const content=<><InstitutionMark id={i.id}/><span className="min-w-0 flex-1"><strong className="block leading-6">{i.ar}</strong><small className="block text-xs text-slate-500 dark:text-slate-300" dir="auto">{asGroup?i.children.length+" كليات ومعاهد":(i.acronym||i.fr)+" · "+i.programmes.length+" برنامجًا"}</small></span><ChevronLeft size={18} className="shrink-0" aria-hidden="true"/></>;
 return asGroup?<button type="button" className="academic-directory-row" onClick={onClick}>{content}</button>:<Link prefetch={false} className="academic-directory-row" href={institutionHref(i.id)}>{content}</Link>
}
export default function OrientationHub({directory,catalogueSummary}){
 const [group,setGroup]=useNavigationState("academicInstitutionGroup",""),[query,setQuery]=useState(""),[limit,setLimit]=useState(12);
 const selected=directory.find(g=>g.id===group&&g.children.length>1);
 const q=normalizeAcademic(query);
 const filtered=useMemo(()=>directory.flatMap(g=>{if(!q||normalizeAcademic([g.ar,g.fr].join(" ")).includes(q))return [g];return g.children.filter(i=>normalizeAcademic([i.ar,i.fr,i.acronym,...i.programmes.flatMap(p=>[p.ar,p.fr,p.id,p.id==="L1-MPI"?"MPIC":""])].join(" ")).includes(q)).map(i=>({...i,children:[i]}))}),[directory,q]);
 return <main dir="rtl" className="academic-catalogue min-h-screen bg-[#f7faf8] pb-24 text-slate-950 dark:bg-[#06110b] dark:text-white"><div className="app-shell mx-auto grid max-w-5xl gap-4 py-4">
 {selected?<><button type="button" onClick={()=>setGroup("",{back:true})} className="academic-back"><ArrowRight size={18} aria-hidden="true"/> الجامعات والمعاهد</button><header className="orientation-intro rounded-xl bg-mauri-green p-5 text-white"><div className="flex items-center gap-3"><InstitutionMark id={selected.id} large/><div className="min-w-0"><h1 className="text-2xl font-black">{selected.ar}</h1><p className="mt-2 text-sm">{selected.children.length} كليات ومعاهد</p></div></div></header><section className="grid gap-2 md:grid-cols-2">{selected.children.map(i=><InstitutionRow key={i.id} i={i}/>)}</section></>:<>
 <header className="orientation-intro rounded-xl bg-mauri-green p-5 text-white"><h1 className="text-2xl font-black md:text-3xl">التوجيه الجامعي</h1><p className="mt-2 text-sm">تعرّف على الجامعات ومسارات الدراسة والمواد قبل اختيار تخصصك.</p></header>
 <nav className="orientation-paths" aria-label="مسارات التوجيه">{nav.map(([href,title,label,Icon],index)=><Link href={href} prefetch={false} key={href} className={"orientation-path "+(index===0?"orientation-path-primary":"")}><Icon aria-hidden="true"/><span><strong>{title}</strong><small>{label}</small></span><ChevronLeft aria-hidden="true"/></Link>)}</nav>
 <section className="academic-directory-section"><div className="flex items-start justify-between gap-2"><div><h2 className="text-xl font-black">الجامعات والمعاهد</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-300">{catalogueSummary.institutions} كلية ومعهد · {catalogueSummary.programmes} برنامجًا ومسارًا</p></div><Building2 className="text-mauri-green" aria-hidden="true"/></div><label className="academic-directory-search"><Search size={20} aria-hidden="true"/><input type="search" aria-label="البحث في الجامعات والمعاهد والتخصصات" placeholder="اسم الجامعة أو الكلية أو التخصص…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></label></section>
 <section className="grid gap-2 md:grid-cols-2">{filtered.slice(0,limit).map(g=><InstitutionRow key={g.id} i={g.children.length===1?g.children[0]:g} asGroup={g.children.length>1} onClick={()=>{setGroup(g.id);window.scrollTo(0,0)}}/>)}</section>
 {!filtered.length&&<p className="rounded-lg border border-dashed p-5 text-center">لا توجد نتائج مطابقة.</p>}{filtered.length>limit&&<button className="identity-show-more" onClick={()=>setLimit(n=>n+12)}>عرض المزيد ({filtered.length-limit})</button>}
 <OfficialOrientationGuide/><p className="text-xs text-slate-500 dark:text-slate-300">معدلات التوجيه السابقة للاستئناس فقط ولا تضمن القبول.</p></>}
 </div></main>
}
