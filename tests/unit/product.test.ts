import { describe, expect, it } from 'vitest'
import {
  PRODUCT,
  PRODUCT_FAQS,
  PRODUCT_FACTS,
  PRODUCT_PARKS,
  PRODUCT_ROUTE,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_SELLER_NOTE,
  PRODUCT_TOURING_SETUP_COUNT,
  getProductPrimaryCta,
  type ProductConfig,
} from '../../src/lib/product'

describe('product configuration', () => {
  it('keeps product facts centralized and internally consistent', () => {
    expect(PRODUCT_ROUTE).toBe('/lightning-lane-priority-planner/')
    expect(PRODUCT.name).toBe('Park Day Playbook')
    expect(PRODUCT.customerSheets).toEqual(['MY PARK DAY', 'LIGHTNING LANE PLAYBOOK'])
    expect(PRODUCT_PARKS).toHaveLength(4)
    expect(PRODUCT_TOURING_SETUP_COUNT).toBe(8)
    expect(PRODUCT.strategyEdition).toBe('October 2026 planning edition')
    expect(PRODUCT.strategyReviewedOn).toBe('2026-10-23')
    expect(PRODUCT.compatibilityStatus).toBe('verified')
    expect(PRODUCT.compatibility).toEqual([
      'Excel for Mac',
      'Excel for the web',
      'Google Sheets',
      'Apple Numbers',
    ])
    expect(PRODUCT_FACTS).toEqual({
      coverage: 'Four Walt Disney World parks · eight touring setups',
      guidance: 'Advance selections, rope drop, first tap, and next targets',
      strategy: 'Priority-aware recommendations and day-of adjustment guidance',
      applications:
        'Tested with the current file in Excel for Mac, Excel for the web, Google Sheets, and Apple Numbers.',
      delivery: PRODUCT.deliveryMethod,
      refunds: PRODUCT.refundPolicy,
      updates: PRODUCT.updatePolicy,
    })
    // Excel for Windows has not been tested with the released file, so it must not be claimed.
    expect(JSON.stringify(PRODUCT_FACTS)).not.toMatch(/Windows|Excel 20\d\d/)
  })

  it('sells through the verified Etsy listing with one helper-derived purchase action', () => {
    expect(PRODUCT_ETSY_LISTING_URL).toBe(
      'https://www.etsy.com/listing/4639373936/park-day-playbook-walt-disney-world'
    )
    expect(PRODUCT.offer).toEqual({
      state: 'available',
      ctaLabel: 'Buy on Etsy',
      checkoutUrl: PRODUCT_ETSY_LISTING_URL,
      price: { amount: 15, currency: 'USD', display: '$15' },
    })
    expect(getProductPrimaryCta(PRODUCT)).toEqual({
      label: 'Buy on Etsy — $15',
      href: PRODUCT_ETSY_LISTING_URL,
    })
    expect(PRODUCT.deliveryMethod).toMatch(/Etsy/)
    expect(PRODUCT.refundPolicy).toMatch(/change-of-mind/)
    expect(PRODUCT.updatePolicy).toMatch(/sold separately/)
    expect(PRODUCT_SELLER_NOTE).toBe('Sold through the DecodingTheParks shop on Etsy.')
  })

  it('returns no purchase action for a coming-soon offer', () => {
    const comingSoon: ProductConfig = { ...PRODUCT, offer: { state: 'coming-soon' } }
    expect(getProductPrimaryCta(comingSoon)).toBeNull()
  })

  it('describes the Magic Kingdom Jungle Cruise priority screenshot', () => {
    expect(PRODUCT.workbookPreview.alt).toBe(
      'MY PARK DAY workbook preview showing a Magic Kingdom rope-drop plan with Jungle Cruise selected as the optional priority and moved into the advance selections.'
    )
    expect(PRODUCT.workbookPreview.caption).toBe(
      'Magic Kingdom rope-drop plan with Jungle Cruise selected as the priority; the playbook moves it into the advance plan.'
    )
    expect(PRODUCT.workbookPreview.alt).not.toMatch(/RC11|waitlist|Google Sheets|QA|candidate/i)
    expect(PRODUCT.workbookPreview.caption).not.toMatch(/RC11|waitlist|Google Sheets|QA|candidate/i)
  })

  it('contains the two focused customer questions without unsupported promises', () => {
    expect(PRODUCT_FAQS).toEqual([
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
    ])
    expect(PRODUCT_FAQS.map(({ answer }) => answer).join(' ')).not.toMatch(
      /lifetime updates|guaranteed reservations|delivery method|refund policy/i
    )
  })
})
