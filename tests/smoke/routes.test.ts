import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getPublishedPosts } from '../helpers/content'
import {
  findLink,
  findMetaContent,
  listHtmlFiles,
  mainHtml,
  readRoute,
  routeExists,
  visibleText,
} from '../helpers/dist'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_FAQS,
  PRODUCT_FACTS,
  PRODUCT_HERO_DEFINITION,
  PRODUCT_ROUTE,
  PRODUCT_SELLER_NOTE,
} from '../../src/lib/product'
import { INDEPENDENCE_NOTICE, SITE_NAME, SITE_SUBJECTS } from '../../src/lib/site'

const BANNED_COPY =
  /waitlist|launch list|join the list|ultimate guide|insider knowledge|magical experiences/i

// Phrases that make a small personal site read as generated or inflated. They are checked on
// the site's own pages and its header and footer, not inside posts. Tytus's own words are left
// out: the home intro, and SITE_SUBJECTS wherever it appears. Everything else is checked.
const INFLATED_COPY =
  /methodology|grounded in|first-hand|clearly explained|resource|trusted|expert|comprehensive|everything you need|key takeaways|start here|on this page|newsletter|topics?\b|hub\b|unlock|seamless|elevate|stress-free/i

const SITE_PAGES = ['/', PRODUCT_ROUTE, '/about/', '/404.html']

function h1Text(html: string): string | undefined {
  const match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)
  return match ? visibleText(match[1]) : undefined
}

function chrome(html: string): string {
  const header = html.match(/<header class="site-header"[\s\S]*?<\/header>/)?.[0] ?? ''
  const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? ''
  return visibleText(`${header} ${footer}`)
}

