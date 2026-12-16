# Code health and SEO audit

> Historical note from before the December 2026 redesign. The current module owners, routes and
> structured data are listed in `README.md` under "Site architecture"; the sections below that
> describe architecture have been updated to match.

This note records a focused corrective pass on article imagery, article rendering,
verification, typography, and documentation. It does not change the approved
homepage or Lightning Lane Playbook layout.

## What this pass changed

- Removed the four synthetic article covers from `90s-movies`, `baby-swap`,
  `best-stroller`, and `nine-months`. One of those files was WebP data stored as
  `.jpg`; all four were 1024×1024 and should not appear on the public site.
- Made `coverImage` and `coverImageAlt` optional in the content schema. A future
  cover still requires nonempty, specific alt text.
- Article pages now render the cover `<figure>` and Astro `<Image>` only when a
  cover exists. Posts without covers have no empty image region.
- Social metadata and Article JSON-LD use `/og/default-og.png` (1200×630) when a
  post has no cover. If a future cover is present, width and height come from the
  image file rather than from invented dimensions.
- Fixed `PostTitle.astro` so article H1s render through the Astro slot instead of
  the empty `Astro.props.children` value.
- Replaced heading `letter-spacing: -0.035em` with `letter-spacing: 0`. Heading
  sizes were left unchanged.
- Reconciled tests with the intended behavior: covers are optional, Rider Switch
  may mention the Genie+ replacement in context, About-page copy is matched
  exactly, and built article pages must contain a nonempty H1.

The homepage layout, product page, workbook screenshot, default OG
image, product OG image, and favicon assets were left in place.

## SEO and structured-data architecture

Policy lives in `src/lib/**`. Pages and layouts consume derived values; they do
not invent metadata.

| Concern                                             | Owner                          |
| --------------------------------------------------- | ------------------------------ |
| Site identity, author, routes, default OG constants | `src/lib/site.ts`              |
| Canonical URLs, Open Graph derivation, JSON-LD      | `src/lib/seo.ts`               |
| Post retrieval and draft filtering                  | `src/lib/posts.ts`             |
| Topic hubs and draft hubs                           | `src/lib/topics.ts`            |
| Product facts, offer, edition, FAQ, social image    | `src/lib/product.ts`           |
| llms.txt, Markdown twins, robots.txt                | `src/lib/agents.ts`            |
| Sitemap page registry                               | `src/lib/pages.ts`             |
| Content schema                                      | `src/content.config.ts`        |
| HTML meta tags                                      | `src/layouts/BaseLayout.astro` |

Current JSON-LD by route:

- Home: `WebSite` and `Person`.
- About: `AboutPage` and `Person`.
- Articles: `BlogPosting` (with `datePublished` and `dateModified`) and
  `BreadcrumbList`.
- Topic hubs and the articles index: `CollectionPage` and `BreadcrumbList`.
- Park Day Playbook (`/park-day-playbook/`): `Product` with an `Offer` (15 USD,
  Etsy listing URL) and `FAQPage` for the questions shown on the page. No review
  or rating nodes.

Discovery files:

- `/sitemap-index.xml` and `/sitemap-0.xml` list every indexable page with a
  `lastmod` date.
- `/feed.xml` includes published posts (title, excerpt, date, link; no cover
  enclosure).
- `/llms.txt`, `/llms-full.txt`, a Markdown twin of each article
  (`/posts/<slug>.md`), and `/park-day-playbook.md` and `.json` are retrieval
  aids. Visible pages, structured data, the sitemap, and RSS remain canonical.

Draft posts are excluded from routes, the feed, and the sitemap.

## What was verified

- Focused unit tests for content invariants and social-metadata derivation.
- `npx prettier . --write` on the touched tree, then `npm run format:check`.
- `npm run verify` (lint, format, `astro check`, unit tests, build, artifacts,
  smoke, links, SEO).
- Browser review of home, Lightning Lane Playbook, About, and all four article
  pages at approximately 390px, 768px, and 1440px.

Expected local-only noise: Vercel Analytics may 404 in development. That is
integration behavior, not an application routing error.

## Remaining launch risks and deferred work

- No article cover images are published. That is intentional until a real,
  permitted photograph or approved editorial asset exists.
- Raster Open Graph PNGs were not regenerated. They may still show tighter
  heading spacing than the live CSS.
- The Lightning Lane Playbook remains unreleased, with coming-soon messaging in
  place of the earlier waitlist. Compatibility is still `planned`, not verified.
  The site no longer collects launch-list emails.
- Purchase terms, checkout, delivery, refund, update policy, ratings, and a
  public release date are still unpublished because they are not decided.
- Rider Switch still contains one historical sentence: Disney Genie+ has been
  replaced by Lightning Lane Multi Pass. Current terminology and official Disney
  URLs remain the source of record.

## Product claims that were not invented

The public product page uses coming-soon messaging. This pass did not add or invent:

- a price
- checkout
- delivery method
- refund policy
- verified compatibility
- ratings or reviews
- a release date or “available now” status

The workbook screenshot remains the only product screenshot on the page.
