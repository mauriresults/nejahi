// A missing candidate is not the same as an unavailable or replaced ministry API.
export function classifyOfficialSubjectResponse({ ok, status, data }) {
  if (status === 404) return "NOT_FOUND";
  if (!ok || data === null || typeof data !== "object") return "DEC_UNAVAILABLE";
  if (Array.isArray(data) && !data.length) return "NOT_FOUND";
  return "";
}

export function officialNumber(value) {
  if (value == null || (typeof value !== "number" && typeof value !== "string")) return null;
  const text = String(value).trim().replace(",", ".");
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}