describe('rendered route smoke checks', () => {
  it('gives every page exactly one h1, a main landmark and the independence notice', () => {
    for (const file of listHtmlFiles()) {
      const html = readFileSync(file, 'utf8')
      expect(html.match(/<h1\b/gi) ?? [], file).toHaveLength(1)
      expect(html.match(/<main\b[^>]*id="main-content"/gi) ?? [], file).toHaveLength(1)
      expect(visibleText(html), file).toContain(INDEPENDENCE_NOTICE)
      expect(visibleText(html), file).not.toMatch(BANNED_COPY)
    }
  })

  it('keeps the site’s own copy plain: no inflated or generated-sounding phrases', () => {
    for (const route of SITE_PAGES.filter((page) => page !== '/')) {
      const text = visibleText(mainHtml(readRoute(route))).replaceAll(SITE_SUBJECTS, '')
      expect(text, route).not.toMatch(INFLATED_COPY)
    }
    const homePosts = mainHtml(readRoute('/')).match(/<section\b[\s\S]*<\/section>/)?.[0] ?? ''
    expect(homePosts).toContain('Posts')
    expect(visibleText(homePosts)).not.toMatch(INFLATED_COPY)
    for (const file of listHtmlFiles()) {
      expect(chrome(readFileSync(file, 'utf8')), file).not.toMatch(INFLATED_COPY)
    }
  })

  it('never ships TODO notes or draft markers in a production build', () => {
    for (const file of listHtmlFiles()) {
      const text = visibleText(readFileSync(file, 'utf8'))
      expect(text, file).not.toMatch(/\bTODO\b|visible only in npm run dev/)
    }
  })

  it('builds only the pages the site has', () => {
    const routes = listHtmlFiles().length
    expect(routes).toBe(SITE_PAGES.length + getPublishedPosts().length)
    for (const gone of [
      '/start-here/',
      '/articles/',
      '/newsletter/',
      '/disclosures/',
      '/topics/lightning-lane/',
      '/park-day-playbook.md',
    ]) {
      expect(routeExists(gone), gone).toBe(false)
    }
  })

  it('renders the home page: the intro first, then every post', () => {
    const html = readRoute('/')
    const main = mainHtml(html)
    const text = visibleText(main)
    expect(h1Text(html)).toBe(SITE_NAME)
    expect(text).toMatch(
      /^Decoding Disney I’m Tytus and I made the Park Day Playbook, a spreadsheet for planning Lightning Lanes at Walt Disney World loaded with all my expertise\. I also write about Walt Disney World, theme parks, and broader Disney topics! Posts /
    )
    expect(main).toContain(`href="${PRODUCT_ROUTE}"`)
    for (const post of getPublishedPosts()) {
      expect(main).toContain(`href="/posts/${post.slug}/"`)
    }
    expect(main).not.toMatch(/class="button/)
    expect(main).not.toMatch(/<img\b/)
  })

  it('renders each post as title, byline, optional cover and body, with a Markdown copy', () => {
    for (const post of getPublishedPosts()) {
      const html = readRoute(`/posts/${post.slug}/`)
      const main = mainHtml(html)

      expect(h1Text(html)).toBe(post.data.title)
      expect(main).toContain('href="/about/"')
      expect(findLink(html, 'alternate', 'text/markdown')).toBe(`/posts/${post.slug}.md`)
      expect(routeExists(`/posts/${post.slug}.md`)).toBe(true)
      const published = new Date(post.data.date as string).toISOString()
      expect(main).toContain(`datetime="${published}"`)

      // Only the author's words: no breadcrumbs, summaries, sales cards or related lists.
      expect(html).not.toContain('aria-label="Breadcrumb"')
      expect(main).not.toMatch(/Key takeaways|On this page|playbook-card|More articles|More on /)
      expect(main).not.toContain(`href="${PRODUCT_ROUTE}"`)

      if (post.coverImagePath) {
        expect(main).toMatch(/<figure\b[^>]*class="[^"]*\bpost-cover\b/)
        expect(main).toContain(`alt="${post.data.coverImageAlt}"`)
      } else {
        expect(main).not.toMatch(/<figure\b[^>]*class="[^"]*\bpost-cover\b/)
        expect(main).not.toMatch(/\bcover\.(jpg|jpeg|png|webp|gif)\b/i)
      }
    }
  })

  it('keeps article text identical to the Markdown source', () => {
    for (const post of getPublishedPosts()) {
      const text = visibleText(readRoute(`/posts/${post.slug}/`))
      // Every prose paragraph of the source appears verbatim once Markdown syntax is stripped.
      const paragraphs = post.body
        .split(/\n\s*\n/)
        .map((block) =>
          block
            .replace(/^#{1,6}\s+/gm, '')
            .replace(/^\s*(?:\d+\.|[-*])\s+/gm, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, '$1')
            .replace(/\s+/g, ' ')
            .trim()
        )
        .filter((block) => block.length > 0 && block !== '---')
      for (const paragraph of paragraphs) {
        const normalized = paragraph.replace(/['‘’]/g, '’').replace(/["“”]/g, '"')
        const page = text.replace(/['‘’]/g, '’').replace(/["“”]/g, '"')
        expect(page, `${post.slug}: ${paragraph.slice(0, 60)}`).toContain(normalized)
      }
    }
  })

  it('renders the Playbook page with one buy button, the screenshot, the facts and two questions', () => {
    const html = readRoute(PRODUCT_ROUTE)
    const main = mainHtml(html)
    const text = visibleText(main)

    expect(h1Text(html)).toBe(PRODUCT.name)
    expect(text).toContain(PRODUCT_HERO_DEFINITION)
    expect(text).toContain(PRODUCT_SELLER_NOTE)
    expect(text).toContain(PRODUCT_EDITION_LABEL)
    for (const fact of Object.values(PRODUCT_FACTS)) {
      expect(text).toContain(fact)
    }
    for (const faq of PRODUCT_FAQS) {
      expect(text).toContain(faq.question)
      expect(text).toContain(faq.answer)
    }
    for (const heading of ['Screenshot', 'Details', 'Questions']) {
      expect(main).toMatch(new RegExp(`<h2\\b[^>]*>${heading}</h2>`))
    }
    expect(main.match(/<h2\b/g) ?? []).toHaveLength(3)
    expect(main.match(/<dl\b/g) ?? []).toHaveLength(1)
    for (const gone of [
      'Use Tytus’s strategy',
      'How it fits your day',
      'What it doesn’t do',
      'Who makes it',
      'Priority-aware',
      'Before you join the list',
      'Travel agents',
    ]) {
      expect(text).not.toContain(gone)
    }
    // Questions stay visible: answers are on the page, not collapsed.
    expect(main).not.toMatch(/<details\b|<summary\b/i)
    expect(text).not.toMatch(/Windows|coming soon|release details|before launch/i)
    expect(text).not.toMatch(
      /\$9|v1\.0|three modes|\bRC\b|\bMVP\b|\bDraft\b|Owner Review|A travel agent can book/i
    )

    // Exactly one buy link, and it is the button.
    const buttons = main.match(/<a\b[^>]*class="button"[^>]*>/g) ?? []
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toContain(`href="${PRODUCT_ETSY_LISTING_URL}"`)
    expect(buttons[0]).not.toMatch(/target=/)
    const etsyLinks = [...main.matchAll(/href="(https:\/\/www\.etsy\.com[^"]*)"/g)].map((m) => m[1])
    expect(etsyLinks).toEqual([PRODUCT_ETSY_LISTING_URL])
    expect(text.match(/Buy on Etsy — \$15/g) ?? []).toHaveLength(1)

    // The real workbook screenshot loads eagerly with descriptive alt text.
    const images = main.match(/<img\b[^>]*>/g) ?? []
    expect(images).toHaveLength(1)
    expect(images[0]).toContain(`alt="${PRODUCT.workbookPreview.alt}"`)
    expect(images[0]).toContain('loading="eager"')
    expect(text).toContain(PRODUCT.workbookPreview.caption)
    expect(main).not.toMatch(/href="mailto:/i)
    expect(html).toContain('aria-current="page"')
  })

  it('renders the About page as plain statements of what the site is', () => {
    const html = readRoute('/about/')
    const text = visibleText(mainHtml(html))
    expect(h1Text(html)).toBe('About')
    expect(text).toContain(
      'I’m Tytus. I write about Walt Disney World, theme parks, and broader Disney topics.'
    )
    expect(text).toContain(
      'it’s the only thing this site sells. There are no ads or affiliate links.'
    )
    expect(text).toContain('Vercel Web Analytics')
    expect(text).toContain('message the DecodingTheParks shop on Etsy')
    expect(text).not.toMatch(/coming soon|not yet released|official sources/i)
  })

  it('renders the 404 page with one way home', () => {
    const html = readRoute('/404.html')
    expect(h1Text(html)).toBe('Page not found')
    expect(findMetaContent(html, 'name', 'robots')).toBe('noindex, follow')
    const main = mainHtml(html)
    expect(main.match(/<a\b/g) ?? []).toHaveLength(1)
    expect(main).toMatch(/<a\b[^>]*href="\/"/)
  })

  it('keeps the header to Playbook and About, and the footer to the notice and RSS', () => {
    for (const file of listHtmlFiles()) {
      const html = readFileSync(file, 'utf8')
      const header = html.match(/<header class="site-header"[\s\S]*?<\/header>/)?.[0] ?? ''
      const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? ''
      const navHrefs = [...header.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
      expect(navHrefs, file).toEqual(['/', PRODUCT_ROUTE, '/about/'])
      const footerHrefs = [...footer.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
      expect(footerHrefs, file).toEqual(['/feed.xml'])
      expect(footer, file).not.toMatch(/mailto:/)
    }
  })
})
