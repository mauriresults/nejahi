// Neon serializes nested json_agg timestamps with a UTC offset and microseconds.
// Top-level timestamps come back as Date objects at millisecond precision.
export function sameCatalogue(home,release){
  if(!Array.isArray(home)||!Array.isArray(release)||!home.length||home.length!==release.length)return false;
  const index=new Map(release.map(e=>[e.source_key,e]));
  if(index.size!==home.length)return false;
  const time=e=>e.updated_at?new Date(e.updated_at).getTime():0;
  return home.every(e=>{
    const r=index.get(e.source_key);
    return r && index.delete(e.source_key) && r.year===e.year &&
      time(r)===time(e) && Number(r.total_rows)===Number(e.total_rows);
  });
}
