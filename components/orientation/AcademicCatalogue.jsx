"use client";

import Link from "next/link";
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

function ProgrammeDetail({ record, institution, close }) {
  const [subjectQuery, setSubjectQuery] = useState("");
  const terms = record.periods || [];
  const query = normalize(subjectQuery);
  const subjectMatch = s => normalize([s.name, s.nameAr, s.code, s.module].join(" ")).includes(query);
  const termStatus = t => t.status === "stage" ? "تدريب" : /review|partial|verif/i.test(t.status || "") ? "يحتاج مراجعة" : !t.subjects.length ? "غير متاح" : "";
  return (
    <section className={panel + " grid gap-4"} aria-labelledby="programme-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="programme-heading" className="text-xl font-black">{record.ar}</h2>
          <p lang="fr" dir="ltr" className="text-start text-sm text-slate-500 dark:text-slate-300">{record.fr}</p>
          <p className="mt-1 text-sm">{institution.ar} · {DEGREES[record.degree] || record.degree} · {record.id}</p>
        </div>
        <button type="button" onClick={close} className="min-h-11 rounded-xl border border-slate-300 px-3 dark:border-white/20">إغلاق</button>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <a className={linkClass} href={record.source} target="_blank" rel="noopener noreferrer">المصدر: مسار</a>
        {institution.website && <a className={linkClass} href={institution.website} target="_blank" rel="noopener noreferrer">موقع المؤسسة</a>}
      </div>
      {institution.city?.ar && <p className="text-sm">المدينة: {institution.city.ar}{institution.affiliation?.ar && " · " + institution.affiliation.ar}</p>}
      {institution.documents?.length > 0 && <details><summary className="cursor-pointer font-bold">وثائق المؤسسة</summary><ul className="mt-2 grid gap-2">{institution.documents.map((d,i)=><li key={i}><a className={linkClass} href={d.url} target="_blank" rel="noopener noreferrer">{d.title || "وثيقة"}</a></li>)}</ul></details>}
      {record.language && <p className="text-sm">لغة الدراسة: {record.language}</p>}
      {(record.durationYears || institution.degrees?.find(d=>d.type===record.degree)?.duration) && <p className="text-sm">المدة: {record.durationYears || institution.degrees.find(d=>d.type===record.degree).duration} سنوات</p>}
      {record.previous?.length > 0 && <p className="text-sm">المسارات السابقة: {record.previous.join("، ")}</p>}
      {record.next?.length > 0 && <p className="text-sm">المسارات اللاحقة: {record.next.join("، ")}</p>}
      {record.review && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/20 dark:text-amber-200">بعض معلومات هذا البرنامج تحتاج إلى مراجعة.</p>}
      <div><h3 className="font-black">المواد والفصول الدراسية</h3><p className="text-xs text-slate-500 dark:text-slate-300">{terms.length} فصلًا مدرجًا · {record.subjectCount} مادة/مقرر</p></div>
      {terms.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-300">لم تتوفر قائمة مواد لهذا البرنامج في البيانات المستخرجة. راجع المؤسسة أو المصدر.</p> : <>
        <input className={control} type="search" aria-label="البحث في المواد" placeholder="ابحث عن مادة أو رمزها" value={subjectQuery} onChange={e=>setSubjectQuery(e.target.value)} />
        {terms.map((term,i)=>{
          const subjects=term.subjects.filter(subjectMatch);
          if(query && !subjects.length)return null;
          return <details key={i} open={query ? true : undefined} className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
            <summary className="cursor-pointer font-bold">{term.level} · {term.term} ({subjects.length}) {termStatus(term) && <small className="ms-2 text-slate-500 dark:text-slate-300">{termStatus(term)}</small>}</summary>
            <>{term.note && <p dir="auto" className="mt-2 text-sm text-slate-600 dark:text-slate-300">{term.note}</p>}{!subjects.length && !term.note && <p className="mt-2 text-sm">لم ينشر المصدر المواد لهذا الفصل بعد.</p>}<ul className="mt-3 divide-y divide-slate-100 dark:divide-white/10">{subjects.map((s,j)=><li key={j} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1" dir="auto">{s.nameAr || s.name}{s.nameAr && <small className="block text-slate-500 dark:text-slate-300">{s.name}</small>}{s.code && <small className="ms-2 text-slate-500 dark:text-slate-300">{s.code}</small>}{s.module && <small className="block text-slate-500 dark:text-slate-300">{s.module}</small>}</span>
              {s.weight != null && <span dir="auto" className="text-xs font-bold text-slate-600 dark:text-slate-300">{s.weight} {s.unit}{s.credits!=null && s.unit!=="crédits" && " · "+s.credits+" crédits"}{s.hours!=null && " · "+s.hours+" h/semaine"}</span>}
            </li>)}</ul></>
          </details>;
        })}
        {query && !terms.some(t=>t.subjects.some(subjectMatch)) && <p>لا توجد مادة مطابقة.</p>}
      </>}
    </section>
  );
}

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
    return (!degree||p.degree===degree)&&(!institution||p.institution===institution)&&(!domain||p.domains.includes(domain))&&(!withSubjects||p.subjectCount>0)&&normalize([p.ar,p.fr,p.id,i.ar,i.fr,i.acronym].join(" ")).includes(normalize(query));
  }),[catalogue,inst,degree,institution,domain,withSubjects,query]);
  useEffect(()=>{
    setDetail(null);setError(false);
    if(!selected)return;
    detailRef.current?.scrollIntoView({block:"start",behavior:"smooth"});
    const controller=new AbortController();
    fetch("/academic-catalogue/"+encodeURIComponent(selected.institution)+".json?v="+encodeURIComponent(catalogue.sourceRevision),{signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error("unavailable");return r.json();})
      .then(data=>{const p=data.programmes.find(p=>p.id===selected.id);if(!p)throw Error("missing");if(!controller.signal.aborted)setDetail({record:p,institution:data.institution});})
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
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">آخر مراجعة للمصدر مسار بتاريخ {catalogue.asOf}. بعض الفصول غير منشورة أو قيد التحقق؛ لا تمثل البيانات ضمان القبول. <a className={linkClass} href="https://mesar.org/ar" target="_blank" rel="noopener noreferrer">مسار</a> · <Link className={linkClass} href="/orientation/match">معدلات التوجيه السابقة</Link></p>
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
        {error ? <div className={panel}>تعذر تحميل التفاصيل. <button className={linkClass} onClick={()=>{setError(false);setRetry(x=>x+1);}}>إعادة المحاولة</button> · <button className={linkClass} onClick={close}>إغلاق</button></div> : detail ? <ProgrammeDetail key={selected.institution+":"+selected.id} {...detail} close={close}/> : <p role="status">جارٍ تحميل تفاصيل البرنامج…</p>}
      </section>}
      <p role="status" className="text-sm font-bold">{filtered.length} نتيجة</p>
      <section className="academic-programmes grid gap-2 md:grid-cols-2">
        {filtered.slice(0,limit).map(p=><button key={p.institution+":"+p.id} type="button" aria-pressed={selected?.institution===p.institution&&selected?.id===p.id} onClick={()=>open(p)} className={panel+" academic-programme text-right transition hover:border-mauri-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-mauri-green"}>
          <span className="text-xs font-bold text-mauri-green dark:text-emerald-300">{DEGREES[p.degree]||p.degree}</span>
          <strong className="my-1 block leading-6">{p.ar}</strong><span lang="fr" dir="auto" className="block text-xs text-slate-600 dark:text-slate-300">{p.fr}</span><ChevronLeft className="academic-programme-arrow" aria-hidden="true"/><span className="block text-xs text-slate-500 dark:text-slate-300">{inst.get(p.institution).ar} · {p.subjectCount ? p.subjectCount+" مادة/مقرر" : "المواد غير متاحة"}</span>
        </button>)}
      </section>
      {!filtered.length && <p className={panel}>لا توجد نتائج مطابقة. غيّر البحث أو عوامل التصفية.</p>}
      {filtered.length>limit&&<button type="button" onClick={()=>setLimit(l=>l+24)} className="min-h-12 rounded-xl border border-mauri-green font-bold text-mauri-green dark:text-emerald-300">عرض المزيد ({filtered.length-limit})</button>}
    </div>
  </main>;
}
