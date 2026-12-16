# AGENTS.md

## Purpose

This repository is designed for heavy agent maintenance.
Human owner responsibilities:

- Set direction and priorities.
- Write and edit blog post content.

Agent responsibilities:

- Implement requested code/system changes.
- Preserve site reliability and quality.
- Never bypass quality gates.

## Project Context

- Stack: Astro + TypeScript + plain CSS with design tokens (`src/styles/tokens.css`).
- Content location: `src/content/posts/<slug>/index.md` with an optional colocated cover image.
- Deployment: moving from Vercel to Cloudflare Workers with static assets (no GitHub Actions
  workflow is used). Until the DNS switch both hosts are configured: `vercel.json` for Vercel;
  `wrangler.jsonc`, `public/_headers`, the build-generated `dist/_redirects` and `worker/index.ts`
  for Cloudflare. Keep them in step; `tests/unit/hosting.test.ts` checks that they match.
- Build command on both hosts: `npm run verify`. Cloudflare deploy command: `npx wrangler deploy`.

## Non-Negotiable Quality Rules

Agents must follow these rules on every change:

1. Do not disable, weaken, or skip checks to make a build pass unless explicitly asked by the owner.
2. Do not claim completion if `npm run verify` fails.
3. Do not merge/deploy broken builds.
4. Prefer minimal, targeted changes over broad refactors.
5. If a check fails, fix root cause before continuing.

## Architecture Design Rules (Ousterhout)

Agents must optimize for long-term maintainability, not short-term speed.

1. Prefer deep modules with small, stable interfaces.
2. Keep policy/derivation logic in `src/lib/**`; keep pages/layouts/components thin.
3. Eliminate change amplification: shared constants or policy must have one owner.
4. Enforce information hiding: callers should not need to know implementation details.
5. If a requested change increases complexity, include a simpler alternative in handoff notes.

## Canonical Module Ownership

Use these files as single sources of truth:

- `src/lib/site.ts`: site identity + default metadata constants.
- `src/lib/seo.ts`: canonical URL, OG metadata, and JSON-LD derivation.
- `src/lib/posts.ts`: post retrieval, draft filtering, sorting, static-path data.
- `src/lib/product.ts`: Park Day Playbook facts, offer, edition date and FAQs.
- `src/lib/agents.ts`: llms.txt, llms-full.txt, Markdown post copies and robots.txt.
- `src/lib/pages.ts`: the registry of indexable pages that the sitemap is built from.
- `src/lib/redirects.ts`: moved URLs and the Cloudflare `_redirects` file built from them.
- `worker/index.ts`: Markdown answers on post pages for requests that prefer `text/markdown`.
- `src/styles/tokens.css`: colors, type scale, spacing and radius (light and dark).
- `src/content.config.ts`: content schema/frontmatter validation.
- `tests/helpers/content.ts`: test-side content filesystem parsing helpers.

If logic in one of these domains appears in multiple files, refactor to the owner module
instead of duplicating behavior.

## Required Local Commands

Run from repository root:

```bash
npm install
npm run verify
```

`npm run verify` is the canonical quality gate and must pass before handoff.

## Fast Feedback by Change Type

Use focused checks while iterating, then always run full `npm run verify`.

- SEO/metadata changes (`src/lib/seo.ts`, `src/lib/site.ts`, layout/head/feed/post route):
  `npm run test:seo && npm run test:artifacts`
- Routing/content rendering changes (`src/lib/posts.ts`, `src/pages/**`):
  `npm run test:unit && npm run test:smoke && npm run test:links`
- Redirects, headers, hosting or agent files (`vercel.json`, `wrangler.jsonc`, `public/_headers`,
  `src/lib/redirects.ts`, `worker/`, `src/lib/agents.ts`, `src/lib/product.ts`):
  `npm run build && npm run test:routing && npm run test:agents`
- Content schema/frontmatter changes (`src/content.config.ts`, post frontmatter):
  `npm run check && npm run test:unit`
- Tooling/lint/config changes:
  `npm run lint && npm run check`

## What `verify` Enforces

- `npm run lint`
- `npm run format:check`
- `npm run check`
- `npm run test:all`

### Lint Layer

