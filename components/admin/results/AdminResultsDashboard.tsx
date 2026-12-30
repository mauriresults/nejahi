"use client";

import { useNavigationState } from "../../../hooks/useNavigationState";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import FastResultsUploadApplication from "./FastResultsUploadApplication";
import PublishedResultsManager from "./PublishedResultsManager";
import SiteControlPanel from "./SiteControlPanel";

type View = "home" | "publish" | "manage" | "site";

const ACTIONS: Array<{
  id: Exclude<View, "home">;
  title: string;
  description: string;
  icon: ReactNode;
}> = [
  {
    id: "publish",
    title: "نشر نتائج جديدة",
    description: "رفع ملف Excel، تحديد الأعمدة ثم نشر النتائج في الموقع.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>
    ),
  },
  {
    id: "manage",
    title: "إدارة النتائج المنشورة",
    description: "إخفاء نتيجة وزرها من الموقع أو إعادتها لاحقًا دون حذف البيانات.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/><circle cx="18" cy="18" r="2.5"/></svg>
    ),
  },
  {
    id: "site",
    title: "تعديل واجهة الموقع",
    description: "إظهار أو إخفاء الأقسام والأزرار وتعديل الأسماء الظاهرة للزوار.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M4 9h16M8 5v4"/></svg>
    ),
  },
];

const TITLES: Record<View, string> = {
  home: "ماذا تريد أن تفعل؟",
  publish: "نشر نتائج جديدة",
  manage: "إدارة النتائج المنشورة",
  site: "تعديل واجهة الموقع",
};

export default function AdminResultsDashboard() {
  const [view, setView] = useNavigationState<View>("adminResults", "home");
  const [visited, setVisited] = useState<View[]>([]);
  useEffect(() => { if (view !== "home") setVisited(old => old.includes(view) ? old : [...old, view]); }, [view]);
  const [secret, setSecret] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSecret(sessionStorage.getItem("mauriresults-admin-secret") || localStorage.getItem("mauriresults-admin-secret") || "");
  }, []);

  async function connect(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/published-exams", {
        headers: { "x-admin-secret": draft.trim() }, cache: "no-store", signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(response.status === 401 ? "كود الإدارة غير صحيح" : "تعذر التحقق. حاول مجددًا.");
      sessionStorage.setItem("mauriresults-admin-secret", draft.trim());
      localStorage.setItem("mauriresults-admin-secret", draft.trim());
      setSecret(draft.trim());
      setDraft("");
    } catch (err) {
      setError(err instanceof Error && err.name === "TimeoutError" ? "انتهت مهلة الاتصال." : err instanceof Error ? err.message : "تعذر الاتصال.");
    } finally { setBusy(false); }
  }

  function logout() {
    sessionStorage.removeItem("mauriresults-admin-secret");
    localStorage.removeItem("mauriresults-admin-secret");
    setSecret("");
    setDraft("");
    setError("");
    setView("home", { replace: true });
    setVisited([]);
  }

  function open(next: View) {
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="admin-results-dashboard" dir="rtl">
      <section className="admin-results-dashboard-shell">
        <header className="admin-results-dashboard-header">
          <div className="admin-results-brand">
            <span className="admin-results-brand-icon">MR</span>
            <div>
              <p>MauriResults Admin</p>
              <h1>لوحة إدارة النتائج والموقع</h1>
            </div>
          </div>
          {secret && view === "home" && <button type="button" onClick={logout} className="admin-results-site-link">خروج</button>}
        </header>

        {!secret ? (
          <form className="mr-results-login" onSubmit={connect}>
            <h2>الدخول إلى إدارة النتائج</h2>
            <label htmlFor="results-admin-secret">كود الإدارة</label>
            <input id="results-admin-secret" type="password" autoComplete="current-password" dir="ltr" value={draft} onChange={(event) => setDraft(event.target.value)} required />
            {error && <p role="alert" className="mr-admin-error">{error}</p>}
            <button disabled={busy || !draft.trim()} type="submit">{busy ? "جاري التحقق..." : "دخول"}</button>
          </form>
        ) : (<>
          {view === "home" && (
          <section className="admin-task-home">
            <div className="admin-task-intro">
              <h2>ماذا تريد أن تفعل؟</h2>
            </div>

            <div className="admin-task-grid admin-task-grid-three">
              {ACTIONS.map((action) => (
                <button data-tone={{publish:"green",manage:"blue",site:"gold"}[action.id]} className={`mr-tinted admin-task-card admin-task-card-${action.id}`} onClick={() => open(action.id)} type="button" key={action.id}>
                  <span className="admin-task-icon">{action.icon}</span>
                  <span className="admin-task-copy">
                    <strong>{action.title}</strong>
                    <em>{action.description}</em>
                  </span>
                  <span className="admin-task-arrow">←</span>
                </button>
              ))}
            </div>
          </section>
        )}
          <section className="admin-workspace" hidden={view === "home"} style={view === "home" ? { display: "none" } : undefined}>
            <div className="admin-workspace-bar">
              <button type="button" onClick={() => setView("home", { back: true })} className="admin-workspace-back">→ رجوع</button>
              <div>
                <h2>{TITLES[view]}</h2>
              </div>
            </div>

            <div className="admin-workspace-content">
              {(view === "publish" || visited.includes("publish")) && <div hidden={view !== "publish"} style={{ display: view === "publish" ? "contents" : "none" }}><FastResultsUploadApplication /></div>}
              {(view === "manage" || visited.includes("manage")) && <div hidden={view !== "manage"} style={{ display: view === "manage" ? "contents" : "none" }}><PublishedResultsManager /></div>}
              {(view === "site" || visited.includes("site")) && <div hidden={view !== "site"} style={{ display: view === "site" ? "contents" : "none" }}><SiteControlPanel /></div>}
            </div>
          </section>
        </>)}
      </section>
    </main>
  );
}
