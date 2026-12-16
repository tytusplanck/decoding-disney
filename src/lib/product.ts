// Single source of truth for the Park Day Playbook. Every surface (product page, cards, JSON-LD,
// /park-day-playbook.json, /park-day-playbook.md, llms.txt) derives its facts from this module.
import { INDEPENDENCE_NOTICE, SITE_NAME, absoluteUrl, formatDate } from './site'

export const PRODUCT_ROUTE = '/park-day-playbook/'
export const PRODUCT_MARKDOWN_ROUTE = '/park-day-playbook.md'
export const PRODUCT_JSON_ROUTE = '/park-day-playbook.json'
export const PRODUCT_META_TITLE =
  'Park Day Playbook: Disney World Lightning Lane Planner | Decoding Disney'
export const PRODUCT_DESCRIPTION =
  'Plan Walt Disney World Lightning Lanes, learn what to book next, and adapt in the parks with the Park Day Playbook, Decoding Disney’s priority-ranked planning spreadsheet.'
export const PRODUCT_TAGLINE = 'Plan your Lightning Lanes. Know what to book next.'
export const PRODUCT_VALUE =
  'Use Tytus’s strategy to protect scarce selections, choose what to book after your first tap, and adapt when the park day changes.'
export const PRODUCT_ETSY_LISTING_URL =
  'https://www.etsy.com/listing/4639373936/park-day-playbook-walt-disney-world'

/** The product and its files carry the Decoding the Parks name; the site stays Decoding Disney. */
export const PRODUCT_BRAND = 'Decoding the Parks'
export const PRODUCT_SELLER = {
  name: 'DecodingTheParks',
  platform: 'Etsy',
  /** Paste the Etsy shop URL once confirmed (for example https://www.etsy.com/shop/DecodingTheParks). */
  shopUrl: null as string | null,
} as const
export const PRODUCT_SELLER_NOTE = `Sold through the ${PRODUCT_SELLER.name} shop on Etsy.`

export const PRODUCT_PARKS = [
  'Magic Kingdom',
  'EPCOT',
  'Disney’s Hollywood Studios',
  'Disney’s Animal Kingdom',
] as const

export const PRODUCT_TOURING_SETUP_COUNT = 8
export const PRODUCT_GUIDANCE_STEPS = [
  'Advance selections',
  'Rope drop',
  'First tap',
  'Next targets',
] as const

export const PRODUCT_SOCIAL_IMAGE = {
  path: '/og/park-day-playbook.png',
  width: 1200,
  height: 630,
  alt: 'Decoding Disney. Park Day Playbook. Plan your Lightning Lanes. Know what to book next.',
} as const

export interface ProductPrice {
  amount: number
  currency: 'USD'
  display: string
}

export type ProductOffer =
  | {
      state: 'coming-soon'
    }
  | {
      state: 'beta'
      ctaLabel: string
      checkoutUrl: string
      price: ProductPrice
    }
  | {
      state: 'available'
      ctaLabel: string
      checkoutUrl: string
      price: ProductPrice
    }

export interface ProductConfig {
  name: string
  route: string
  description: string
  format: string
  strategyEdition: string
  strategyReviewedOn: string
  parks: readonly string[]
  touringSetupCount: number
  customerSheets: readonly [string, string]
  compatibility: readonly string[]
  compatibilityStatus: 'planned' | 'verified'
  deliveryMethod: string | null
  refundPolicy: string | null
  updatePolicy: string | null
  supportNote: string
  limits: string
  offer: ProductOffer
  workbookPreview: {
    alt: string
    caption: string
  }
}

