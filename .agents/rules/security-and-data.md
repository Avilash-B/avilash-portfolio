---
trigger: model_decision
description: Auth flows, secrets and env var handling, external API data boundaries, DOM injection surfaces, and banned anti-patterns in avilash-portfolio.
---

# Security & Data Boundaries

## Auth & Access Control

- **No authentication in this repo**: There are no login flows, sessions, cookies, JWTs, middleware (`middleware.ts`), Server Actions, Next.js API routes (`app/api/`), or protected routes.
- **Anonymous public API calls only**: Both backend calls in `app/components/Contact.tsx` (`/anonymous/addContactMe`) and `app/hooks/useTelemetry.ts` (`/anonymous/source`) target `/anonymous/*` endpoints without auth headers or credentials.
- `app/robots.ts` lists `disallow: ['/private/', '/admin/']`, but no such routes exist in this codebase.

## Secrets & Configuration Handling

- **Client-exposed env vars only**: The only env vars referenced in code are `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_BLOG_URL`. Because of the `NEXT_PUBLIC_` prefix, their values are public and bundled into browser JS. Never store API keys, tokens, DB credentials, or private URLs in `NEXT_PUBLIC_*` vars.
- **Git tracking of `.env*`**:
  - `.env.local` is listed in `.gitignore` and is not tracked in git.
  - `.env.production` IS currently tracked in git (and contains only `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_BLOG_URL`). Treat it as public configuration; never add server secrets to `.env.production`.
  - `.gitignore` also contains duplicate `tsconfig.tsbuildinfo` entries and ignores `.CLAUDE.md`, `FAVICON_GENERATION_GUIDE.md`, and `SEO_CHECKLIST.md`. `.claude/` is currently untracked and not gitignored.
- **Public metadata / PII present in source**:
  - `app/layout.tsx` embeds Google Search Console verification token `zdQFYxKVBv3AoLlMTfXFm3zBeftFUoFsqW9mZsvT3Xs` (public verification tag, duplicated in `metadata.verification.google` and `<meta name="google-site-verification">`).
  - `app/components/Contact.tsx` and `README.md` publish contact email `avilash.bharti@outlook.com`.
  - `app/rate-delhi/page.tsx` embeds phone number `+91-9971433949` in rendered markup.
  - `app/components/Home/index.tsx` and `BioCards.tsx` embed birth date `1995-08-27`.

## Database & Query Patterns

- **No database layer in this repository**: There is no ORM, SQL client, migration directory, or server-side persistence. Portfolio, project, skill, experience, and education content is hardcoded in TSX/TS modules (`Projects.tsx`, `Experience.tsx`, `Education.tsx`, `KnowledgeTree/treeData.ts`).
- **Browser storage**: Only `localStorage` key `source_key` is used (`app/hooks/useTelemetry.ts`). No `sessionStorage` or cookies are used.
- **Server-side abuse controls `[UNVERIFIED]`**: Backend validation, CORS policy, rate limiting, and spam/bot protection for `/anonymous/addContactMe` and `/anonymous/source` are not in this repository.

## DOM Injection & External Link Surfaces

- **JSON-LD (`dangerouslySetInnerHTML`)**: `app/layout.tsx` serializes a hardcoded `structuredData` object via `JSON.stringify`. Never pass unsanitized user or URL input into `dangerouslySetInnerHTML`.
- **Dynamic `<style>` injection**: `app/components/Home/SignatureText.tsx` assigns a static template literal to `style.innerHTML` and loads Google Fonts via `@import`. Keep it static; do not interpolate dynamic values.
- **Dynamic `<script>` injection**: `app/page.tsx` appends a hardcoded JSON-LD `BreadcrumbList` `<script>` element to `document.head`.
- **External links (`target="_blank"`)**: Most external links set `rel="noopener noreferrer"`. Exception: `app/components/KnowledgeTree/DetailPanel.tsx` uses `rel="noopener"` (without `noreferrer`) for optional `skill.github` and `skill.liveDemo` links.
- **Contact form validation**: `Contact.tsx` relies only on HTML5 `required` and `type="email"` without client-side length limits, submission lock, or honeypot.

## Banned Anti-Patterns

- Do NOT place secrets or private credentials in `NEXT_PUBLIC_*` env vars or in tracked `.env.production`.
- Do NOT construct HTML/CSS strings from query params, form fields, or API responses for `dangerouslySetInnerHTML` or `innerHTML`.
- Do NOT assume client-side `required` / `type="email"` validation replaces backend validation or rate limiting on `/anonymous/addContactMe`.
- Do NOT call `fetch(\`${baseUrl}/...\`)` without checking `baseUrl` is defined and handling non-`ok` responses (fix in `useTelemetry.ts` if touched).
- Do NOT trust `next build` alone as a safety gate while `typescript.ignoreBuildErrors: true` and `eslint.ignoreDuringBuilds: true` remain enabled in `next.config.mjs`.
- Do NOT add `target="_blank"` links without `rel="noopener noreferrer"`.
- Do NOT commit `.env.local` or local `.claude/` settings files.
- Do NOT use `react-icons` at `"latest"` for new icons when `@mui/icons-material` already covers the UI.
