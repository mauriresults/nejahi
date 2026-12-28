import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const base = new URL(process.argv[2] ?? "https://mauri-results.pages.dev");
assert.equal(base.protocol, "https:");
assert.match(base.hostname, /^(?:[a-z0-9-]+\.)?mauri-results\.pages\.dev$/);
const expected = JSON.parse(
  readFileSync(new URL("./exams.json", import.meta.url)),
);
async function get(path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(new URL(path, base), {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      assert.equal(r.status, 200, path);
      assert.ok(
        r.headers
          .get("content-security-policy")
          ?.includes("default-src 'self'"),
      );
      if (path.startsWith("/d/"))
        assert.match(r.headers.get("x-robots-tag") ?? "", /noindex/);
      if (path.endsWith(".json")) {
        assert.match(r.headers.get("content-type"), /application\/json/);
        return await r.json();
      }
      return await r.text();
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}
const [html, js, css, catalog, books] = await Promise.all(
  ["/", "/site.js", "/site.css", "/catalog.json", "/books.json"].map(get),
);
assert.ok(
  html.includes("/site.js") &&
    js.includes("catalog.json") &&
    css.includes(".score") &&
    books.length,
);
assert.equal(catalog.exams.length, expected.length);
const samples = [];
for (const spec of expected) {
  const exam = catalog.exams.find((e) => e.id === spec.id);
  for (const key of Object.keys(spec))
    assert.equal(exam[key], spec[key], spec.id + " " + key);
  const [id, grade, centre] = exam.top[0];
  if (spec.centre)
    assert.equal(
      (await get("/d/" + spec.id + "/centres.json"))[centre].length,
      3,
    );
  const rows = await get(
    "/d/" + spec.id + "/" + (spec.centre ? centre : id % 256) + ".json",
  );
  assert.ok(
    rows.every(
      (row) =>
        row.length === 6 &&
        Number.isSafeInteger(row[0]) &&
        typeof row[1] === "string" &&
        Number.isInteger(row[2]) &&
        Number.isInteger(row[3]),
    ),
  );
  assert.ok(
    rows.some((row) => row[0] === id && row[1] === grade),
    spec.id,
  );
  samples.push([JSON.stringify(rows), id, grade]);
}
console.log(
  "OK",
  base.origin,
  catalog.version,
  samples.length,
  "exams",
  catalog.exams.reduce((sum, v) => sum + v.count, 0),
  "rows in catalog",
);
if (process.argv.includes("--bench")) {
  const t = performance.now();
  for (let i = 0; i < 100000; i++) {
    const [body, id, grade] = samples[i % samples.length];
    assert.ok(
      JSON.parse(body)
        .filter((row) => row[0] === id)
        .some((row) => row[1] === grade),
    );
  }
  console.log(
    "100000 local JSON parse and search iterations in",
    Math.round(performance.now() - t),
    "ms. No network traffic in loop.",
  );
}