export const PRODUCT: ProductConfig = {
  name: 'Park Day Playbook',
  route: PRODUCT_ROUTE,
  description: PRODUCT_DESCRIPTION,
  format: 'Excel workbook (.xlsx)',
  // The edition and review date shown on every surface. Change them here only.
  strategyEdition: 'October 2026 planning edition',
  strategyReviewedOn: '2026-10-23',
  parks: PRODUCT_PARKS,
  touringSetupCount: PRODUCT_TOURING_SETUP_COUNT,
  customerSheets: ['MY PARK DAY', 'LIGHTNING LANE PLAYBOOK'],
  // Only applications tested with the released file; Excel for Windows is not tested separately.
  compatibility: ['Excel for Mac', 'Excel for the web', 'Google Sheets', 'Apple Numbers'],
  compatibilityStatus: 'verified',
  deliveryMethod:
    'Instant digital download from Etsy: a ZIP containing the .xlsx workbook and a Read Me PDF.',
  refundPolicy:
    'No change-of-mind cancellations after download. A faulty or misdescribed file is reviewed through Etsy Messages; your rights under applicable law and Etsy’s policies are unaffected.',
  updatePolicy:
    'You get the October 2026 planning edition. Later editions are sold separately; problems found in this edition can be reported through Etsy Messages.',
  supportNote: `Questions about your file? Message the ${PRODUCT_SELLER.name} shop through Etsy Messages.`,
  limits: 'It provides planning strategy. It does not book Lightning Lanes or read live inventory.',
  offer: {
    state: 'available',
    ctaLabel: 'Buy on Etsy',
    checkoutUrl: PRODUCT_ETSY_LISTING_URL,
    price: { amount: 15, currency: 'USD', display: '$15' },
  },
  workbookPreview: {
    alt: 'MY PARK DAY workbook preview showing a Magic Kingdom rope-drop plan with Jungle Cruise selected as the optional priority and moved into the advance selections.',
    caption:
      'Magic Kingdom rope-drop plan with Jungle Cruise selected as the priority; the playbook moves it into the advance plan.',
  },
}

export interface ProductFaq {
  question: string
  answer: string
}

const listFormatter = new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' })
const compatibilityList = listFormatter.format(PRODUCT.compatibility)
function spellProductCount(count: number): string {
  if (count === 4) return 'Four'
  if (count === 8) return 'Eight'
  return String(count)
}

export const PRODUCT_COMPATIBILITY_STATUS_COPY =
  PRODUCT.compatibilityStatus === 'verified'
    ? `Tested with the current file in ${compatibilityList}.`
    : `Compatibility testing is in progress for ${compatibilityList}.`

const parkCountLabel = spellProductCount(PRODUCT.parks.length)
const touringSetupCountLabel = spellProductCount(PRODUCT.touringSetupCount)
const guidanceSentence = listFormatter.format(
  PRODUCT_GUIDANCE_STEPS.map((step, index) => (index === 0 ? step : step.toLowerCase()))
)

/** “October 2026 planning edition · reviewed Oct 23, 2026” */
export const PRODUCT_EDITION_LABEL = `${PRODUCT.strategyEdition} · reviewed ${formatDate(
  new Date(`${PRODUCT.strategyReviewedOn}T00:00:00Z`),
  'short'
)}`

export const PRODUCT_FACTS = {
  coverage: `${parkCountLabel} Walt Disney World parks · ${touringSetupCountLabel.toLowerCase()} touring setups`,
  guidance: guidanceSentence,
  strategy: 'Priority-aware recommendations and day-of adjustment guidance',
  ...(PRODUCT.compatibilityStatus === 'verified'
    ? { applications: PRODUCT_COMPATIBILITY_STATUS_COPY }
    : {}),
  ...(PRODUCT.deliveryMethod ? { delivery: PRODUCT.deliveryMethod } : {}),
  ...(PRODUCT.refundPolicy ? { refunds: PRODUCT.refundPolicy } : {}),
  ...(PRODUCT.updatePolicy ? { updates: PRODUCT.updatePolicy } : {}),
} as const

export const PRODUCT_HERO_DEFINITION = `A Walt Disney World planning spreadsheet covering all ${parkCountLabel.toLowerCase()} parks and ${touringSetupCountLabel.toLowerCase()} entrance-and-rope-drop touring setups.`

