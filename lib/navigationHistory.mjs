const KEY = "mauriNavigation";
let sequence = 0;
const path = () => location.pathname + location.search + location.hash;
export function navigationEntry() {
  const entry = history.state?.[KEY];
  return entry?.path === path() ? entry : null;
}
export function ensureNavigation() {
  const existing = navigationEntry();
  if (existing) return existing;
  const entry = { id: Date.now().toString(36) + "-" + (++sequence), path: path(), parent: null, data: {} };
  history.replaceState({ ...history.state, [KEY]: entry }, "", entry.path);
  return entry;
}
export function pushNavigation(url, data = {}, { replace = false, force = false } = {}) {
  const previous = ensureNavigation();
  const target = new URL(url, location.href);
  const nextPath = target.pathname + target.search + target.hash;
  if (!force && nextPath === previous.path && JSON.stringify(data) === JSON.stringify(previous.data)) return previous;
  const entry = { id: replace ? previous.id : Date.now().toString(36) + "-" + (++sequence), path: nextPath, parent: replace ? previous.parent : { id: previous.id, path: previous.path }, data };
  history[replace ? "replaceState" : "pushState"]({ ...history.state, [KEY]: entry }, "", nextPath);
  return entry;
}
export function backNavigation(expectedPath) {
  const entry = navigationEntry();
  if (!entry?.parent || (expectedPath != null && entry.parent.path !== expectedPath)) return false;
  history.back();
  return true;
}
export function backOrReplace(url) {
  if (backNavigation(url)) return;
  pushNavigation(url, {}, { replace: true });
  window.dispatchEvent(new PopStateEvent("popstate"));
}
