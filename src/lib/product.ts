export const PRODUCT_ROUTE = '/lightning-lane-priority-planner/'
export const PRODUCT_META_TITLE =
  'Park Day Playbook: Disney World Lightning Lane Planner | Decoding Disney'
export const PRODUCT_DESCRIPTION =
  'Plan Walt Disney World Lightning Lanes, learn what to book next, and adapt in the parks with the Park Day Playbook, Decoding Disney’s priority-ranked planning spreadsheet.'
export const PRODUCT_ETSY_LISTING_URL =
  'https://www.etsy.com/listing/4639373936/park-day-playbook-walt-disney-world'
export const PRODUCT_SELLER_NOTE = 'Sold through the DecodingTheParks shop on Etsy.'

export const PRODUCT_PARKS = [
  'Magic Kingdom',
  'EPCOT',
  'Disney’s Hollywood Studios',
  'Disney’s Animal Kingdom',
] as const

export const PRODUCT_TOURING_SETUP_COUNT = 8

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
  format: 'Planning spreadsheet',
  strategyEdition: 'October 2026 planning edition',
  strategyReviewedOn: '2026-10-23',
  parks: PRODUCT_PARKS,
  touringSetupCount: PRODUCT_TOURING_SETUP_COUNT,
  customerSheets: ['MY PARK DAY', 'LIGHTNING LANE PLAYBOOK'],
  // Only applications tested with the released file; Excel for Windows is not tested separately.
  compatibility: ['Excel for Mac', 'Excel for the web', 'Google Sheets', 'Apple Numbers'],
  compatibilityStatus: 'verified',
  deliveryMethod: 'Instant digital download from Etsy: one .xlsx workbook and a Read Me PDF.',
  refundPolicy:
    'No change-of-mind cancellations after download. A faulty or misdescribed file is reviewed through Etsy Messages; your rights under applicable law and Etsy’s policies are unaffected.',
  updatePolicy:
    'You get the October 2026 planning edition. Later editions are sold separately; problems found in this edition can be reported through Etsy Messages.',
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

export const PRODUCT_FACTS = {
  coverage: `${parkCountLabel} Walt Disney World parks · ${touringSetupCountLabel.toLowerCase()} touring setups`,
  guidance: 'Advance selections, rope drop, first tap, and next targets',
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
