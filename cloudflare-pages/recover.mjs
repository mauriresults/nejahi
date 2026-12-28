// Recreate a verified release from an existing static Pages manifest.
// No database or candidate records are copied to GitHub or the workstation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } =
  process.env;
const release = "ef1cd30c-d5e2-4e4d-88f1-4ce54f0f2eb1";
const previous = "0f227371-9f2c-464c-849a-b2105b96267b";
const headers = readFileSync(
  new URL("./public/_headers", import.meta.url),
  "utf8",
);
const prefix =
  "https://api.cloudflare.com/client/v4/accounts/" +
  account +
  "/pages/projects/mauri-results";
export function validate(source) {
  assert.equal(source.environment, "production");
  assert.equal(source.latest_stage.status, "success");
  assert.equal(source.latest_stage.name, "deploy");
  assert.equal(source.uses_functions, false);
  const files = source.files;
  assert.equal(Object.keys(files).length, 5208);
  assert.ok(Object.values(files).every((x) => /^[0-9a-f]{32}$/.test(x)));
  for (const name of [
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
    assert.ok(files["/" + name]);
  for (const { id, centre } of JSON.parse(
    readFileSync(new URL("./exams.json", import.meta.url)),
  )) {
    const count = centre ? (id === "c26" ? 1490 : 1402) : 256;
    if (centre) assert.ok(files["/d/" + id + "/centres.json"]);
    for (let i = 0; i < count; i++)
      assert.ok(files["/d/" + id + "/" + i + ".json"]);
  }
  assert.equal(files["/catalog.json"], "d4fd1bdcc47481fc9f8b8c86fda7fd62");
  return files;
}
async function api(path, body) {
  const response = await fetch(prefix + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    headers: { Authorization: "Bearer " + token },
    body,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw Error("Cloudflare HTTP " + response.status);
  const result = await response.json();
  assert.ok(result.success);
  return result.result;
}
if (import.meta.main) {
  assert.match(account ?? "", /^[a-f0-9]{32}$/);
  assert.ok(token);
  const id = process.argv.includes("--previous") ? previous : release;
  const files = validate(await api("/deployments/" + id));
  console.log("Verified files:", Object.keys(files).length);
  if (process.argv.includes("--preview")) {
    const form = new FormData();
    form.set("branch", "recovery-check");
    form.set("manifest", JSON.stringify(files));
    form.set(
      "_headers",
      new Blob([headers], { type: "text/plain" }),
      "_headers",
    );
    form.set("commit_message", "Recovery check " + id);
    assert.equal((await api("")).production_branch, "main");
    const d = await api("/deployments", form);
    assert.equal(d.environment, "preview");
    console.log(d.url);
  }
}
