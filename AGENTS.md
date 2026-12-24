# AGENTS.md

Engineering handbook for `avilash-portfolio` (Next.js 14 App Router, TypeScript, MUI v7).
Domain deep-dives live in `.agents/rules/`:
- `architecture.md` (modules, API contracts, UI flows, legacy/unused files)
- `testing-and-ops.md` (typecheck/lint/build status, env, deployment, failure modes)
- `security-and-data.md` (public env handling, external APIs, DOM injection, anti-patterns)

## Verified Stack & Commands

Observed environment: Node `v24.21.0`, Next.js `v14.2.29`, React `^18`, MUI `^7.2.0`, Framer Motion `^12.42.2`, Three.js `^0.158.0`, TypeScript `^5`, lockfile `package-lock.json` (npm lockfileVersion 3).

On Windows PowerShell where `npm.ps1` is blocked by execution policy, invoke `npm.cmd`, `npx.cmd`, or `.\node_modules\.bin\*.cmd`.

| Command | Status | Notes |
| --- | --- | --- |
| `npm run dev` | `[UNVERIFIED]` | Defined in `package.json` as `next dev`; not executed during scan. |
| `npm run build` | `[UNVERIFIED]` | Defined as `next build`; `next.config.mjs` ignores TS and ESLint errors during build. |
| `npm run start` | `[UNVERIFIED]` | Defined as `next start`; serves production build. |
| `npm run lint` | Broken as configured | Defined as `next lint`, but `eslint` is not in `package.json` or `node_modules` and no ESLint config exists. |
| `.\node_modules\.bin\tsc.cmd --noEmit --pretty false` | Fails (2 errors) | Only fails in unused `hooks/use-toast.ts` (`TS2307` missing `@/components/ui/toast`, `TS7006` implicit `any`). Zero errors under `app/`. |
| Tests | None | No test runner, test script, test config, or `*.test.*`/`*.spec.*` files exist. |

## Directory Map

```text
app/
  layout.tsx             # Root HTML shell, SEO metadata, static JSON-LD Person schema
  page.tsx               # Main '/' client entry: MUI ThemeProvider, VantaBackground, scroll container, sections
  globals.css            # Global scroll-behavior and overflow-x rules
  robots.ts              # Dynamic robots route (coexists with public/robots.txt)
  sitemap.ts             # Dynamic sitemap route (coexists with public/sitemap.xml)
  rate-delhi/            # Secondary route '/rate-delhi' (standalone CSS rate card)
  styles/glass.ts        # Shared dark/light liquid-glass sx helpers (glassSx, glassHoverSx)
  hooks/                 # Active client hooks: useScrollAnimation, useTelemetry (useScrollEffect unused)
  components/
    Header.tsx           # Fixed glass navbar (desktop) + Drawer (mobile); reads NEXT_PUBLIC_BLOG_URL
    Footer.tsx           # Static footer linking to self-hosted Coolify URL
    DarkModeToggle.tsx   # Floating theme toggle FAB
    VantaBackground.tsx  # Custom Three.js GLSL shader background (not the vanta npm package)
    Contact.tsx          # Contact form -> POST /anonymous/addContactMe
    Experience.tsx       # Vertical timeline using Common/VerticalTree.tsx
    Education.tsx        # Vertical timeline using Common/VerticalTree.tsx
    Projects.tsx         # Project cards grid (hardcoded data)
    Skills.tsx           # Legacy section: imported in app/page.tsx, never rendered
    Common/VerticalTree.tsx
    Home/                # Hero: index, ProfileCard, SignatureText, StatCard, BioCards, SocialLink, KoFiButton
    KnowledgeTree/       # Active skills section: index, KnowledgeTree, MobileTree, DetailPanel, SkillCard, layout, treeData, config
  config/                # Empty directory
components/ui/           # Unused legacy MUI-wrapped primitives (toaster.tsx imports broken hooks/use-toast.ts)
hooks/                   # Unused legacy hooks (use-mobile.tsx, use-toast.ts)
styles/globals.css       # Unused legacy stylesheet (Tailwind-style @layer directives, no Tailwind installed)
public/                  # Static assets, favicon set, images/, docs/resume.pdf, robots.txt, sitemap.xml, site.webmanifest
docs/                    # Empty directory
next.config.mjs          # Ignores TS/ESLint build errors; unoptimized images; optional ./v0-user-next.config import
tsconfig.json            # strict: true, target: ES6, path alias @/* -> ./*
components.json          # Stale alias config referencing nonexistent @/lib and @/lib/utils
```

