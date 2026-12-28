import { validate } from "./recover.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const exams = JSON.parse(
  readFileSync(new URL("./exams.json", import.meta.url)),
);
const files = {};
for (const entry of [
  "index.html",
  "404.html",
  "site.js",
  "site.css",
  "site.webmanifest",
  "brand.svg",
  "robots.txt",
  "sitemap.xml",
  "books.json",
  "catalog.json",
])
  files["/" + entry] = "a".repeat(32);
files["/catalog.json"] = "d4fd1bdcc47481fc9f8b8c86fda7fd62";
for (const { id, centre } of exams) {
  const dir = "/d/" + id + "/";
  if (centre) files[dir + "centres.json"] = "b".repeat(32);
  for (let i = 0; i < (centre ? (id === "c26" ? 1490 : 1402) : 256); i++)
    files[dir + i + ".json"] = "c".repeat(32);
}
const d = {
  files,
  environment: "production",
  uses_functions: false,
  latest_stage: { name: "deploy", status: "success" },
};
validate(d);
assert.throws(() => validate({ ...d, uses_functions: true }));
assert.throws(() => validate({ ...d, environment: "preview" }));
delete files["/d/c25/0.json"];
files["/other"] = "0".repeat(32);
assert.throws(() => validate(d));
console.log("Manifest checks passed");
