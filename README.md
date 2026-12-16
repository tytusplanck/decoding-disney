# Decoding Disney

Practical Walt Disney World planning, and the home of the Park Day Playbook. A static Astro site
deployed on Vercel.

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
- `npm run test:routing` – Check `vercel.json` redirects and headers against the build, including every pre-redesign URL
- `npm run test:agents` – Check llms.txt, Markdown twins and that product facts match on every surface
- `npm run build` – Generate the production build in `dist/`
- `npm run serve` – Serve `dist/` with `vercel.json` redirects and headers applied, on [http://localhost:4321](http://localhost:4321)
- `npm run preview` – Astro's own preview of the production build (no Vercel redirects)
- `npm run verify` – Full quality gate: lint + format check + Astro check + tests

## Quality Gate

Run `npm run verify` before handoff or deployment. Vercel also runs the same command during builds via `vercel.json` (`buildCommand: "npm run verify"`), so deploys fail on lint, formatting, Astro check, unit regressions, route smoke failures, link breakage, SEO regressions, or broken build artifacts.

## Pre-commit Guardrail

This repo uses Husky + lint-staged. After `npm install`, staged files are auto-linted/formatted on commit via `.husky/pre-commit`.

## Content

Markdown posts live under `src/content/posts/<slug>/index.md`. Cover images are optional; when present they are colocated with the post for optimized images.

Topic hubs live under `src/content/topics/<topic>.md`. A hub's body is its introduction, and its
`todo` list shows as a note in `npm run dev` only. A hub with `draft: true` is left out of the
production build, the sitemap and llms.txt.

## Where settings live

Each setting has one home; every page, feed and agent file reads it from there.

| To change                                         | Edit                                             |
| ------------------------------------------------- | ------------------------------------------------ |
| Playbook price, edition, review date, facts, FAQs | `src/lib/product.ts`                             |
| Etsy shop URL (`PRODUCT_SELLER.shopUrl`)          | `src/lib/product.ts`                             |
| Newsletter signup URL (`NEWSLETTER_URL`)          | `src/lib/site.ts`                                |
| Author profile links (`AUTHOR_SAME_AS`)           | `src/lib/site.ts`                                |
| Colors, type scale, spacing, radius, dark mode    | `src/styles/tokens.css`                          |
| Redirects and response headers                    | `vercel.json` (tested by `npm run test:routing`) |
| Which crawlers robots.txt names                   | `src/lib/agents.ts`                              |

Setting `NEWSLETTER_URL` opens the newsletter page to search engines and adds the signup link on
the home page and newsletter page.

## Site architecture

- Pages in `src/pages/**` stay thin; policy and derivation live in `src/lib/**`.
- Routes: `/`, `/park-day-playbook/`, `/articles/`, `/topics/<topic>/`, `/posts/<slug>/`,
  `/start-here/`, `/about/`, `/newsletter/`, `/disclosures/`.
- `/lightning-lane-priority-planner/` and `/posts/` redirect permanently (301) to
  `/park-day-playbook/` and `/articles/`; paths without a trailing slash redirect to the slash form.
- Agent files: `/llms.txt`, `/llms-full.txt`, `/posts/<slug>.md`, `/park-day-playbook.md` and
  `/park-day-playbook.json`. Each article links its Markdown twin with `rel="alternate"`.
- Structured data: `WebSite` and `Person` (home), `BlogPosting` and `BreadcrumbList` (articles),
  `CollectionPage` (hubs and the articles index), `Product` with `Offer` and `FAQPage` (Playbook).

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
topic: 'babies-and-toddlers'
---
```

Also required:

- `topic`: the hub this post belongs to, such as `babies-and-toddlers` (a file name in
  `src/content/topics/`)

Optional frontmatter:

- `takeaways`: one to five short sentences shown as "Key takeaways" at the top of the article and
  in its Markdown twin
- `playbook`: where the Park Day Playbook card appears: `end` (default), `inline` (after the
  takeaways, for Lightning Lane and park articles), or `none`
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