## Architectural Invariants

- **Scroll container**: `app/page.tsx` wraps the main portfolio in a `100vh` scrollable `<Box data-scroll-container>` over the fixed `VantaBackground`. `Header.tsx` attaches its scroll listener to `[data-scroll-container]`, not `window`.
- **Theme ownership**: Dark/light mode state lives only in `app/page.tsx` (default `true`, not persisted) and feeds MUI's `ThemeProvider`. Reuse `glassSx`/`glassHoverSx` from `app/styles/glass.ts` for frosted cards that must adapt to both themes.
- **Hydration guards**: `Header.tsx` defers rendering until mounted (`useEffect`); `SignatureText.tsx` injects font/CSS client-side; `VantaBackground.tsx` runs WebGL strictly in `useEffect`.
- **MUI v7 Grid API**: Use `<Grid size={{ xs, md }}>` (as in `app/components/Home/index.tsx`), not legacy `item xs={...}` props.
- **Section anchors**: `Header.tsx` navigates to `#home`, `#knowledge-tree`, `#experience`, `#education`, `#projects`, `#contact`. Keep section `id` attributes aligned when editing nav or sitemap files.
- **KnowledgeTree single source of truth**: `app/components/KnowledgeTree/treeData.ts` drives both the SVG canvas (`KnowledgeTree.tsx`), list/grid layout (`MobileTree.tsx`), and `DetailPanel.tsx`. `BRANCH_ANGLES` in `layout.ts` maps branch indices to layout angles.
- **Reduced motion**: Respect `prefers-reduced-motion` in animations (already honored by `VantaBackground.tsx` and `KnowledgeTree/` via Framer Motion `useReducedMotion`).
- **Styling convention**: Use MUI `sx` prop with monospace typography for headings/code-styled content, and route-scoped CSS only for standalone pages like `app/rate-delhi/rate-delhi.css`.
- **Local agent conventions**: `.CLAUDE.md` exists locally (gitignored) and states: do not add/run unit tests unless explicitly asked, avoid emojis/em-dashes in prose, and make minimal changes reusing existing components.

## Do Not Touch Boundaries

- **`next-env.d.ts`**: Auto-generated by Next.js; header explicitly warns not to edit.
- **`package-lock.json`**: Do not hand-edit; update only via npm when dependency changes are requested.
- **`.env.local` & `.env.production`**: Do not commit secrets or overwrite environment values without explicit instruction. Note `.env.production` is currently tracked in git (details in `.agents/rules/security-and-data.md`).
- **`.claude/` & `.kiro/`**: Local editor/agent state directories (`.claude/` is untracked, `.kiro/` is gitignored).
- **`public/docs/resume.pdf` & `public/images/*`**: Binary assets; do not modify or regenerate unless requested.
- **Legacy dead code (`components/ui/*`, `hooks/*`, `styles/globals.css`, `app/components/Skills.tsx`, `components.json`)**: Do not delete or refactor unless explicitly tasked; note `hooks/use-toast.ts` is the sole source of `tsc --noEmit` errors.
- **`next.config.mjs` build flags**: Do not flip `eslint.ignoreDuringBuilds` or `typescript.ignoreBuildErrors` without first installing ESLint/config and resolving `hooks/use-toast.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
