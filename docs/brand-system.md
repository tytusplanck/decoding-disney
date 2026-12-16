# Decoding Disney brand system

## Brand hierarchy

Decoding Disney is the brand. The Park Day Playbook is a product made by Decoding Disney,
not a separate sub-brand. On Etsy, the shop (`DecodingTheParks`) and the product files carry the
name Decoding the Parks, so the site names that shop wherever it helps a buyer, and Product
structured data uses Decoding the Parks as the brand and DecodingTheParks as the seller. Use the same voice, wordmark, typography, color roles, and layout logic
across the blog, product page, social artwork, and spreadsheet.

## Voice

Write as a knowledgeable person helping another person make a practical decision.

- Personal: use first person when describing Tytus's experience or judgment.
- Practical: explain what someone can do next.
- Independent: distinguish Decoding Disney from Disney without sounding defensive.
- Clear: prefer concrete language and short sentences.
- Experience-driven: explain the judgment behind a recommendation without inventing credentials.
- Calm rather than corporate: avoid launch hype, inflated promises, and jargon.
- Direct rather than hype-driven: state limitations once, where they help the reader decide.

Use sentence case for headings, labels, buttons, table headers, and spreadsheet sections.

## Wordmark

The wordmark is `Decoding Disney.` The final period is required.

- Set it in the same bold sans-serif family used by the surrounding interface.
- Use Ink on Paper or Paper on Ink only.
- Do not add a symbol, castle, character, monogram, or Lightning Lane-specific lockup.
- Do not create a separate product wordmark. Write `Park Day Playbook` as a normal title near
  the Decoding Disney wordmark.

## Core colors

| Token                   | Hex       | Purpose                                          |
| ----------------------- | --------- | ------------------------------------------------ |
| Ink                     | `#111827` | Headlines, primary text, wordmark                |
| Body                    | `#4B5563` | Paragraphs, captions, secondary text             |
| Primary action/link     | `#1E3A8A` | Buttons, links, active states, selection accents |
| Paper                   | `#FFFFFF` | Page and workbook base                           |
| Subtle surface          | `#F9FAFB` | Alternate sections, quiet grouped content        |
| Divider                 | `#E5E7EB` | Rules, table lines, section boundaries           |
| Input/selection surface | `#EFF6FF` | Editable spreadsheet inputs and selected states  |
| Input/selection border  | `#93C5FD` | Input outlines and selected-cell borders         |
| Warning surface         | `#FEF3C7` | Warnings, cautions, exceptional priority states  |
| Warning text            | `#92400E` | Text and icons on warning surfaces               |
| Success surface         | `#ECFDF5` | Confirmed and successfully completed states      |
| Success text            | `#065F46` | Text and icons on success surfaces               |

The website's light and dark values, type scale, spacing and radius live in
`src/styles/tokens.css`, which is the only place the site defines them. Dark mode follows the
reader's system setting.

Blue is the primary interactive and product accent. Amber is only for warnings, caution, or an
exceptional priority state. Green is only for an actual success or confirmed state. Do not use
green or yellow as general decoration.

## Typography

Use a bold sans-serif system without introducing product-specific display fonts.

- Website stack: system UI sans serif (`ui-sans-serif`, system UI, Segoe UI, sans-serif).
- Spreadsheet stack: Aptos, with Arial as the fallback.
- Website body: 16px minimum, 1.5 line height.
- Website headings: 700–800 weight, 1.05–1.2 line height.
- Spreadsheet body: 10pt regular.
- Spreadsheet labels: 10pt bold.
- Spreadsheet section titles: 11pt bold.
- Spreadsheet document title: 18pt bold.
- Avoid all-caps headings and letterspaced eyebrow labels.

## Layout and decoration

- Prefer Paper and Subtle surface sections separated by generous spacing and 1px Divider rules.
- Keep prose in a readable column approximately 44–48rem wide.
- Use wider layouts only for data that needs them, such as comparison tables and workbook previews.
- Keep content strongly left aligned.
- Use square or lightly rounded controls; 4px is the default website control radius.
- Do not use gradients, decorative circles, blobs, glass effects, or card-heavy layouts.
- Prefer one structural border over multiple shadows. Do not use shadows in the spreadsheet.

## Spreadsheet mappings

These mappings are normative. Apply them directly rather than sampling colors from the website.

| Workbook element                    | Fill                    | Text         | Border/accent                          | Type and layout                                                            |
| ----------------------------------- | ----------------------- | ------------ | -------------------------------------- | -------------------------------------------------------------------------- |
| Document title row                  | Paper                   | Ink          | 2px bottom rule in Primary action/link | 18pt bold, 30pt row height, left aligned                                   |
| Input cells                         | Input/selection surface | Ink          | 1px Input/selection border             | 10pt regular; labels 10pt bold; 6pt internal padding                       |
| Active or selected input            | Input/selection surface | Ink          | 2px Primary action/link                | Do not change type weight unless the value is a recommendation             |
| Section header                      | Subtle surface          | Ink          | 1px bottom Divider                     | 11pt bold, sentence case, 24pt row height                                  |
| Standard recommendation             | Paper                   | Ink          | 3px left Primary action/link           | Recommendation 10pt bold; reasoning 10pt Body below or beside it           |
| Priority impact: no change          | Subtle surface          | Ink          | 1px Divider                            | State the unchanged result in plain language; no green or amber            |
| Priority impact: exceptional change | Warning surface         | Warning text | 1px Warning text                       | Use only when a priority displaces or materially changes the baseline plan |
| Warning or caution                  | Warning surface         | Warning text | 1px Warning text                       | 10pt bold label followed by 10pt regular explanation                       |
| Confirmed success                   | Success surface         | Success text | 1px Success text                       | Use only after a selection or setup is actually confirmed                  |
| Table body                          | Paper                   | Ink or Body  | 1px Divider                            | 10pt regular, left aligned, alternating fills not required                 |
| Workbook footer                     | Subtle surface          | Body         | 1px top Divider                        | 9pt regular; include edition, review date, and independence note           |

For the final priority-aware preview, the exceptional priority area may use Warning surface and
Warning text because it represents a deliberate displacement from the baseline plan. The resulting
recommendation rows should still use the standard blue recommendation accent. Do not use green
unless the workbook is reporting a genuinely confirmed state.

## Social artwork

- Canvas: 1200×630 pixels, raster PNG.
- Use Paper or Subtle surface, Ink typography, and Primary action/link accents.
- Include the exact `Decoding Disney.` wordmark.
- Keep at least 72px clear space from every edge.
- Use no Disney-owned imagery, fake workbook UI, illustrations, gradients, or decorative orbs.
- General artwork should describe Decoding Disney; product artwork may name the Lightning Lane
  Playbook as a normal title below the shared wordmark.
