"use client";
import CardGlyph from "../common/CardGlyph";
import {programmeVisual} from "../../lib/cardVisuals.mjs";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, BookOpen } from "lucide-react";
import { DEGREES, normalizeAcademic, pathwayOptions, programmeHref } from "../../lib/academicDirectory.mjs";
const panel="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.055]";
const control="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base dark:border-white/20 dark:bg-[#102017]";
const termStatus=t=>t.status==="stage"?"تدريب":/review|partial|verif/i.test(t.status||"")?"قيد التحقق":!t.subjects.length?"غير متاح":"";
export default function AcademicProgrammeDetail({record,institution,programmes,close,onSelect}){
  const paths=pathwayOptions(record,programmes);
  const [branch,setBranch]=useState(paths.length===1?0:-1),[query,setQuery]=useState("");
  const active=branch>=0?paths[branch]||[record]:[record];
  const terms=active.flatMap(p=>p.periods.map(t=>({...t,owner:p.id})));
  const subjectMatch=s=>normalizeAcademic([s.name,s.nameAr,s.code,s.module].join(" ")).includes(normalizeAcademic(query));
  const related=(ids)=>[...new Set(ids||[])].map(id=>programmes.find(p=>p.id===id&&p.institution===institution.id)).filter(Boolean);
  const item=(p)=><><CardGlyph glyph={programmeVisual(p).glyph}/><div className="min-w-0 flex-1"><strong className="block text-sm">{p.ar}</strong><small className="block text-xs text-slate-500 dark:text-slate-300" dir="auto">{p.id} · {p.fr}</small></div><ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-mauri-green"/></>;
  const link=(p)=>onSelect?<button key={p.id} type="button" onClick={()=>onSelect(p)} className="academic-path-row mr-tinted" data-tone={programmeVisual(p).tone}>{item(p)}</button>:<Link key={p.id} prefetch={false} href={programmeHref(institution.id,p.id)} className="academic-path-row mr-tinted" data-tone={programmeVisual(p).tone}>{item(p)}</Link>;
  return <section className={panel+" academic-detail grid gap-4"} aria-labelledby="programme-heading">
    <header className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="text-xs font-bold text-mauri-green dark:text-emerald-300">{DEGREES[record.degree]||record.degree}{record.level?" · "+record.level:""}</span><h2 id="programme-heading" className="mt-1 text-xl font-black break-words">{record.ar}</h2><p dir="auto" lang="fr" className="mt-1 text-sm text-slate-500 dark:text-slate-300">{record.fr} · {record.id}</p><p className="mt-1 text-xs">{institution.ar}</p></div>{close&&<button type="button" onClick={close} className="min-h-11 shrink-0 rounded-lg border px-3">إغلاق</button>}</header>
    {(record.language||record.durationYears||institution.degrees?.find(d=>d.type===record.degree)?.duration)&&<div className="flex flex-wrap gap-2 text-sm">{record.language&&<span>لغة الدراسة: {record.language}</span>}{(record.durationYears||institution.degrees?.find(d=>d.type===record.degree)?.duration)&&<span>المدة: {record.durationYears||institution.degrees.find(d=>d.type===record.degree).duration} سنوات</span>}</div>}
    {record.level&&<section className="academic-path-info"><h3 className="font-black">المسار الدراسي</h3>{record.level==="L1"?<p className="text-sm">جذع مشترك · السنة الأولى</p>:paths.length>1?<label className="grid gap-1 text-sm font-bold">اختر الجذع المشترك لعرض مواده<select className={control} value={branch} onChange={e=>setBranch(Number(e.target.value))}><option value={-1}>مواد هذا المستوى فقط</option>{paths.map((path,i)=><option value={i} key={path.map(p=>p.id).join(":")}>{path[0].id} — {path[0].ar}</option>)}</select></label>:null}
      <ol className="academic-path-steps">{active.map(p=><li key={p.id}><span className="academic-step-label">{p.level}</span><span className="min-w-0 flex-1"><strong className="block text-sm">{p.ar}</strong><small dir="ltr" className="text-xs">{p.id}</small></span>{p.id===record.id?<span className="text-xs font-bold text-mauri-green dark:text-emerald-300">الحالي</span>:null}</li>)}</ol></section>}
    {record.review&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/20 dark:text-amber-200">بعض الفصول أو المعاملات لم تُستكمل بعد.</p>}
    <section className="grid gap-2"><h3 className="flex items-center gap-2 font-black"><BookOpen size={18} aria-hidden="true"/> المواد والفصول الدراسية</h3><p className="text-xs text-slate-500 dark:text-slate-300">{terms.length} فصلًا · {terms.reduce((n,t)=>n+t.subjects.length,0)} مادة/مقرر</p>
    {!terms.length?<p className="rounded-lg border border-dashed p-4 text-sm">لم تتوفر مواد دراسية مؤكدة لهذا البرنامج حتى الآن.</p>:<>
    <input className={control} type="search" aria-label="البحث في المواد" value={query} onChange={e=>setQuery(e.target.value)} placeholder="اسم المادة أو رمزها…"/>
    {terms.map(t=>{const subjects=t.subjects.filter(subjectMatch);if(query&&!subjects.length)return null;return <details className="academic-term" key={t.owner+":"+t.term} open={query?true:undefined}><summary className="cursor-pointer font-bold"><span dir="ltr">{t.level} · {t.term}</span><span className="text-xs text-slate-500 dark:text-slate-300">{subjects.length} مادة {termStatus(t)&&" · "+termStatus(t)}</span></summary>{t.note&&<p className="mt-2 text-sm text-slate-600 dark:text-slate-300" dir="auto">{t.note}</p>}{!subjects.length&&!t.note&&<p className="py-3 text-sm">لم تتوفر مواد مؤكدة لهذا الفصل.</p>}<ul className="divide-y divide-slate-100 dark:divide-white/10">{subjects.map((s,j)=><li key={j} className="flex min-w-0 items-start justify-between gap-3 py-3 text-sm"><span className="min-w-0 flex-1 break-words" dir="auto">{s.nameAr||s.name}{s.nameAr&&<small className="block text-slate-500">{s.name}</small>}{(s.module||s.code)&&<small className="block text-slate-500 dark:text-slate-300">{[s.module,s.code].filter(Boolean).join(" · ")}</small>}</span>{(s.weight!=null||s.credits!=null||s.hours!=null)&&<span className="max-w-[35%] shrink-0 text-xs font-bold text-slate-600 dark:text-slate-300" dir="auto">{s.weight!=null?<>{s.weight} {s.unit==="coefficient"?"معامل":s.unit==="crédits"?"رصيد":s.unit}</>:null}{s.credits!=null&&s.unit!=="crédits"&&<small className="block">{s.credits} رصيد</small>}{s.hours!=null&&<small className="block">{s.hours} ساعة/أسبوع</small>}</span>}</li>)}</ul></details>})}
    {query&&!terms.some(t=>t.subjects.some(subjectMatch))&&<p role="status">لا توجد مادة مطابقة.</p>}</>}
    </section>
    {related(record.next).length>0&&<section className="grid gap-2"><h3 className="font-black">التخصصات المتاحة بعد هذا المستوى</h3>{related(record.next).map(link)}</section>}
    {related(record.previous).length>0&&<section className="grid gap-2"><h3 className="font-black">المستويات السابقة</h3>{related(record.previous).map(link)}</section>}
  </section>;
}
