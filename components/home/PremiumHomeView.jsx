"use client";
import { useEffect, useState } from "react";
import PremiumHero from "../hero/Hero";
import BackToTopButton from "../ui/BackToTopButton";
import PremiumSiteBanner from "./PremiumSiteBanner";
import YearChoiceCards from "./YearChoiceCards";
import { sanitizeCandidateNumber } from "../search/searchUtils";
import { Search, ArrowLeft, ArrowRight, BookOpen, Calculator, Compass, ChevronLeft, ChevronRight } from "lucide-react";
import VerseCard from "../common/VerseCard";

export default function PremiumHomeView({ quickDraft, setQuickDraft, homepageBanner, lang = "ar", onSelectYear, text, yearCards, examCards = [], catalogStatus, onRetry, onSearch }) {
  const fr = lang === "fr";
  const { year, examId, number } = quickDraft;
  const setYear = year => setQuickDraft(d => ({ ...d, year }));
  const setExamId = examId => setQuickDraft(d => ({ ...d, examId }));
  const setNumber = number => setQuickDraft(d => ({ ...d, number }));
  const [formError, setFormError] = useState("");
  const available = examCards.filter(exam => exam.available && exam.source);
  const years = [...new Set(available.map(exam => String(exam.year || exam.id.match(/20\d{2}/)?.[0] || "2025")))].sort().reverse();
  const chosenYear = years.includes(year) ? year : years[0] || "";
  const exams = available.filter(exam => String(exam.year || exam.id.match(/20\d{2}/)?.[0] || "2025") === chosenYear);
  const selected = exams.find(exam => exam.id === examId);
  const needsCenter = selected?.searchMode === "concours" || selected?.source === "concours";
  const catalogLoading = catalogStatus === "loading" && !available.length;
  function submit(event) {
    event.preventDefault();
    if (!selected) {
      setFormError("exam");
      event.currentTarget.elements.namedItem("exam")?.focus();
      return;
    }
    if (!needsCenter && !/^\d{1,20}$/.test(number)) {
      setFormError("number");
      event.currentTarget.elements.namedItem("candidate")?.focus();
      return;
    }
    setFormError("");
    onSearch?.(selected, needsCenter ? "" : number);
  }
  useEffect(() => {
    if (window.location.hash === "#quick-search") document.getElementById("quick-search")?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <section className="app-shell identity-home">
      <div className="identity-search-desk">
      <PremiumHero title={text.heroTitle} description={fr ? "Résultats des concours par numéro de candidat." : "ابحث عن نتيجتك برقم المترشح."} lang={lang}/>
      <form id="quick-search" className="identity-search" aria-label={fr ? "Recherche de résultats" : "البحث عن النتائج"} aria-busy={catalogLoading} noValidate onSubmit={submit}>
        <h2><span className="identity-form-icon"><Search aria-hidden="true"/></span>{fr ? "Rechercher un résultat" : "البحث عن النتيجة"}</h2>
        <div className="identity-search-fields">
          <label>{fr ? "Année" : "السنة"}<select value={chosenYear} disabled={!years.length} onChange={event => { setYear(event.target.value); setExamId(""); setFormError(""); }} required><option value="" disabled>{fr ? "Année" : "السنة"}</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
          <label>{fr ? "Concours" : "المسابقة"}<select name="exam" value={selected?.id || ""} disabled={!exams.length} onChange={event => { setExamId(event.target.value); setFormError(""); }} aria-invalid={formError === "exam"} aria-describedby={formError === "exam" ? "quick-search-error" : undefined} required><option value="" disabled>{fr ? "Choisir le concours" : "اختر المسابقة"}</option>{exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title?.[lang] || exam.title?.ar || exam.id}</option>)}</select></label>
        </div>
        {!needsCenter && <label>{fr ? "Numéro du candidat" : "رقم المترشح"}<input name="candidate" value={number} onChange={event => { setNumber(sanitizeCandidateNumber(event.target.value)); if (formError === "number") setFormError(""); }} aria-invalid={formError === "number"} aria-describedby={formError === "number" ? "quick-search-error" : undefined} dir="ltr" inputMode="numeric" enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={20} pattern="[0-9]{1,20}" required placeholder={fr ? "Ex. 12345" : "12345"}/></label>}
        {needsCenter && <p className="identity-search-hint">{fr ? "Choisissez ensuite votre centre et votre numéro." : "اختر المركز ورقم المترشح في الخطوة التالية."}</p>}
        {formError && <p className="identity-form-error" id="quick-search-error" role="alert">{formError === "exam" ? (fr ? "Choisissez un concours." : "اختر المسابقة أولًا.") : (fr ? "Saisissez un numéro de candidat valide." : "أدخل رقم المترشح الصحيح.")}</p>}
        <button className="identity-primary" type="submit" disabled={!available.length}>{needsCenter ? (fr ? "Continuer" : "متابعة البحث") : (fr ? "Rechercher" : "بحث عن النتيجة")}{fr ? <ArrowRight aria-hidden="true"/> : <ArrowLeft aria-hidden="true"/>}</button>
        {catalogLoading && <p className="identity-catalog-status" role="status">{fr ? "Chargement des concours…" : "جارٍ تحميل المسابقات…"}</p>}
        {catalogStatus === "ready" && !available.length && <p className="identity-catalog-status" role="status">{fr ? "Aucun concours publié pour le moment." : "لا توجد نتائج منشورة حاليًا."}</p>}
        {catalogStatus === "error" && <div className="identity-catalog-error"><p role="alert">{fr ? "Impossible de charger les concours." : "تعذر تحميل المسابقات."}</p><button className="identity-retry" type="button" onClick={onRetry}>{fr ? "Réessayer" : "إعادة المحاولة"}</button></div>}
      </form>
      </div>
      <div className="identity-home-sidebar">
      <section className="identity-years scroll-mt-24" id="years">
        <h2>{fr ? "Résultats par année" : "النتائج حسب السنة"}</h2>
        <YearChoiceCards lang={lang} onSelectYear={onSelectYear} yearCards={yearCards}/>
      </section>
      <section className="identity-home-services">
        <h2>{fr ? "Services étudiants" : "خدمات الطالب"}</h2>
        <div className="identity-service-list">
          <a href="/lessons"><BookOpen aria-hidden="true"/><span>{fr ? "Cours et examens" : "الدروس والامتحانات"}</span>{fr ? <ChevronRight aria-hidden="true"/> : <ChevronLeft aria-hidden="true"/>}</a>
          <a href="/calculator"><Calculator aria-hidden="true"/><span>{fr ? "Calculer la moyenne" : "حاسبة المعدل"}</span>{fr ? <ChevronRight aria-hidden="true"/> : <ChevronLeft aria-hidden="true"/>}</a>
          <a href="/orientation"><Compass aria-hidden="true"/><span>{fr ? "Orientation" : "التوجيه الدراسي"}</span>{fr ? <ChevronRight aria-hidden="true"/> : <ChevronLeft aria-hidden="true"/>}</a>
        </div>
      </section>
      </div>
      <VerseCard />
      <PremiumSiteBanner asset={homepageBanner}/>
      <BackToTopButton/>
    </section>
  );
}
