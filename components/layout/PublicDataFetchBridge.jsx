"use client";

import { useLayoutEffect } from "react";

const PUBLIC_RESOURCES = new Set([
  "site_content",
  "bac_stats",
  "bac_region_stats",
  "bac_school_stats",
  "bac_track_stats",
  "bac_top_students",
  "brevet_stats",
  "brevet_region_stats",
  "brevet_school_stats",
  "brevet_top_students",
  "concours_stats",
  "concours_region_stats",
  "concours_moughataa_stats",
  "concours_school_stats",
  "concours_top_students",
  "excellence_1as_stats",
  "excellence_1as_region_stats",
  "excellence_1as_top_students",
  "bac_session2_stats",
  "bac_session2_region_stats",
  "bac_session2_track_stats",
  "bac_session2_top_students",
]);

function resolveUrl(input) {
  try {
    const raw = typeof input === "string" || input instanceof URL ? input : input?.url;
    return raw ? new URL(raw, window.location.origin) : null;
  } catch {
    return null;
  }
}

function publicResource(input) {
  const url = resolveUrl(input);
  if (!url || !url.hostname.endsWith(".supabase.co") || !url.pathname.startsWith("/rest/v1/")) return "";
  const resource = decodeURIComponent(url.pathname.slice("/rest/v1/".length)).split("/")[0];
  return PUBLIC_RESOURCES.has(resource) ? resource : "";
}

function rowIds(row) {
  return [
    row?.id,
    row?.Num_Bac, row?.NUM_BAC, row?.Numero,
    row?.["Numéro"],
    row?.Num_Bepc,
    row?.Num_Excellence_1AS,
    row?.["Numéro_C1AS"],
    row?.Numero_C1AS,
    row?.NODOSS,
  ].map((value) => String(value || "").trim()).filter(Boolean);
}

export function rememberRows(source, rows) {
    if (!rows.length) return;
    if (!(window.__mauriResultRows instanceof Map)) window.__mauriResultRows = new Map();
    window.__mauriResultRows.clear();
    rows.forEach((row) => {
      rowIds(row).forEach((id) => {
        window.__mauriResultRows.set(`${source}:${id}`, row);
      });
    });
    window.dispatchEvent(new CustomEvent("mauriresults:raw-result", { detail: { source: source, count: rows.length } }));

}

export default function PublicDataFetchBridge() {
  useLayoutEffect(() => {
    if (window.location.pathname.startsWith("/admin")) return undefined;

    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init = {}) => {
      const method = String(init?.method || (typeof input === "object" && input?.method) || "GET").toUpperCase();
      const resource = method === "GET" ? publicResource(input) : "";
      if (resource) {
        const headers = new Headers(init?.headers || (typeof input === "object" ? input?.headers : undefined));
        headers.delete("apikey");
        headers.delete("authorization");
        headers.set("Accept", "application/json");

        return originalFetch(`/api/public-data?resource=${encodeURIComponent(resource)}`, {
          ...init,
          method: "GET",
          headers,
        });
      }

      return originalFetch(input, init);
    };
    return () => { window.fetch = originalFetch; };
  }, []);
  return null;
}
