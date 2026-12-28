import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { PUBLIC_EXAMS_CACHE_TAG } from "../../../lib/cacheTags";
import { cleanExam, publicCatalog } from "../../../lib/publicCatalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SITE_URL = "https://mauri-results.vercel.app";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || (process.env.NEXT_PUBLIC_NEON_MODE === "1" ? "neon-internal" : process.env.SUPABASE_SERVICE_ROLE_KEY);
const PUBLIC_CACHE = "public, s-maxage=20, stale-while-revalidate=10";
const REQUIRED_APP_VERSION = "3.3.0";

async function fetchPublishedExamsUncached(): Promise<{ rows: Array<Record<string, unknown>> }> {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("Catalogue unavailable");
  const url = new URL(`${SUPABASE_URL}/rest/v1/published_exams`);
  url.searchParams.set("select", "source_key,table_name,title_ar,title_fr,description_ar,description_fr,year,tone,search_mode,number_column,name_column,score_column,decision_column,track_column,wilaya_column,moughataa_column,school_column,centre_column,birth_place_column,birth_date_column,ranked_view,total_rows,created_at,updated_at");
  url.searchParams.set("is_active", "eq.true");
  url.searchParams.set("limit", "100");
  const response = await fetch(url, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, Accept: "application/json", Prefer: "count=none" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error("Catalogue unavailable");
  const rows = (text ? JSON.parse(text) : [])
    .filter((exam: Record<string, unknown>) => /^[A-Za-z_][A-Za-z0-9_]{1,62}$/.test(String(exam.table_name || "").trim()))
    .map(cleanExam);
  return { rows };
}

const fetchPublishedExams = unstable_cache(
  fetchPublishedExamsUncached,
  ["mauriresults-public-exams-v6-neon"],
  { revalidate: 20, tags: [PUBLIC_EXAMS_CACHE_TAG] }
);

function legacyUpdateExam(): Record<string, unknown> {
  return {
    source_key: "update_required_v3",
    table_name: "update_required_v3",
    title_ar: "هذا الإصدار متوقف",
    title_fr: "Cette version est arrêtée",
    description_ar: "يمكنك متابعة نتائج موريتانيا عبر موقع MauriResults دون تنزيل تطبيق.",
    description_fr: "Consultez désormais vos résultats directement sur le site MauriResults, sans télécharger d’application.",
    year: "2026",
    tone: "amber",
    search_mode: "number",
    number_column: "Numero",
    name_column: "NOM",
    score_column: "MOD",
    decision_column: "KR",
    track_column: null,
    total_rows: 0,
    created_at: new Date().toISOString(),
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const explicitClient = url.searchParams.get("client");
  const nativeClient = request.headers.get("x-mauriresults-client");
  const isBrowserRequest = Boolean(
    request.headers.get("sec-fetch-site")
    || request.headers.get("sec-fetch-mode")
    || request.headers.get("referer")
  );
  const legacyAgent = /okhttp|expo|reactnative|react-native/i.test(request.headers.get("user-agent") || "");
  const client = explicitClient || (!isBrowserRequest && legacyAgent ? "mobile" : null);
  const legacyMobile = client === "mobile" && nativeClient !== "flutter-native";

  if (legacyMobile) {
    return NextResponse.json(
      {
        exams: [legacyUpdateExam()],
        updateRequired: true,
        minimumSupportedVersion: REQUIRED_APP_VERSION,
        downloadUrl: SITE_URL,
        message: "هذا الإصدار متوقف. استخدم الموقع لمتابعة النتائج.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "CDN-Cache-Control": "no-store",
          Vary: "X-MauriResults-Client, Accept-Encoding",
        },
      }
    );
  }

  try {
    const result = await fetchPublishedExams();
    const exams = publicCatalog(result.rows);
    return NextResponse.json(
      { exams },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "CDN-Cache-Control": PUBLIC_CACHE,
          "Vercel-CDN-Cache-Control": PUBLIC_CACHE,
          Vary: "X-MauriResults-Client, User-Agent, Accept-Encoding",
        },
      }
    );
  } catch {
    return NextResponse.json({ exams: [], error: "Catalogue temporarily unavailable" }, {
      status: 503,
      headers: { "Cache-Control": "no-store", "CDN-Cache-Control": "no-store", "Retry-After": "30" },
    });
  }
}
