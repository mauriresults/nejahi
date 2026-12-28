# MauriResults
GitHub reads: use inclusive lines at one commit. Check blob prefix and symbol. If stale, find by name. Expand for dependencies. Never overwrite a file with a slice.
- components/home/HomeApplication.jsx @929f9f4e25: handleSubmit 1597-1655, HomeView 1861-1878, ResultCard 2511-2652, ToppersSection 2770-2802
- lib/edgeSearch.mjs @4ef9d80adc: search 113-152
- lib/resultNumberLookup.ts @7284db3071: requestDirectLookup 183-205

## Navigation and checks
- Next routes: app/page.jsx, app/layout.jsx, app/results, app/admin and app/api. Shared UI: components and hooks. Check CSS imports before editing overlapping styles in app.
- Search: lib/candidateNumber.js, resultNumberLookup.ts, resultShardCache.ts and edgeSearch.mjs under lib. Storage: lib/neon. Publishing: lib/publishPages.ts, scripts/cdn.mjs and cloudflare-pages. Inspect schemas or small synthetic fixtures before large data files.
- Start with node --test tests/static-results.test.mjs or tests/security-and-search.test.mjs as relevant. npm test covers the .test.mjs suite. Verify name, score and rank with synthetic records for search changes.
- npm run build includes prebuild tests, Neon smoke and logo seed plus postbuild CDN logic. Check environment and side effects first. Reuse the matching CI build where appropriate. Live audits and publishing require separate scope.

## Focused reads
- Use individual ranges for discovery only. For edits use current full source or a context-checked patch. Preserve unrelated changes and check the resulting diff. Refresh stale entries when practical.
- From root: `bash .github/find.sh handleSubmit components/home/HomeApplication.jsx`. Literal tracked-source search, five clipped hits per page. Prefix PAGE=2 for more. Pass paths for docs/config and inspect untracked files separately. Exit 1 means no matches.
- For noninteractive checks, bash .github/brief.sh preserves exit status. BRIEF_KEEP=1 keeps a temporary log for follow-up. Avoid secrets, delete after use. Use Git Bash on Windows.
