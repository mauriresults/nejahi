let until = 0;
export function backoff(ms = 60000) { until = Math.max(until,Date.now()+ms); }
export function busy() { return Date.now()<until; }
export function hiddenOrBusy() { return document.hidden || busy(); }
