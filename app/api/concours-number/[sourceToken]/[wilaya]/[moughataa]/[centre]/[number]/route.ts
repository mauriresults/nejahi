import { limit } from "../../../../../../../../lib/pressure";
import { NextResponse } from "next/server";
import { isPublicResultSource } from "../../../../../../../../lib/publishedSourceAccess";
import {
  normalizeCandidateNumber,
  tokenToSource,
} from "../../../../../../../../lib/resultNumberLookup";
import { fetchExactConcoursResult } from "../../../../../../../../lib/resultNumberLookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 5;
export const preferredRegion = ["fra1"];

const CACHE_CONTROL = "private, no-store, max-age=0";

function clean(value: string, maxLength = 160) {
  return String(value || "").replace(/\u0000/g, "").trim().slice(0, maxLength);
}

export async function GET(
  _request: Request,
  context: {
    params: Promise<{
      sourceToken: string;
      wilaya: string;
      moughataa: string;
      centre: string;
      number: string;
    }>;
  },
) {
  const denied = limit(_request, "concours-number", 45);
  if (denied) return denied;
  const params = await context.params;
  const source = tokenToSource(params.sourceToken);
  const candidateKey = normalizeCandidateNumber(params.number);
  const wilaya = clean(params.wilaya);
  const moughataa = clean(params.moughataa);
  const centre = clean(params.centre);

  if (source !== "concours" && !source.startsWith("upload:")) {
    return NextResponse.json(
      { rows: [], error: "Invalid source" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (![candidateKey, wilaya, moughataa, centre].every(Boolean)) {
    return NextResponse.json(
      { rows: [], error: "All location fields and candidate number are required" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!(await isPublicResultSource(source))) {
    return NextResponse.json(
      { rows: [], error: "Result source is not published" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const result = await fetchExactConcoursResult(source,candidateKey,wilaya,moughataa,centre);
  if ("error" in result) {
    return NextResponse.json(
      { rows: [], error: result.error },
      {
        status: result.status,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": result.status >= 500 ? "2" : "1",
        },
      },
    );
  }

  return NextResponse.json(
    { rows: result.rows },
    {
      headers: {
        "Cache-Control": CACHE_CONTROL,
        "CDN-Cache-Control": CACHE_CONTROL,
        "Vercel-CDN-Cache-Control": CACHE_CONTROL,
        "Netlify-CDN-Cache-Control": CACHE_CONTROL,
        "X-Mauri-Search": "PRIVATE-CENTRE",
        Vary: "Accept-Encoding",
      },
    },
  );
}
