---
trigger: model_decision
description: Module responsibilities, external API contracts, routes, cross-cutting UI flows, and legacy/unused code boundaries in avilash-portfolio.
---

# Architecture & Module Map

## Routes & Entry Points

- **`/` (`app/page.tsx`)**: Client component (`'use client'`). Initializes MUI theme (`darkMode` defaults to `true`), calls `useTelemetry()`, injects a `BreadcrumbList` JSON-LD `<script>` into `document.head` on mount, renders fixed `VantaBackground`, a `100vh` scrollable `<Box data-scroll-container>`, `Header`, sections `[Home, KnowledgeTreeSection, Experience, Education, Projects, Contact]`, `Footer`, and `DarkModeToggle`.
- **`/rate-delhi` (`app/rate-delhi/page.tsx`)**: Server component rendering a standalone static pricing sheet styled by `app/rate-delhi/rate-delhi.css` (prints cleanly via `@media print`). Wrapped by `app/layout.tsx`, so it inherits root `metadata` template (`%s | Avilash Bharti`) and `app/globals.css`. Loads `Archivo`, `IBM Plex Sans`, and `IBM Plex Mono` via raw `<link>` tags rather than `next/font`.
- **Root Layout (`app/layout.tsx`)**: Server component defining `metadata` (`metadataBase: https://avilashbharti.in`, OpenGraph, Twitter, social `other` tags, Google verification), favicon/manifest links, and static `Person` JSON-LD script.
- **Metadata Routes**: `app/robots.ts` and `app/sitemap.ts` exist alongside static `public/robots.txt` and `public/sitemap.xml`. Verify generated output before modifying SEO routes; both sitemap files list `/#skills` even though the active section ID is `#knowledge-tree`.

## Active Module Responsibilities

| Module | Path | Responsibility |
| --- | --- | --- |
| Glass surface tokens | `app/styles/glass.ts` | Exports `glassSx(theme)` and `glassHoverSx(theme)` for dark/light frosted cards. |
| Header & nav | `app/components/Header.tsx` | Responsive glass AppBar (desktop) / Drawer (mobile). Collapses pill to full-width bar when `[data-scroll-container].scrollTop >= 100`. Conditionally appends external `Blog` link when `NEXT_PUBLIC_BLOG_URL` is set. |
| Hero section | `app/components/Home/index.tsx` | 3-column MUI v7 `Grid` (`ProfileCard`, `StatCard` stack, `BioCards`). `ProfileCard` starts centered and slides left after `SignatureText` invokes `onComplete`. Updates live age and years-of-experience every `100ms`. |
| Hero subcomponents | `app/components/Home/*.tsx` | `ProfileCard.tsx` (avatar via `next/image` `/images/avilash-2.jpg`, social links, resume download, signature, Ko-fi CTA), `SignatureText.tsx` (SVG stroke animation; injects Caveat Google Font + styles client-side), `StatCard.tsx` / `BioCards.tsx` (mouse-draggable glass cards via direct DOM `transform`), `SocialLink.tsx`, `KoFiButton.tsx`. |
| Knowledge Tree section | `app/components/KnowledgeTree/index.tsx` | Toolbar (`Simple View` toggle, search box, branch filter chips), view switch between `KnowledgeTree` (desktop interactive SVG) and `MobileTree` (mobile column or desktop card grid), plus `DetailPanel` drawer. |
| Tree data & layout | `app/components/KnowledgeTree/treeData.ts`, `layout.ts`, `config.ts` | `treeData.ts` defines `roots`, `branches`, `skills`, and `projects` (note `Rx Vector`, `Intermex`, `Portfolio Website` differ from `Projects.tsx`). `layout.ts` computes deterministic `1000x1000` viewBox curves with `wobble()` and `BRANCH_ANGLES`. `config.ts` exports `var DISABLE_TREE_VIEW = false` (default view mode). |
| Tree renderers | `app/components/KnowledgeTree/KnowledgeTree.tsx`, `MobileTree.tsx`, `SkillCard.tsx`, `DetailPanel.tsx` | `KnowledgeTree.tsx` handles native non-passive `wheel` zoom (`0.6` to `3`) and pointer-capture drag pan, hover cross-highlighting, keyboard-accessible nodes, and floating `SkillCard`. `DetailPanel.tsx` shows skill proficiency, projects, optional links/notes, and related skill chips. |
| Timeline sections | `app/components/Experience.tsx`, `Education.tsx`, `Common/VerticalTree.tsx` | Shared `useTreeAnimation`, `TreeTrunk`, and `TreeItem`. Uses `IntersectionObserver`, with a staggered timeout fallback for viewports `768px..1024px` where `IntersectionObserver` proved unreliable. |
| Projects grid | `app/components/Projects.tsx` | Renders hardcoded project cards with per-card `IntersectionObserver` slide-in animation. References `image: "/images/project1.jpg"` on two entries, but renders no images and `public/images/project1.jpg` does not exist. |
| Contact form | `app/components/Contact.tsx` | Controlled form (`name`, `email`, `message`) with MUI `Snackbar`/`Alert` feedback. |
| Background shader | `app/components/VantaBackground.tsx` | Raw Three.js `WebGLRenderer` + `OrthographicCamera` + custom GLSL fragment shader reacting to pointer movement and theme mode. Cleans up RAF, listeners, renderer, material, and geometry on unmount. |
| Scroll & telemetry hooks | `app/hooks/useScrollAnimation.ts`, `useTelemetry.ts` | `useScrollAnimation` wraps `IntersectionObserver` (`threshold: 0.1`, resets `isVisible` to `false` when leaving viewport). `useTelemetry` fires a one-time referral ping on mount. |
| Footer & theme FAB | `app/components/Footer.tsx`, `DarkModeToggle.tsx` | Footer links to `https://coolify.avilashbharti.in/`; `DarkModeToggle` renders fixed bottom-right FAB (`zIndex: 1400`). |

