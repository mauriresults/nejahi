"use client";
import { useState } from "react";
import PremiumHero from "../hero/Hero";
import BackToTopButton from "../ui/BackToTopButton";
import PremiumSiteBanner from "./PremiumSiteBanner";
import YearChoiceCards from "./YearChoiceCards";
import { sanitizeCandidateNumber } from "../search/searchUtils";
import { Search, ArrowLeft, ArrowRight } from "lucide-react";

export default function PremiumHomeView({ homepageBanner, lang = "ar", onSelectYear, text, yearCards, examCards = [], catalogStatus, onRetry, onSearch }) {
  const fr = lang === "fr";
  const [year, setYear] = useState("");
  const [examId, setExamId] = useState("");
  const [number, setNumber] = useState("");
  const available = examCards.filter(exam => exam.available && exam.source);
  const years = [...new Set(available.map(exam => String(exam.year || exam.id.match(/20\d{2}/)?.[0] || "2025")))].sort().reverse();
  const chosenYear = years.includes(year) ? year : years[0] || "";
  const exams = available.filter(exam => String(exam.year || exam.id.match(/20\d{2}/)?.[0] || "2025") === chosenYear);
  const selected = exams.find(exam => exam.id === examId);
  const needsCenter = selected?.searchMode === "concours" || selected?.source === "concours";
  return (
    <section className="app-shell identity-home">
      <PremiumHero title={text.heroTitle} description={text.heroDesc} lang={lang}/>
      <form id="quick-search" className="identity-search" onSubmit={event => { event.preventDefault(); if (selected && (needsCenter || /^\d{1,20}$/.test(number))) onSearch?.(selected, needsCenter ? "" : number); }}>
        <h2><span className="identity-form-icon"><Search aria-hidden="true"/></span>{fr ? "Rechercher un résultat" : "ابحث عن نتيجتك"}</h2>
        <div className="identity-search-fields">
          <label>{fr ? "Année" : "السنة"}<select value={chosenYear} disabled={!years.length} onChange={event => { setYear(event.target.value); setExamId(""); }} required><option value="" disabled>{fr ? "Année" : "السنة"}</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
          <label>{fr ? "Concours" : "المسابقة"}<select value={selected?.id || ""} disabled={!exams.length} onChange={event => setExamId(event.target.value)} required><option value="" disabled>{fr ? "Choisir le concours" : "اختر المسابقة"}</option>{exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title?.[lang] || exam.title?.ar || exam.id}</option>)}</select></label>
        </div>
        {!needsCenter && <label>{fr ? "Numéro du candidat" : "رقم المترشح"}<input value={number} onChange={event => setNumber(sanitizeCandidateNumber(event.target.value))} dir="ltr" inputMode="numeric" enterKeyHint="search" autoComplete="off" maxLength={20} pattern="[0-9]{1,20}" required placeholder={fr ? "Ex. 12345" : "مثال: 12345"}/></label>}
        <button className="identity-primary" type="submit" disabled={!selected || (!needsCenter && !number)}>{needsCenter ? (fr ? "Continuer" : "متابعة البحث") : (fr ? "Rechercher" : "بحث عن النتيجة")}{fr ? <ArrowRight aria-hidden="true"/> : <ArrowLeft aria-hidden="true"/>}</button>
        {catalogStatus === "loading" && !available.length && <p role="status">{fr ? "Chargement des concours…" : "جارٍ تحميل المسابقات…"}</p>}
        {catalogStatus === "error" && <button className="identity-retry" type="button" onClick={onRetry}>{fr ? "Réessayer" : "إعادة المحاولة"}</button>}
      </form>
      <section className="identity-years scroll-mt-24" id="years">
        <h2>{fr ? "Résultats par année" : "النتائج حسب السنة"}</h2>
        <YearChoiceCards lang={lang} onSelectYear={onSelectYear} yearCards={yearCards}/>
      </section>
      <PremiumSiteBanner asset={homepageBanner}/>
      <BackToTopButton/>
    </section>
  );
}
