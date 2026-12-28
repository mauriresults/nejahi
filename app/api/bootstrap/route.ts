import { neon } from "@neondatabase/serverless";
import { unstable_cache } from "next/cache";
import { PUBLIC_EXAMS_CACHE_TAG } from "../../../lib/cacheTags";
import { cleanExam, publicCatalog } from "../../../lib/publicCatalog";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

// One consistent DB snapshot. Only fields already exposed by the public routes.
const read = unstable_cache(async () => {
  const sql = neon(process.env.NEON_DATABASE_URL!, {fetchOptions:{signal:AbortSignal.timeout(4500)}});
  const [snapshot] = await sql`
    SELECT
      (SELECT coalesce(json_agg(e),'[]') FROM (
        SELECT source_key,table_name,title_ar,title_fr,description_ar,description_fr,
        year,tone,search_mode,number_column,name_column,score_column,decision_column,
        track_column,wilaya_column,moughataa_column,school_column,centre_column,
        birth_place_column,birth_date_column,ranked_view,total_rows,created_at,updated_at
        FROM published_exams WHERE is_active LIMIT 100
      ) e) AS exams,
      (SELECT coalesce(json_agg(c),'[]') FROM (
        SELECT content_key,title,value,type,storage_path,updated_at FROM site_content LIMIT 1000
      ) c) AS content,
      public.get_site_visit_count() AS count, public.get_site_online_count() AS online`;
  const controls = Object.fromEntries(snapshot.content.filter(r=>r.content_key.startsWith("ui_") && r.value!=null)
    .map(r=>[r.content_key,String(r.value)]));
  return {exams:publicCatalog(snapshot.exams.map(cleanExam)), content:snapshot.content, controls,
    count:Number(snapshot.count),online:Number(snapshot.online)};
}, ["home-bootstrap-v1"], {revalidate:30,tags:[PUBLIC_EXAMS_CACHE_TAG,"home-content"]});

export async function GET() {
  try {
    const start=Date.parse(process.env.MR_PEAK_START||"");
    const scheduledPeak=Date.now()>=start-900000 && Date.now()<start+21600000;
    return Response.json({...await read(),scheduledPeak},{headers:{
      "Cache-Control":"public, max-age=10, must-revalidate",
      "Vercel-CDN-Cache-Control":"public, s-maxage=15, must-revalidate"
    }});
  } catch {
    return Response.json({error:"Unavailable"},{status:503,headers:{"Cache-Control":"no-store","Retry-After":"30"}});
  }
}
