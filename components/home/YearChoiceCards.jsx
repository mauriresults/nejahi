"use client";
import { useMemo } from "react";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { mergeYearCards, normalizeHomeYearId, normalizeYearTitle } from "./yearCards";

export default function YearChoiceCards({ lang = "ar", onSelectYear, yearCards }) {
  const cards = useMemo(() => mergeYearCards(yearCards), [yearCards]);
  const fr = lang === "fr";
  return <section className="identity-year-list" aria-label={fr ? "Années des résultats" : "سنوات النتائج"}>
    {cards.map((year, index) => {
      const id = normalizeHomeYearId(year);
      const available = year.available === true;
      const title = normalizeYearTitle(year.title?.[lang], id, lang);
      return <a data-tone={index===0?"green":"blue"} className={`mr-tinted identity-year-row${index === 0 && available ? " identity-year-current" : ""}`} key={id} href={available ? `#${id}` : undefined} aria-disabled={!available} aria-label={title} onClick={event => { if (!available) { event.preventDefault(); return; } if (onSelectYear) { event.preventDefault(); onSelectYear({...year, id, available: true}); } }}>
        <span className="identity-year-icon"><CalendarDays aria-hidden="true"/></span>
        <span className="identity-year-info"><strong>{id.replace("year-", "")}</strong><small>{available ? (fr ? "Résultats disponibles" : "نتائج متاحة") : (fr ? "Bientôt" : "قريبًا")}</small></span>
        {available && (fr ? <ArrowRight aria-hidden="true"/> : <ArrowLeft aria-hidden="true"/>)}
      </a>;
    })}
  </section>;
}
