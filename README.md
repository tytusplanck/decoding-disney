# Decoding Disney

Practical Walt Disney World planning, and the home of the Park Day Playbook. A static Astro site,
moving from Vercel to Cloudflare Workers (both are configured until the DNS switch).

## Getting Started

```bash
npm install
npm run dev
```

## Useful Scripts

- `npm run dev` – Start the Astro dev server on [http://localhost:4321](http://localhost:4321)
- `npm run lint` – Run code lint + markdown content lint
- `npm run lint:code` – Run ESLint across Astro/TypeScript files
- `npm run lint:md` – Run markdownlint on `README.md`, `AGENTS.md`, posts, and `.github` docs
- `npm run lint:fix` – Auto-fix lint issues where possible
- `npm run format` – Format the repo with Prettier
- `npm run format:check` – Validate formatting without changing files
- `npm run test:unit` – Validate post frontmatter/body invariants
- `npm run test:artifacts` – Validate generated files in `dist/`
- `npm run test:smoke` – Smoke-check rendered routes in `dist/`
- `npm run test:links` – Validate internal links in built HTML
- `npm run test:seo` – Verify canonical/OG/JSON-LD/robots/manifest metadata in `dist/`
- `npm run test:all` – Run unit tests, build, then all post-build test suites
- `npm run check` – Type-check and validate content collections
- `npm run test:routing` – Check redirects and headers against the build on both hosts: `vercel.json`, and Cloudflare's rules run in its local runtime, including every pre-redesign URL
- `npm run test:agents` – Check llms.txt, the Markdown post copies and that product facts match everywhere
- `npm run build` – Generate the production build in `dist/`
- `npm run serve` – Serve `dist/` with `vercel.json` redirects and headers applied, on [http://localhost:4321](http://localhost:4321)
- `npm run preview:cloudflare` – Serve `dist/` in Cloudflare's local runtime (wrangler), exactly as production will
- `npm run preview` – Astro's own preview of the production build (no redirects)
- `npm run verify` – Full quality gate: lint + format check + Astro check + tests

## Quality Gate

Run `npm run verify` before handoff or deployment. Vercel (`buildCommand` in `vercel.json`) and Cloudflare Workers Builds (build command set in the Cloudflare dashboard) run the same command, so deploys fail on lint, formatting, Astro check, unit regressions, route smoke failures, link breakage, SEO regressions, or broken build artifacts.

## Pre-commit Guardrail

This repo uses Husky + lint-staged. After `npm install`, staged files are auto-linted/formatted on commit via `.husky/pre-commit`.

## Content

Markdown posts live under `src/content/posts/<slug>/index.md`. Cover images are optional; when present they are colocated with the post for optimized images.

## Where settings live

Each setting has one home; every page, feed and agent file reads it from there.

| To change                                         | Edit                                              |
| ------------------------------------------------- | ------------------------------------------------- |
| Playbook price, edition, review date, facts, FAQs | `src/lib/product.ts`                              |
| Etsy shop URL (`PRODUCT_SELLER.shopUrl`)          | `src/lib/product.ts`                              |
| Author profile links (`AUTHOR_SAME_AS`)           | `src/lib/site.ts`                                 |
| Colors, type scale, spacing, radius, dark mode    | `src/styles/tokens.css`                           |
| Moved URLs (301 redirects)                        | `src/lib/redirects.ts`, mirrored in `vercel.json` |
| Response headers                                  | `public/_headers`, mirrored in `vercel.json`      |
| Cloudflare Worker settings                        | `wrangler.jsonc`                                  |
| robots.txt, llms.txt and the Markdown post copies | `src/lib/agents.ts`                               |

## Site architecture

- Pages in `src/pages/**` stay thin; policy and derivation live in `src/lib/**`.
- Routes: `/`, `/park-day-playbook/`, `/posts/<slug>/`, `/about/`.
- `/lightning-lane-priority-planner/` redirects permanently (301) to `/park-day-playbook/`, and
  `/posts/` to `/`; paths without a trailing slash redirect to the slash form.
- Agent files: `/llms.txt`, `/llms-full.txt`, `/posts/<slug>.md` and `/park-day-playbook.json`.
  Each post links its Markdown copy with `rel="alternate"`.
- Structured data: `WebSite` (home), `AboutPage` and `Person` (About), `BlogPosting` (posts),
  `Product` with `Offer` (Playbook).

## How To Update Content

### 1) Create or edit a post

- Location: `src/content/posts/<slug>/index.md`
- Cover image (optional): colocated with the post, referenced as `coverImage: ./cover.jpg`
- If a cover is present, also set nonempty, specific `coverImageAlt`
- Keep one folder per post slug.

### 2) Use required frontmatter

```md
---
title: 'Post title'
excerpt: 'Short summary used in SEO and feeds'
date: '2026-02-07'
author:
  name: 'Tytus'
---
```

Optional frontmatter:

- `coverImage` / `coverImageAlt`: optional together; alt is required and must be specific whenever a cover exists
- `updatedDate`: e.g. `'2026-02-10'` (used for article modified metadata)
- `draft`: `true` or `false` (draft posts are excluded from home/feed/sitemap/routes)
- `keywords`: list of SEO keywords
- `ogImage`: custom social image object
  - `url`: absolute or site-relative image URL
  - `width`: optional number
  - `height`: optional number

### 3) Draft workflow (recommended)

1. Set `draft: true` while writing.
2. Run `npm run verify` and confirm all checks pass.
3. Flip to `draft: false` when ready to publish.
4. Run `npm run verify` again before deploy.

### 4) Content style/structure

- Start section headings at `##` inside posts (do not jump directly to `###`).
- Keep links valid; internal link checks run in `test:links`.
- Keep excerpt and title clean, since they are used in metadata and feed output.
