import {backoff,announcement,peakHome} from "./traffic.mjs";
export const assets = "https://mauri-results.pages.dev";
let pending, expires = 0;
let lastRevisions;
export function resetHome() { pending = null; expires = 0; }

export function bootstrap() {
  if (pending && Date.now()<expires) return pending;
  expires = Date.now()+30000;
  pending = (async()=>{
    let data;
    try {
      if (typeof window!=="undefined" && location.pathname==="/") {
        try {
          const r=await fetch(assets+"/release.json",{credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(2200)});
          const fresh=r.ok?peakHome(await r.json()):null;
          if(fresh && !lastRevisions){
            backoff(45000);
            return fresh;
          }
        } catch { /* local origin remains authoritative */ }
      }
      const response = await fetch("/api/bootstrap",{signal:AbortSignal.timeout(5200)});
      if (!response.ok) throw Error();
      data = await response.json();
      if (!Array.isArray(data.exams)) throw Error();
      lastRevisions=new Map(data.exams.map(e=>[e.source_key,[e.year,Date.parse(e.updated_at||"2000-01-01")].join(":")]));
      if (data.scheduledPeak || announcement(data.exams) || data.online>=200 || data.controls?.ui_high_traffic==="true") backoff(90000);
    } catch {
      backoff();
      try {
        const response = await fetch(assets+"/release.json",{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(4000)});
        if (!response.ok) throw Error();
        const {exams} = await response.json();
        data = {exams:exams.filter(e=>!lastRevisions || lastRevisions.get(e.source_key)===[e.year,Date.parse(e.updated_at||"2000-01-01")].join(":")),emergency:true};
      } catch { resetHome(); throw Error("Catalogue unavailable"); }
    }
    return data;
  })();
  return pending;
}

export async function homeFetch(path,init) {
  if (location.pathname!=="/" || process.env.NEXT_PUBLIC_NEON_MODE!=="1") return fetch(path,init);
  const data = await bootstrap();
  init?.signal?.throwIfAborted();
  if (path==="/api/public-exams") return Response.json({exams:data.exams});
  if (data.emergency) return new Response("{}",{status:503});
  if (path==="/api/site-controls") return Response.json({controls:data.controls});
  if (path==="/api/visitors") return Response.json({count:data.count});
  if (path==="/api/online") return Response.json({online:data.online});
  return fetch(path,init);
}
