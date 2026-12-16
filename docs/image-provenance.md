# Image provenance

This file records what is currently published, what was removed, and how to
document future images. It does not invent creator, license, or permission data
that has not been recorded.

## Current published images

No article cover images are currently published. The four previous article
covers were removed and must not be restored.

| Asset                                | Path                                         | Role                                                       | Notes                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------ | -------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default Open Graph graphic           | `public/og/default-og.png`                   | Site and article social fallback (1200×630 PNG)            | Wordmark, tagline, and `decodingdisney.com`. Used when a page has no page-specific social image. Creator, license, and modification history are not recorded here.                                                                                                                                                                                                                                   |
| Park Day Playbook Open Graph graphic | `public/og/park-day-playbook.png`            | Product-page social image (1200×630 PNG)                   | Wordmark, product title, tagline and product path. Generated December 15, 2026 from an SVG layout matching the default OG graphic; regenerated the same day from an HTML layout in headless Chrome to show the new `/park-day-playbook` path. Replaced `lightning-lane-playbook.png` (archived outside the repo).                                                                                    |
| MY PARK DAY workbook screenshot      | `src/assets/product/my-park-day-preview.png` | First-party product artifact on the Park Day Playbook page | Rendered December 15, 2026 from the released Etsy workbook (`Park Day Playbook-v1.xlsx`, SHA-256 `c0c4edc2…`): Microsoft Excel for Mac 16.115 PDF export with the Magic Kingdom rope-drop plan and Jungle Cruise as the optional priority, cropped from the title through “E. Pursue after tapping in”. Print output, so no column headers or dropdown arrows. Replaced the RC11 Google Sheets crop. |
| Favicons and web manifest icons      | `public/favicon.svg`, `public/favicon/`      | Functional brand assets                                    | Not article or product photography. Creator and license are not recorded here.                                                                                                                                                                                                                                                                                                                       |

An additional file, `public/og/default-og.svg`, exists beside the default OG PNG.
Published Open Graph tags use the PNG path in `src/lib/site.ts`, not the SVG.

## Removed article covers

These files were synthetic-looking illustrations and were deleted. They are not
published and should not be reused:

- `src/content/posts/90s-movies/cover.jpg` (WebP data stored with a `.jpg` name)
- `src/content/posts/baby-swap/cover.jpg`
- `src/content/posts/best-stroller/cover.jpg`
- `src/content/posts/nine-months/cover.jpg`

Article pages still support a future colocated `coverImage` plus required
`coverImageAlt`. Until a real asset is added to a post, social sharing uses the
default OG PNG.

## Future image log

Copy a row for each new photograph, screenshot, or social graphic before it
ships. Leave a cell blank or write `Not recorded` rather than guessing.

| Path                                         | Page/use               | Source                                                                                                                                   | Creator     | License or permission  | Modifications                                                                | Alt text                                                                                                                                                        |
| -------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/assets/product/my-park-day-preview.png` | Park Day Playbook page | Microsoft Excel for Mac 16.115 PDF export of the released workbook (`Park Day Playbook-v1.xlsx`, SHA-256 `c0c4edc2…`), December 15, 2026 | First-party | First-party screenshot | Cropped from the title through “E. Pursue after tapping in”; no other edits. | MY PARK DAY workbook preview showing a Magic Kingdom rope-drop plan with Jungle Cruise selected as the optional priority and moved into the advance selections. |
