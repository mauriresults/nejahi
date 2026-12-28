import { limit } from "../../../../../lib/pressure";
import { NextResponse } from "next/server";
import { isPublicResultSource } from "../../../../../lib/publishedSourceAccess";
import { tokenToSource } from "../../../../../lib/resultNumberLookup";
import { cachedNumberShard } from "../../../../../lib/resultShardCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 5;
export const preferredRegion = ["cdg1"];

const CACHE_CONTROL = "private, no-store, max-age=0";

function publicHeaders() {
  return {
    "Cache-Control": CACHE_CONTROL,
    "CDN-Cache-Control": CACHE_CONTROL,
    "Vercel-CDN-Cache-Control": CACHE_CONTROL,
    "Netlify-CDN-Cache-Control": CACHE_CONTROL,
    "X-Mauri-Search": "CDN-NUMBER-SHARD",
    Vary: "Accept-Encoding",
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ sourceToken: string; shard: string }> },
) {
  const denied = limit(_request, "result-shard", 15);
  if (denied) return denied;
  const { sourceToken, shard } = await context.params;
  const source = tokenToSource(sourceToken);
  const shardKey = String(shard || "").trim();

  if (!source || source === "concours" || !/^\d{3}$/.test(shardKey)) {
    return NextResponse.json(
      { candidates: {}, error: "Invalid result shard" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!(await isPublicResultSource(source))) {
    return NextResponse.json(
      { candidates: {}, error: "Result source is not published" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const result = await cachedNumberShard(source, shardKey);
  if ("error" in result) {
    return NextResponse.json(
      { candidates: {}, error: result.error },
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
    { candidates: result.candidates },
    { headers: publicHeaders() },
  );
}
