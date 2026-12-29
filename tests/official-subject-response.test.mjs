import test from "node:test";
import assert from "node:assert/strict";
import { classifyOfficialSubjectResponse, officialNumber } from "../lib/officialSubjectResponse.mjs";

test("ministry HTML fallback is unavailable, never a missing candidate", () => {
  assert.equal(classifyOfficialSubjectResponse({ ok: true, status: 200, data: null }), "DEC_UNAVAILABLE");
  assert.equal(classifyOfficialSubjectResponse({ ok: false, status: 503, data: {} }), "DEC_UNAVAILABLE");
  assert.equal(classifyOfficialSubjectResponse({ ok: false, status: 404, data: null }), "NOT_FOUND");
  assert.equal(classifyOfficialSubjectResponse({ ok: true, status: 200, data: [] }), "NOT_FOUND");
  assert.equal(classifyOfficialSubjectResponse({ ok: true, status: 200, data: { notes: [] } }), "");
});
test("missing scores never become zero; an actual zero remains zero", () => {
  for (const value of [null, undefined, "", " ", false, {}, NaN]) {
    assert.equal(officialNumber(value), null);
  }
  assert.equal(officialNumber("0"), 0);
  assert.equal(officialNumber("15,75"), 15.75);
});
