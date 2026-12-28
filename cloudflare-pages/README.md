# MauriResults delivery

The only visitor URL is https://mauri-results.vercel.app/. Cloudflare Pages is a Direct Upload asset store. Never upload the public folder alone. Never put secrets, names, dates of birth, individual response bodies or raw exports in the repository, logs or Pages. Only the retired presentation paths use the 410 handler. The default 404 file disables SPA fallback.

The original presentation and the recovery manifest used on Dec 28 are preserved in the backup branch backup/before-static-20261228. Never roll back to a deployment serving that presentation. Use an assets-only Pages deployment with the same publication permissions. Keep the previous Vercel production ready for rollback. To stop CDN references for the next build, set MAURI_LOCAL_ASSETS=1 and rebuild. Unmatched chunk hashes are always served locally.

Run node cloudflare-pages/verify.mjs to compare the official site and current publication revisions. Failures in the scheduled workflow use normal GitHub Actions notifications. On an error check the official site, current Pages deployment, publication status and source revision before a rollback. Only promote a snapshot after the affected exam's current publication status is rechecked. HTML and private replies must never be written to a shared cache.
