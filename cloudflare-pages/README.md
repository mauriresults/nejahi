# MauriResults on Cloudflare Pages

The public search address is https://mauri-results.pages.dev/. The original Vercel app still hosts administration and extra services. No redirects are required for search. The two sites are independent. Share the Pages link during results releases.

## Release of 28 December 2026

- The current Pages release `ef1cd30c-d5e2-4e4d-88f1-4ce54f0f2eb1` uses client commit `49b9fea399491162f4543eef755fbd409dde9708`. The previous production release is `0f227371-9f2c-464c-849a-b2105b96267b`.
- The Pages project uses Direct Upload. Its production branch label is main. A Git push does not update the live data. Neon remains the source of truth. The current snapshot covers 11 exams, 536247 rows and 132 book links. Do not deploy the public directory on its own.
- Only the client, response headers and aggregate expectations are stored here. Never commit raw exports, student lists, credentials or generated results. Files at the public site are downloadable, even with noindex. Anyone with an exam number and centre may be able to see the published result. Do not add names, contact details, birth information or private records.
- A search loads one of 256 JSON files per ordinary exam using the numeric ID modulo 256. Concours uses one file per centre and requires explicit location selection. Centre indexes and data files must move together. Each result row contains the number, formatted score, decision code, rank, series and optional centre label. A zero rank suppresses display. Never infer an unreadable decision from a grade.

## Verification

Use Node 24.2 or later in this folder. Run `node local-test.mjs` and `node verify.mjs`. The live check compares the public catalog with the approved counts in exams.json, then reads a sample per exam and checks headers. It exits nonzero on failure. Use `node verify.mjs https://mauri-results.pages.dev --bench` for a local parsing benchmark. No live load test is performed.

## Incidents and recovery

1. Check the public address and the specific deployment URL separately. If the production release is bad, open Cloudflare Pages, mauri-results, Deployments. Choose the last trusted production deployment and use Rollback. Confirm the dataset is still authorized for publication before restoring older records.
2. For a recovery drill, supply a Pages API token and account identifier via the environment variables named in recover.mjs. Run `node recover.mjs` to validate the release, or `node recover.mjs --preview` to create a preview using the existing assets. Include `--previous` only when the previous snapshot is appropriate. Run `node verify.mjs https://PREVIEW.mauri-results.pages.dev` with the returned URL. The drill cannot switch production. Recovery relies on Cloudflare retaining the original deployment and assets.
3. While Pages is down the original service is available at https://mauri-results.vercel.app/ if its backend is healthy. Avoid routing an entire peak to the original service.
4. For new results, verify the publication decision in Neon, prepare a fresh minimized snapshot, compare counts, decisions and duplicate handling, update the expected metadata and recovery references and test on a preview before releasing. Changes to Neon do not automatically republish this snapshot.