- `lint:code`: ESLint for Astro/TypeScript code.
- `lint:md`: markdownlint for:
  - `README.md`
  - `AGENTS.md`
  - `src/content/posts/**/*.md`
  - `.github/**/*.md`

### Type/Schema Layer

- `astro check` validates TypeScript and content collection typing/schema.

### Test Layer

- `test:unit`: post frontmatter/body invariants and content expectations.
- `build`: static generation must succeed.
- `test:artifacts`: required `dist` files/routes/feed/sitemap must exist and include all posts.
- `test:smoke`: rendered output smoke checks for home/posts/feed/sitemap/404.
- `test:links`: internal link integrity checks against built HTML.
- `test:seo`: metadata regressions for canonical tags, OG tags, JSON-LD, robots, and manifest.
- `test:routing`: redirects and headers on both hosts (`vercel.json`, and Cloudflare's rules run
  in its local runtime), including every pre-redesign URL and Markdown negotiation.
- `test:agents`: llms.txt, Markdown post copies, and identical product facts on every surface.

## Content Editing Rules

When editing posts, agents must preserve schema validity:

- Required frontmatter fields:
  - `title`
  - `excerpt`
  - `date`
  - `author.name`
- Optional but supported frontmatter:
  - `coverImage` (colocated image path) and `coverImageAlt` (required together; alt must be nonempty and specific)
  - `updatedDate`
  - `draft`
  - `keywords`
  - `ogImage.url` (+ optional `width` and `height`)
- Keep slug folder structure consistent.
- Do not require a cover image in each post folder. If a cover is present, colocate the file with the post and set both `coverImage` and meaningful `coverImageAlt`.
- Start post section headings at `##` (do not jump from title directly to `###`).

If content changes were not requested, do not rewrite article voice or messaging.

## Site Copy Rules

The site is a personal blog with one product. Its own copy must not claim more than that:

- No pages, sections or labels for things that do not exist yet (newsletters, hubs, guides).
- No summaries, takeaways, sales cards or related-post lists added around the owner's posts.
- No marketing adjectives or claims about expertise, sources or methods the posts do not show.
- `npm run test:smoke` fails on a list of inflated phrases; do not weaken that list. The home
  intro is the owner's own words and is exempt; change it only when the owner asks.

## Publishing Behavior

- Posts with `draft: true` must never appear in generated routes, feed, or sitemap.
- Agents must treat draft leakage as a blocking defect.
- Home/share fallback OG image is `/og/default-og.png`; do not point OG defaults to favicon assets.

## Change Decomposition Rules

History in this repo shows risk from mixed-scope changes. Keep changesets separable:

1. One intent per changeset (feature, refactor, content, or dependency bump).
2. Do not combine dependency upgrades with behavior changes unless explicitly requested.
3. Keep mechanical moves/renames separate from behavior changes when practical.
4. If performing a larger migration/refactor, maintain behavior parity and verify each step.

## Commit Guardrails

- Pre-commit hook is enabled via Husky.
- Staged files run through `lint-staged` (ESLint/Prettier/markdownlint where relevant).
- Agents should still run full `npm run verify` before final handoff.
- If creating commits, use specific messages (avoid vague labels like "minor improve" or "cleanup").

## Dependency and Tooling Policy

Before adding new dependencies:

1. Prefer built-in Astro features or existing tooling.
2. Prefer first-party/official integrations.
3. Avoid large toolchain additions unless needed for reliability.
4. Document why a new dependency is necessary.

## Hosting Expectations

- Vercel and Cloudflare Workers Builds must stay aligned with local checks by using
  `npm run verify`.
- If a host's build fails, agents should:
  1. Reproduce locally with `npm run verify`.
  2. Fix the issue in source (not by bypassing gates).
  3. Re-run `npm run verify` before handoff.

## Agent Handoff Checklist

Before declaring work complete, agents must confirm:

1. Requested change is implemented.
2. `npm run verify` passed.
3. Any tradeoffs/limitations are documented.
4. Files changed are clearly listed for the owner.
5. Architectural impact is stated (complexity reduced/unchanged/increased and why).
6. Shared-policy ownership remains centralized (no duplicated site/SEO/posts policy).
