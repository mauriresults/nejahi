let until = 0;
export function backoff(ms = 60000) { until = Math.max(until,Date.now()+ms); }
export function busy() { return Date.now()<until; }
export function hiddenOrBusy() { return document.hidden || busy(); }

// Only a newly activated exam starts a six-hour window. Keep the clock bounded
// for tabs left open and re-evaluate when the catalogue is read again.
export function announcement(exams,now=Date.now()){
  return exams.some(e=>{
    const age=now-Date.parse(e.updated_at);
    return e.source_key?.startsWith("upload:") && age>=0 && age<21600000;
  });
}
export function peakHome(release,now=Date.now()){
  const h=release?.peakHome;
  if(release?.version!=="v1" || !Array.isArray(release.exams) || !h ||
    !Number.isFinite(h.at) || now<h.at || now-h.at>=1800000 ||
    !Array.isArray(h.content) || !announcement(release.exams,now))return null;
  return {exams:release.exams,content:h.content,controls:h.controls,count:h.count,online:h.online,peak:true};
}