## External API Contracts

All runtime network calls originate in client components against `process.env.NEXT_PUBLIC_API_BASE_URL` (no Next.js API routes or Server Actions exist in this repo):

| Caller | Method & Path | Request JSON | Error / Response Handling |
| --- | --- | --- | --- |
| `app/components/Contact.tsx` | `POST ${NEXT_PUBLIC_API_BASE_URL}/anonymous/addContactMe` | `{ name: string, email: string, message: string }` | Checks `!baseUrl` and shows config error toast. Clears form on `response.ok`; otherwise shows generic error toast. Logs caught network errors to `console.error`. Backend contract/schema `[UNVERIFIED]`. |
| `app/hooks/useTelemetry.ts` | `POST ${NEXT_PUBLIC_API_BASE_URL}/anonymous/source` | `{ source: 1 \| 2 \| 3 \| 4 }` | Maps URL query `?src=`: `li` -> `1`, `in` -> `2`, `re` -> `3`, `gir` -> `4`; anything else maps to `-1` and skips `fetch`. No `!baseUrl` guard. Logs caught errors to `console.error`. Backend contract/schema `[UNVERIFIED]`. |

### Cross-Cutting Data & Asset Notes

- **External links & fonts**: `app/components/Home/SignatureText.tsx` fetches `Caveat` from `fonts.googleapis.com`; `app/rate-delhi/page.tsx` fetches `Archivo`, `IBM Plex Sans`, and `IBM Plex Mono` from `fonts.googleapis.com`.
- **Static assets**: `public/images/avilash-2.jpg` (hero profile), `public/images/avilash-share.jpg` (OG/social meta), `public/docs/resume.pdf` (resume download), favicon set referenced by `app/layout.tsx` and `public/site.webmanifest`. Note `app/layout.tsx` points `apple-touch-icon` to `/favicon48.png` instead of existing `/apple-touch-icon.png`.
- **Scroll listener mismatch**: `Header.tsx` reads `[data-scroll-container].scrollTop`, whereas unused `app/hooks/useScrollEffect.ts` reads `window.scrollY` (which stays `0` inside the `100vh` scroll container).
- **Theme adaptation gap**: `KnowledgeTree/SkillCard.tsx`, `KnowledgeTree/DetailPanel.tsx`, and the `KnowledgeTree.tsx` canvas background use hardcoded dark colors rather than `glassSx(theme)`.

## Unused / Legacy Code

Do not assume these files are active without checking imports:

- `app/components/Skills.tsx`: Imported in `app/page.tsx` but omitted from the rendered section list; its grid is disabled behind `{false && ...}`. Only consumer of `react-icons`.
- `app/hooks/useScrollEffect.ts`: Unreferenced.
- `components/ui/*` (`aspect-ratio`, `avatar`, `badge`, `checkbox`, `hover-card`, `sonner`, `switch`, `toaster`, `use-mobile`): MUI-wrapped primitives, unreferenced by `app/`. `toaster.tsx` imports `hooks/use-toast.ts`.
- `hooks/use-mobile.tsx` and `hooks/use-toast.ts`: Unreferenced by `app/`. `hooks/use-toast.ts` imports missing `@/components/ui/toast`.
- `styles/globals.css`: Unreferenced stylesheet containing Tailwind-style `@layer` blocks (Tailwind is not in `package.json`).
- `components.json`: Alias config referencing nonexistent `@/lib` and `@/lib/utils`.
- `khoshnus` in `package.json`: Zero imports across `app/`, `components/`, and `hooks/`.
- `app/config/` and `docs/`: Empty directories.
