# MauriResults
- Next routes: app/page.jsx, app/layout.jsx, app/results, app/admin and app/api. Shared UI: components and hooks. Check CSS imports before editing overlapping styles in app.
- Search: lib/candidateNumber.js, resultNumberLookup.ts, resultShardCache.ts and edgeSearch.mjs under lib. Storage: lib/neon. Publishing: lib/publishPages.ts, scripts/cdn.mjs and cloudflare-pages. Inspect schemas or small synthetic fixtures before large data files.
- Start with node --test tests/static-results.test.mjs or tests/security-and-search.test.mjs as relevant. npm test covers the .test.mjs suite. Verify name, score and rank with synthetic records for search changes.
- npm run build includes prebuild tests, Neon smoke and logo seed plus postbuild CDN logic. Check environment and side effects first. Reuse the matching CI build where appropriate. Live audits and publishing require separate scope.

## Small outputs
Use git diff --stat <base>...HEAD for committed scope plus git status --short for local changes. Inspect relevant hunks and new files. For large searches use git grep -l first.
For noninteractive checks, prefix the command with bash .github/brief.sh (Git Bash on Windows). It returns the command status and limits output. Set BRIEF_KEEP=1 to retain a private temporary log for diagnosis, then remove it. Avoid retaining secrets. Use normal output for interactive commands.

## Search
From root: `bash .github/find.sh search lib/edgeSearch.mjs`. Five matching lines per page, up to 135 characters each. Prefix with PAGE=2 for the next page. Literal case-insensitive search covers tracked source files by default. Pass explicit paths for config, docs or other files. Check untracked files separately. Exit 1 means no matches. For complete context use git grep -n -F or read the relevant range. Inspect all affected callers for cross-cutting changes.
