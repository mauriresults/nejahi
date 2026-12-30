"use client";

import { useEffect, useRef } from "react";
import { ensureNavigation, navigationEntry, pushNavigation, backNavigation } from "../lib/navigationHistory.mjs";

const STATIC_VIEWS = new Set(["analytics", "toppers", "contact", "ranking", "result"]);

export function parseHashRoute(hash, exams = []) {
  const value = String(hash || "").replace(/^#/, "").trim();
  if (!value || value === "quick-search") return { view: "home", yearId: "year-2025", examId: "" };
  if (/^year-\d{4}$/.test(value)) return { view: "year", yearId: value, examId: "" };
  if (STATIC_VIEWS.has(value)) return { view: value, yearId: "", examId: "" };
  const exam = exams.find((item) => item.id === value);
  if (exam || value.startsWith("upload-")) {
    return { view: "exam", yearId: exam?.year ? `year-${exam.year}` : "", examId: value };
  }
  return { view: "home", yearId: "year-2025", examId: "" };
}

function emitRouteChange(detail) {
  window.dispatchEvent(new CustomEvent("mauriresults:routechange", { detail }));
}

export function writeHashRoute(hash, state = {}, { replace = false, force = false } = {}) {
  const cleanHash = String(hash || "").replace(/^#/, "");
  const base = `${window.location.pathname}${window.location.search}`;
  const url = cleanHash ? `${base}#${cleanHash}` : base;
  const entry = pushNavigation(url, { ...state, hash: cleanHash }, { replace, force });
  emitRouteChange({ ...state, hash: cleanHash, source: "write" });
  return entry;
}

export function backHashRoute(hash, state = {}) {
  if (backNavigation()) return;
  writeHashRoute(hash, state, { replace: true });
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function useHashRoute(exams, onRoute) {
  const callbackRef = useRef(onRoute);
  callbackRef.current = onRoute;

  useEffect(() => {
    let last = "";
    const fingerprint = () => ensureNavigation().id + ":" + window.location.hash;
    const onWrite = (event) => { if (event.detail?.source === "write") last = fingerprint(); };
    const sync = (event) => {
      const key = fingerprint();
      if (event?.type === "hashchange" && key === last) return;
      last = key;
      const entry = navigationEntry();
      const parsed = parseHashRoute(window.location.hash, exams);
      const route = { ...parsed, ...(entry?.data?.view === parsed.view ? entry.data : {}), entryId: entry?.id, fromHistory: !!event };
      callbackRef.current(route);
      if (event) emitRouteChange({ ...route, source: event.type });
    };

    sync();
    window.addEventListener("mauriresults:routechange", onWrite);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("mauriresults:routechange", onWrite);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [exams]);
}
