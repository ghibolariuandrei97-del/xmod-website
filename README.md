# xmod-website

The official website of **[xmod](https://github.com/ghibolariuandrei97-del/xmod)** — a Lua 5.4 scripting platform for
Counter-Strike 1.6 / GoldSrc servers.

**Live:** https://ghibolariuandrei97-del.github.io/xmod-website/

## Stack

- React 18 + TypeScript + Vite 5, hand-written CSS (no UI framework), self-hosted Inter and JetBrains Mono.
- Every page is **pre-rendered to static HTML** at build time (`scripts/prerender.mjs`), then hydrated: fast first paint,
  real HTML for search engines, readable without JavaScript. `404.html`, `sitemap.xml` and `robots.txt` are generated too.
- No backend, no accounts, no tracking, no API keys. The Downloads page reads public data from GitHub in the browser
  (`xcmd.json`, the latest commits and releases) and falls back to the build-time snapshot.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173/xmod-website/
npm run build      # dist/ — the exact files GitHub Pages serves
npm run preview
```

## Content

| What | Where |
|---|---|
| Versions, links, packages snapshot | `src/data/site.ts` |
| Code snippets (all taken from the wiki) | `src/data/snippets.ts` |
| Documentation portal groups | `src/data/docs.ts` |
| Docs search index | `src/data/docs-index.json` — regenerate from the wiki: |

```sh
git clone https://github.com/ghibolariuandrei97-del/xmod.wiki.git ../xmod.wiki
WIKI_DIR=../xmod.wiki npm run docs-index
```

When xmod gets a new version: update `VERSION` and `PACKAGES_SNAPSHOT` in `src/data/site.ts`, the changelog in
`src/pages/Downloads.tsx`, and regenerate the docs index.

## Deploy

Every push to `main` builds and deploys with GitHub Actions (`.github/workflows/deploy.yml`).
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The base path is `/xmod-website/` (`vite.config.ts`). For a custom domain build with `SITE_BASE=/`.

Counter-Strike and GoldSrc are trademarks of Valve Corporation. xmod is an independent project.
