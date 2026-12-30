// Real institutional visual identities, stored locally to avoid external image failures.
import groups from "../data/academic/groups.json" with { type: "json" };
const ownMarks = {
  un:"un.webp", undb:"undb.svg", usia:"usia.webp", polytech:"polytech.webp",
  fm:"fm.webp", flsh:"flsh.webp", iscae:"iscae.webp", iseri:"iseri.webp",
  supnum:"supnum.webp",
};
export function academicMark(id) {
  const parent = groups.find(group => group.institutions.includes(id));
  const mark = ownMarks[id] || ownMarks[parent?.id];
  if (!mark) return null;
  return { src: "/institution-marks/"+mark, parentName: ownMarks[id] ? null : parent.ar };
}
