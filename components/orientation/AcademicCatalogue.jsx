"use client";

import CardGlyph from "../common/CardGlyph";
import {programmeVisual} from "../../lib/cardVisuals.mjs";
import Link from "next/link";
import AcademicProgrammeDetail from "./AcademicProgrammeDetail";
import { searchProgramme } from "../../lib/academicDirectory.mjs";
import { useNavigationState } from "../../hooks/useNavigationState";
import { ArrowRight, ChevronLeft, FilterX, Search } from "lucide-react";
import { useMemo, useState, useEffect, useRef } from "react";

const DEGREES = {
  licence: "ليسانس", master: "ماستر", doctorat: "دكتوراه", bachelor: "بكالوريوس",
  ingenieur: "مهندس", classes_preparatoires: "أقسام تحضيرية", programme: "تكوين آخر",
};
const normalize = value => String(value || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
const panel = "rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.055]";
const control = "min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#102017]";
const linkClass = "text-sm font-bold text-mauri-green underline underline-offset-4 dark:text-emerald-300";

export default function AcademicCatalogue({ catalogue }) {
  const [query,setQuery]=useState("");
  const [degree,setDegree]=useState("");
  const [institution,setInstitution]=useState("");
  const [domain,setDomain]=useState("");
  const [withSubjects,setWithSubjects]=useState(false);
  const [limit,setLimit]=useState(24);
  const [selectedKey,setSelectedKey]=useNavigationState("academicProgramme", "");
  const selected=useMemo(()=>catalogue.programmes.find(p=>p.institution+":"+p.id===selectedKey)||null,[catalogue,selectedKey]);
  const [detail,setDetail]=useState(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const detailRef=useRef(null);
  const inst=useMemo(()=>new Map(catalogue.institutions.map(i=>[i.id,i])),[catalogue]);
  const filtered=useMemo(()=>catalogue.programmes.filter(p=>{
    const i=inst.get(p.institution);
    return (!degree||p.degree===degree)&&(!institution||p.institution===institution)&&(!domain||p.domains.includes(domain))&&(!withSubjects||p.subjectCount>0)&&searchProgramme(p,i,query);
  }),[catalogue,inst,degree,institution,domain,withSubjects,query]);
  useEffect(()=>{
    setDetail(null);setError(false);
    if(!selected)return;
    detailRef.current?.scrollIntoView({block:"start",behavior:"smooth"});
    const controller=new AbortController();
    fetch("/academic-catalogue/"+encodeURIComponent(selected.institution)+".json?v="+encodeURIComponent(catalogue.sourceRevision),{signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error("unavailable");return r.json();})
      .then(data=>{const p=data.programmes.find(p=>p.id===selected.id);if(!p)throw Error("missing");if(!controller.signal.aborted)setDetail({record:p,institution:data.institution,programmes:data.programmes});})
      .catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[selected,retry,catalogue.sourceRevision]);
  const change=setter=>e=>{setter(e.target.value);setLimit(24);};
  function open(p){setError(false);setDetail(null);setSelectedKey(p.institution+":"+p.id);}
  function close(){setSelectedKey("",{back:true});setDetail(null);setError(false);}
  function reset(){setQuery("");setDegree("");setInstitution("");setDomain("");setWithSubjects(false);setLimit(24);}
  return <main dir="rtl" className="academic-catalogue min-h-screen bg-[#f7faf8] pb-20 text-slate-950 dark:bg-[#06110b] dark:text-white">
    <div className="app-shell mx-auto grid max-w-5xl gap-4 py-5">
      <Link href="/orientation" className="academic-back"><ArrowRight aria-hidden="true"/>العودة إلى التوجيه الجامعي</Link>
      <header className="orientation-intro rounded-3xl bg-mauri-green p-5 text-white md:p-7">
        <h1 className="text-2xl font-black md:text-3xl">دليل البرامج والمواد الجامعية</h1>
        <p className="mt-2 text-sm">{catalogue.institutions.length} مؤسسة · {catalogue.programmes.length} برنامجًا ومسارًا · {catalogue.programmes.filter(p=>p.subjectCount>0).length} برنامجًا بمواد متاحة</p>
      </header>
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">اختر مؤسسة وبرنامجًا لعرض المواد حسب المستوى والفصل. بعض الفصول لم تُستكمل بعد.</p>
      <section className={panel+" academic-filters grid gap-3"}><div className="flex items-center justify-between gap-2"><h2 className="font-black">ابحث في الدليل</h2><button className="academic-reset" type="button" onClick={reset}><FilterX aria-hidden="true"/>إعادة التصفية</button></div>
        <label className="grid gap-1 text-sm font-bold">البحث<input className={control} value={query} onChange={change(setQuery)} type="search" placeholder="اسم التخصص أو المؤسسة بالعربية أو الفرنسية" /></label>
        <details className="academic-filter-details"><summary className="cursor-pointer font-bold">تصفية حسب الشهادة والمؤسسة والمجال {(degree||institution||domain||withSubjects) && "• مفعّلة"}</summary><div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-bold">الشهادة<select aria-label="الشهادة" className={control} value={degree} onChange={change(setDegree)}><option value="">جميع الشهادات</option>{Object.entries(DEGREES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-bold">المؤسسة<select aria-label="المؤسسة" className={control} value={institution} onChange={change(setInstitution)}><option value="">جميع المؤسسات</option>{catalogue.institutions.map(i=><option key={i.id} value={i.id}>{i.ar}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-bold">المجال (إن توفر)<select aria-label="المجال" className={control} value={domain} onChange={change(setDomain)}><option value="">جميع المجالات</option>{catalogue.domains.map(d=><option key={d.fr} value={d.fr}>{d.ar}</option>)}</select></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={withSubjects} onChange={e=>{setWithSubjects(e.target.checked);setLimit(24);}}/> البرامج التي تتوفر موادها فقط</label></details>
      </section>
      {selected && <section ref={detailRef} aria-live="polite" className="grid scroll-mt-24 gap-2">
        {error ? <div className={panel}>تعذر تحميل التفاصيل. <button className={linkClass} onClick={()=>{setError(false);setRetry(x=>x+1);}}>إعادة المحاولة</button> · <button className={linkClass} onClick={close}>إغلاق</button></div> : detail ? <AcademicProgrammeDetail key={selected.institution+":"+selected.id} {...detail} close={close} onSelect={open}/> : <p role="status">جارٍ تحميل تفاصيل البرنامج…</p>}
      </section>}
      <p role="status" className="text-sm font-bold">{filtered.length} نتيجة</p>
      <section className="academic-programmes mr-choice-grid mr-programme-grid">
        {filtered.slice(0,limit).map(p=><button key={p.institution+":"+p.id} type="button" aria-pressed={selected?.institution===p.institution&&selected?.id===p.id} onClick={()=>open(p)} data-tone={programmeVisual(p).tone} className={panel+" academic-programme mr-choice-card mr-programme-card"}>
          <span className="mr-card-top"><CardGlyph glyph={programmeVisual(p).glyph}/><small className="mr-card-code">{DEGREES[p.degree]||p.degree}{p.level && " · "+p.level}</small><ChevronLeft size={16} aria-hidden="true"/></span>
          <strong className="my-1 block leading-6">{p.ar}</strong><span lang="fr" dir="auto" className="mr-programme-fr">{p.fr}</span><span className="block text-xs text-slate-500 dark:text-slate-300">{inst.get(p.institution).ar} · {p.subjectCount ? p.subjectCount+" مادة/مقرر" : "المواد غير متاحة"}</span>
        </button>)}
      </section>
      {!filtered.length && <p className={panel}>لا توجد نتائج مطابقة. غيّر البحث أو عوامل التصفية.</p>}
      {filtered.length>limit&&<button type="button" onClick={()=>setLimit(l=>l+24)} className="min-h-12 rounded-xl border border-mauri-green font-bold text-mauri-green dark:text-emerald-300">عرض المزيد ({filtered.length-limit})</button>}
    </div>
  </main>;
}
