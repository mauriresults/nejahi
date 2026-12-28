import { limit } from "../../../../../lib/pressure";
import { NextResponse } from "next/server";
import { isPublicResultSource } from "../../../../../lib/publishedSourceAccess";
import {
  normalizeCandidateNumber,
  tokenToSource,
} from "../../../../../lib/resultNumberLookup";
import { fetchExactNumberResult } from "../../../../../lib/resultNumberLookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;
export const preferredRegion = ["fra1"];

const CACHE_CONTROL = "private, no-store, max-age=0";

function publicHeaders() {
  return {
    "Cache-Control": CACHE_CONTROL,
    "CDN-Cache-Control": CACHE_CONTROL,
    "Vercel-CDN-Cache-Control": CACHE_CONTROL,
    "Netlify-CDN-Cache-Control": CACHE_CONTROL,
    "X-Mauri-Search": "PRIVATE-EXACT",
    Vary: "Accept-Encoding",
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ sourceToken: string; number: string }> },
) {
  const denied = limit(_request, "result-number", 45);
  if (denied) return denied;
  const { sourceToken, number } = await context.params;
  const source = tokenToSource(sourceToken);
  const candidateKey = normalizeCandidateNumber(number);

  if (!source) {
    return NextResponse.json(
      { rows: [], error: "Unknown source" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!candidateKey) {
    return NextResponse.json(
      { rows: [], error: "Candidate number must contain digits only" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!(await isPublicResultSource(source))) {
    return NextResponse.json(
      { rows: [], error: "Result source is not published" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const result = await fetchExactNumberResult(source,candidateKey);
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

  return NextResponse.json({rows:result.rows}, {headers:publicHeaders()});
}
