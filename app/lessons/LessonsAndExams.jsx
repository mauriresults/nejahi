"use client";
import { pushNavigation, backNavigation, backOrReplace } from "../../lib/navigationHistory.mjs";

import { BookOpen, ClipboardCheck, LibraryBig } from "lucide-react";
import { useEffect, useState } from "react";
import ExamLibrary from "../../components/documents/ExamLibrary";
import ExternalResourceCollections from "../../components/documents/ExternalResourceCollections";
import LessonsExplorer from "./LessonsExplorer";

const COPY = {
  ar: {
    title: "الدروس ومواضيع الامتحانات",
    description: "الكتب والدروس المدرسية، ومواضيع المسابقات الوطنية مع الحلول والمذكرات والمراجع، في قسم واحد منظم وسهل التحميل.",
    lessons: "الكتب",
    lessonsDesc: "كتب المراحل الابتدائية والإعدادية والثانوية",
    exams: "الامتحانات",
    examsDesc: "باكالوريا وابريفه وكونكور والامتياز مع الحلول",
    resources: "المراجع",
    resourcesDesc: "ملفات مرتبة حسب المستوى والسنة",
    home: "الرئيسية",
  },
  fr: {
    title: "Cours et sujets d’examens",
    description: "Les manuels scolaires, les cours et les sujets des concours nationaux avec corrigés et références, réunis dans une seule rubrique.",
    lessons: "Livres",
    lessonsDesc: "Manuels du primaire, collège et lycée",
    exams: "Examens",
    examsDesc: "Bac, Brevet, Concours et Excellence avec corrigés",
    resources: "Ressources",
    resourcesDesc: "Documents classés par année et niveau",
    home: "Accueil",
  },
};

function tabFromLocation() {
  if (typeof window === "undefined") return "lessons";
  const tab = new URLSearchParams(window.location.search).get("tab");
  return tab === "exams" || tab === "resources" ? tab : "lessons";
}

export default function LessonsAndExams({ initialTab = "lessons" }) {
  const [lang, setLang] = useState("ar");
  const [tab, setTab] = useState(["exams", "resources"].includes(initialTab) ? initialTab : "lessons");

  useEffect(() => {
    const syncLanguage = (event) => {
      setLang(event?.detail?.lang || localStorage.getItem("mauriresults-lang") || "ar");
    };
    syncLanguage();
    setTab(tabFromLocation());
    const syncTab = () => setTab(tabFromLocation());
    window.addEventListener("mauriresults:language-change", syncLanguage);
    window.addEventListener("popstate", syncTab);
    return () => {
      window.removeEventListener("mauriresults:language-change", syncLanguage);
      window.removeEventListener("popstate", syncTab);
    };
  }, []);

  const text = COPY[lang] || COPY.ar;

  function selectTab(nextTab) {
    setTab(nextTab);
    const url = new URL(window.location.href);
    if (nextTab === "exams" || nextTab === "resources") url.searchParams.set("tab", nextTab);
    else url.searchParams.delete("tab");
    for (const param of ["stage", "grade", "level", "subject", "kind", "competition", "branch", "year"]) {
      url.searchParams.delete(param);
    }
    pushNavigation(url);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div data-no-auto-translate dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 text-slate-950 dark:bg-[#06110c] dark:text-white">
      <div className="hidden pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-48 -left-48 h-[480px] w-[480px] rounded-full bg-amber-400/5 blur-3xl" />
      </div>

      <div className="app-shell identity-library-header relative mx-auto w-full max-w-7xl pb-2 pt-4">


        <header className="identity-library-title">
          <div className="hidden absolute inset-0 opacity-20" aria-hidden="true">
            <div className="absolute -left-16 top-0 h-56 w-56 rounded-full border-[40px] border-emerald-300/20" />
            <div className="absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-amber-300/20 blur-3xl" />
          </div>
          <div className="relative max-w-4xl">

            <h1>{text.title}</h1>
          </div>
        </header>

        <div className="identity-library-tabs mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-white/10 dark:bg-white/5">
          <button className={`rounded-xl px-2 py-3 text-start transition ${tab === "lessons" ? "bg-mauri-green text-white shadow-lg shadow-emerald-900/15" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"}`} data-tone="green" onClick={() => selectTab("lessons")} type="button" aria-pressed={tab === "lessons"}>
            <span className="flex items-center gap-2 text-sm font-black sm:text-base"><BookOpen className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />{text.lessons}</span>
            <span className="mt-1 hidden text-xs font-semibold opacity-80 sm:block">{text.lessonsDesc}</span>
          </button>
          <button className={`rounded-xl px-2 py-3 text-start transition ${tab === "exams" ? "bg-mauri-green text-white shadow-lg shadow-emerald-900/15" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"}`} data-tone="blue" onClick={() => selectTab("exams")} type="button" aria-pressed={tab === "exams"}>
            <span className="flex items-center gap-2 text-sm font-black sm:text-base"><ClipboardCheck className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />{text.exams}</span>
            <span className="mt-1 hidden text-xs font-semibold opacity-80 sm:block">{text.examsDesc}</span>
          </button>
          <button className={`rounded-xl px-2 py-3 text-start transition sm:px-3 ${tab === "resources" ? "bg-mauri-green text-white shadow-lg shadow-emerald-900/15" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"}`} data-tone="plum" onClick={() => selectTab("resources")} type="button" aria-pressed={tab === "resources"}>
            <span className="flex items-center gap-2 text-xs font-black sm:text-base"><LibraryBig className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />{text.resources}</span>
            <span className="mt-1 hidden text-xs font-semibold opacity-80 sm:block">{text.resourcesDesc}</span>
          </button>
        </div>
      </div>

      {tab === "lessons" ? (
        <LessonsExplorer />
      ) : tab === "resources" ? (
        <ExternalResourceCollections />
      ) : (
        <section className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
          <ExamLibrary />
        </section>
      )}
    </div>
  );
}
