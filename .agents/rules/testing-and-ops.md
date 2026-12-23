---
trigger: glob
globs: "**/*.test.*,**/*.spec.*,**/__tests__/**,next.config.mjs,tsconfig.json,package.json,components.json,.env*,.github/**,Dockerfile*,docker-compose*.yml,app/robots.ts,app/sitemap.ts,public/robots.txt,public/sitemap.xml,.vscode/**"
description: Typecheck, lint, build, environment, deployment assumptions, and failure-mode checks for avilash-portfolio.
---

# Testing & Operations

## Test Runner & Fixtures

- **No automated test suite exists**: No Jest/Vitest/Playwright/Cypress dependencies, configs, test scripts, fixtures, or `*.test.*`/`*.spec.*` files exist in the repository.
- **No CI/CD definitions in repo**: No `.github/`, `Dockerfile`, or `docker-compose*.yml` files exist. Build and deployment pipeline details live outside this repository `[UNVERIFIED]`.
- Do not introduce a test runner or write unit test files unless explicitly asked.

## Build, Lint & Typecheck Behavior

- **Windows shell caveat**: `npm.ps1` fails under current PowerShell execution policy (`PSSecurityException`). Use `npm.cmd`, `npx.cmd`, or `.\node_modules\.bin\*.cmd`.
- **Linting (`next lint`)**: Fails to run out of the box because `eslint` is not installed (`package.json` and `node_modules/eslint` lack it) and no `.eslintrc*` config file exists.
- **TypeScript (`.\node_modules\.bin\tsc.cmd --noEmit --pretty false`)**:
  - `tsconfig.json` enables `strict: true`, `noEmit: true`, `target: "ES6"`, `moduleResolution: "bundler"`, `paths: { "@/*": ["./*"] }`.
  - Currently fails with exactly 2 errors in unused legacy file `hooks/use-toast.ts` (`TS2307` missing `@/components/ui/toast`, `TS7006` implicit `any` on `open`). All files under `app/` pass typechecking.
- **Next.js config (`next.config.mjs`)**:
  - Sets `eslint.ignoreDuringBuilds: true` and `typescript.ignoreBuildErrors: true`, so `next build` will NOT catch lint or TypeScript regressions.
  - Sets `images.unoptimized: true` (no Next.js server-side image optimizer required).
  - Enables `experimental`: `webpackBuildWorker`, `parallelServerBuildTraces`, `parallelServerCompiles`.
  - Attempts optional dynamic import of `./v0-user-next.config` and silently swallows the error (file does not exist).
- **Local dev debugging**: `.vscode/launch.json` launches Edge against `http://localhost:3000`.
- **Dependency drift risk**: `package.json` pins `"react-icons": "latest"` (floating range) and omits explicit `@emotion/*` deps `[UNVERIFIED: relied upon transitively via MUI]`.

## Environment & Deployment Assumptions

- **Deployment target**: `README.md` states self-hosted Linux server with Coolify (matching `app/components/Footer.tsx` link `https://coolify.avilashbharti.in/` and `treeData.ts` Coolify/Cloudflare/Docker entries). Actual Coolify build command, Node version, reverse proxy, and runtime env injection are `[UNVERIFIED]`.
- **Required env var keys** (observed in both `.env.local` and `.env.production`; both files have non-empty values for both keys):
  - `NEXT_PUBLIC_API_BASE_URL`: Used by `Contact.tsx` and `useTelemetry.ts`. Note `README.md` documents this key but omits `NEXT_PUBLIC_BLOG_URL` and mentions a nonexistent `.env` template file.
  - `NEXT_PUBLIC_BLOG_URL`: Optional in UI (`Header.tsx` hides the `Blog` nav link when falsy).
- **Build-time inlining**: Both variables use the `NEXT_PUBLIC_` prefix, so Next.js bakes them into client bundles at build time. Changing them requires a rebuild, not just a container restart.
- **SEO file duplication**: Both static (`public/robots.txt`, `public/sitemap.xml`) and App Router (`app/robots.ts`, `app/sitemap.ts`) definitions exist with diverging rules (`app/robots.ts` adds `disallow: ['/private/', '/admin/']` and `host`; `public/sitemap.xml` uses hardcoded `2025-01-23` dates). Which one wins at runtime should be verified against a built `.next` output `[UNVERIFIED]`.

## Failure-Mode Checks

When modifying relevant files, verify these known edge cases manually:

1. **Missing `NEXT_PUBLIC_API_BASE_URL`**: `Contact.tsx` shows a configuration error toast; `useTelemetry.ts` does NOT guard `!baseUrl` and attempts `fetch("undefined/anonymous/source")` when `?src=` matches.
2. **Telemetry latch bug**: `app/hooks/useTelemetry.ts` calls `localStorage.setItem('source_key', 'true')` before checking whether `?src=` is valid or whether `fetch` succeeded, permanently suppressing later `?src=` pings in that browser.
3. **Contact form double-submit**: `Contact.tsx` has no in-flight loading/disabled state on the submit button.
4. **Hero center-slide measurement**: `Home/index.tsx` measures `offsetWidth`/`offsetLeft` in `useLayoutEffect` once on mount; verify across mobile (`xs`) and desktop (`md+`) breakpoints.
5. **KnowledgeTree wheel/drag vs page scroll**: `KnowledgeTree.tsx` binds native `{ passive: false }` `wheel` and container `pointerdown` capture listeners. Changing them to React synthetic handlers can break zoom prevention or drag capture.
6. **Tablet timeline animation**: `app/components/Common/VerticalTree.tsx` bypasses `IntersectionObserver` for widths `768..1024` via staggered timeouts; verify visibility when resizing across that boundary.
7. **MUI hydration mismatch**: `Header.tsx` returns `null` until mounted; avoid reading `window`/`useMediaQuery` during initial SSR render without a guard.
8. **Light mode contrast**: Check `KnowledgeTree/SkillCard.tsx`, `DetailPanel.tsx`, and `KnowledgeTree.tsx` when toggling dark/light mode because they hardcode dark surfaces.
9. **Rate card print/layout**: Verify `/rate-delhi` both on mobile (`<=640px`) and print preview (`@media print` in `app/rate-delhi/rate-delhi.css`); note `app/rate-delhi/page.tsx` contains minor copy typos (`Maintainance`, `Maintainancee`, `calucated`) and unused CSS rules for steps 4-5.
10. **Drag listener cleanup**: `Home/BioCards.tsx` and `Home/StatCard.tsx` attach `document` `mousemove`/`mouseup` listeners on `mousedown` without unmount cleanup if unmounted mid-drag.