export const PRODUCT_FAQS: readonly ProductFaq[] = [
  {
    question: 'Does it book Lightning Lanes or use live inventory?',
    answer:
      'No. The playbook provides strategy and a park-specific plan. You make selections in My Disney Experience, check current availability, and decide whether the recommendation still fits. Availability, attraction operation, return times, and ride access are not guaranteed.',
  },
  {
    question: 'What is a burner Lightning Lane?',
    answer:
      'A burner is a lower-demand Lightning Lane used when an early return time and convenient location can reopen booking sooner. It describes the attraction’s role in the plan, not its quality.',
  },
] as const

export function isPurchasableOffer(
  offer: ProductOffer
): offer is Extract<ProductOffer, { state: 'beta' | 'available' }> {
  return offer.state === 'beta' || offer.state === 'available'
}

export function getProductPrimaryCta(product: ProductConfig): {
  label: string
  href: string
} | null {
  if (!isPurchasableOffer(product.offer)) {
    return null
  }

  return {
    label: `${product.offer.ctaLabel} — ${product.offer.price.display}`,
    href: product.offer.checkoutUrl,
  }
}

/** Labeled facts in display order, shared by the product page and the Markdown twin. */
export function getProductFactRows(product: ProductConfig = PRODUCT): {
  included: [string, string][]
  purchase: [string, string][]
} {
  const included: [string, string | undefined][] = [
    ['Coverage', PRODUCT_FACTS.coverage],
    ['Sheets', product.customerSheets.join(' and ')],
    ['Guidance', PRODUCT_FACTS.guidance],
    ['Strategy', PRODUCT_FACTS.strategy],
    ['Format', product.format],
    ['Applications', 'applications' in PRODUCT_FACTS ? PRODUCT_FACTS.applications : undefined],
    ['Edition', PRODUCT_EDITION_LABEL],
  ]
  const purchase: [string, string | null | undefined][] = [
    ['Price', isPurchasableOffer(product.offer) ? product.offer.price.display : undefined],
    ['Delivery', product.deliveryMethod],
    ['Refunds', product.refundPolicy],
    ['Updates', product.updatePolicy],
    ['Support', product.supportNote],
  ]
  const present = (rows: [string, string | null | undefined][]) =>
    rows.filter((row): row is [string, string] => typeof row[1] === 'string')
  return { included: present(included), purchase: present(purchase) }
}

/** The machine-readable product record published at /park-day-playbook.json. */
export function getProductRecord(product: ProductConfig = PRODUCT) {
  const offer = isPurchasableOffer(product.offer) ? product.offer : null
  return {
    name: product.name,
    tagline: PRODUCT_TAGLINE,
    description: product.description,
    url: absoluteUrl(product.route),
    markdownUrl: absoluteUrl(PRODUCT_MARKDOWN_ROUTE),
    availability: offer ? 'InStock' : 'NotYetAvailable',
    price: offer ? { ...offer.price } : null,
    buyUrl: offer ? offer.checkoutUrl : null,
    whereToBuy: offer ? PRODUCT_SELLER_NOTE : null,
    brand: PRODUCT_BRAND,
    publisher: SITE_NAME,
    seller: { ...PRODUCT_SELLER },
    format: product.format,
    delivery: product.deliveryMethod,
    edition: { name: product.strategyEdition, reviewedOn: product.strategyReviewedOn },
    covers: {
      summary: PRODUCT_FACTS.coverage,
      parks: [...product.parks],
      touringSetups: product.touringSetupCount,
      sheets: [...product.customerSheets],
      guidance: [...PRODUCT_GUIDANCE_STEPS],
      strategy: PRODUCT_FACTS.strategy,
    },
    testedApplications:
      product.compatibilityStatus === 'verified' ? [...product.compatibility] : [],
    limits: product.limits,
    refunds: product.refundPolicy,
    updates: product.updatePolicy,
    support: product.supportNote,
    faqs: PRODUCT_FAQS.map((faq) => ({ ...faq })),
    independence: INDEPENDENCE_NOTICE,
  }
}

export type ProductRecord = ReturnType<typeof getProductRecord>
