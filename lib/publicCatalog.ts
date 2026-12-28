import { LEGACY_2025_EXAMS } from "./legacyExamCatalog";
function isAdminPlaceholder(value: unknown) {
  const text = String(value || "").trim().toLowerCase();
  return Boolean(text) && (
    (text.includes("منشورة") && (text.includes("الأدمن") || text.includes("الادمن") || text.includes("admin"))) ||
    (text.includes("publi") && text.includes("administr"))
  );
}

function yearNumber(value: unknown) {
  const matched = String(value || "").match(/20\d{2}/)?.[0];
  return matched ? Number(matched) : 0;
}

function examKind(exam: Record<string, unknown>) {
  const identity = `${exam.table_name || ""} ${exam.title_ar || ""} ${exam.title_fr || ""}`.toLowerCase();
  if (/concours|c1as|كونكور|دخول السنة الأولى/.test(identity)) return "concours";
  if (/bepc|brevet|بريف|ابريفه|البريفيه/.test(identity)) return "brevet";
  if (/excellence|امتياز/.test(identity)) return "excellence";
  if (/session|complémentaire|complementaire|تكميلية|sc/.test(identity)) return "session";
  if (/bac|baccalaureat|baccalauréat|باكالوريا/.test(identity)) return "bac";
  return "results";
}

function generatedDescription(exam: Record<string, unknown>, language: "ar" | "fr") {
  const year = String(exam.year || yearNumber(exam.title_ar) || yearNumber(exam.title_fr) || "").trim();
  const suffixAr = year ? ` لسنة ${year}` : "";
  const suffixFr = year ? ` ${year}` : "";
  const descriptions = {
    ar: {
      concours: `ابحث بالولاية والمقاطعة والمركز ورقم المترشح${suffixAr}.`,
      brevet: `نتائج شهادة ختم الدروس الإعدادية الرسمية${suffixAr}.`,
      excellence: `نتائج مسابقة الامتياز الرسمية${suffixAr}.`,
      session: `نتائج الدورة التكميلية للباكالوريا${suffixAr}.`,
      bac: `النتائج الرسمية للباكالوريا${suffixAr}.`,
      results: `النتائج الرسمية المتاحة للبحث${suffixAr}.`,
    },
    fr: {
      concours: `Recherche par région, département, centre et numéro${suffixFr}.`,
      brevet: `Résultats officiels du BEPC${suffixFr}.`,
      excellence: `Résultats officiels du concours d’excellence${suffixFr}.`,
      session: `Résultats de la session complémentaire du Bac${suffixFr}.`,
      bac: `Résultats officiels du baccalauréat${suffixFr}.`,
      results: `Résultats officiels disponibles${suffixFr}.`,
    },
  };
  return descriptions[language][examKind(exam)];
}

function generatedTone(exam: Record<string, unknown>) {
  const kind = examKind(exam);
  if (kind === "concours") return "gold";
  if (kind === "brevet") return "blue";
  if (kind === "excellence") return "teal";
  if (kind === "session") return "amber";
  if (kind === "bac") return "green";
  return "purple";
}

export function cleanExam(exam: Record<string, unknown>): Record<string, unknown> {
  const descriptionAr = String(exam.description_ar || "").trim();
  const descriptionFr = String(exam.description_fr || "").trim();
  const uploaded = String(exam.source_key || "").startsWith("upload:");
  const kind = examKind(exam);
  return {
    ...exam,
    track_column: kind === "brevet" || kind === "concours" ? null : exam.track_column,
    description_ar: uploaded && (!descriptionAr || isAdminPlaceholder(descriptionAr) || descriptionAr === "\u200B") ? generatedDescription(exam, "ar") : descriptionAr,
    description_fr: uploaded && (!descriptionFr || isAdminPlaceholder(descriptionFr) || descriptionFr === "\u200B") ? generatedDescription(exam, "fr") : descriptionFr,
    tone: String(exam.tone || "").trim() && exam.tone !== "green" ? exam.tone : generatedTone(exam),
  };
}

function sortExams(rows: ReadonlyArray<Record<string, unknown>>) {
  const kindPriority: Record<string, number> = { bac: 0, brevet: 1, concours: 2, excellence: 3, session: 4, results: 5 };
  return [...rows].sort((a, b) => {
    const byYear = yearNumber(b.year) - yearNumber(a.year);
    if (byYear) return byYear;
    const byKind = (kindPriority[examKind(a)] ?? 99) - (kindPriority[examKind(b)] ?? 99);
    if (byKind) return byKind;
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  });
}

export function publicCatalog(uploadedRows: ReadonlyArray<Record<string, unknown>>) {
  const byIdentity = new Map<string, Record<string, unknown>>();
  const identity = (exam: Record<string, unknown>) => `${String(exam.source_key || "")}:${String(exam.year || yearNumber(exam.title_ar) || "")}`;
  for (const exam of LEGACY_2025_EXAMS.map(cleanExam)) byIdentity.set(identity(exam), exam);
  for (const exam of uploadedRows) byIdentity.set(identity(exam), exam);
  return sortExams([...byIdentity.values()]);
}

