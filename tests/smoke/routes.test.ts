import { describe, expect, it } from 'vitest'
import { getPublishedPosts, getPublishedTopics } from '../helpers/content'
import {
  findLink,
  findMetaContent,
  listHtmlFiles,
  mainHtml,
  readRoute,
  routeExists,
  visibleText,
} from '../helpers/dist'
import { readFileSync } from 'node:fs'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_FAQS,
  PRODUCT_FACTS,
  PRODUCT_ROUTE,
  PRODUCT_SELLER_NOTE,
  PRODUCT_TAGLINE,
} from '../../src/lib/product'
import { CONTACT_EMAIL, INDEPENDENCE_NOTICE, SITE_PROMISE } from '../../src/lib/site'

const BANNED_COPY =
  /waitlist|launch list|join the list|ultimate guide|insider knowledge|magical experiences/i

function h1Text(html: string): string | undefined {
  const match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)
  return match ? visibleText(match[1]) : undefined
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

  it('never ships TODO notes or draft markers in a production build', () => {
    for (const file of listHtmlFiles()) {
      const text = visibleText(readFileSync(file, 'utf8'))
      expect(text, file).not.toMatch(/\bTODO\b|visible only in npm run dev/)
    }
  })

  it('renders the home page: promise, Playbook block, topics and every recent post', () => {
    const html = readRoute('/')
    const text = visibleText(html)
    expect(h1Text(html)).toBe(SITE_PROMISE)
    expect(text).toContain(`${PRODUCT.name} · $15`)
    expect(text).toContain(PRODUCT_TAGLINE)
    expect(text).toContain(PRODUCT_EDITION_LABEL)
    expect(html).toContain(`href="${PRODUCT_ROUTE}"`)
    expect(html).toContain('href="/start-here/"')
    expect(html).toContain('href="/articles/"')
    for (const topic of getPublishedTopics()) {
      expect(html).toContain(`href="/topics/${topic.id}/"`)
    }
    for (const post of getPublishedPosts().slice(0, 5)) {
      expect(html).toContain(`href="/posts/${post.slug}/"`)
    }
    // One filled button per page.
    expect(mainHtml(html).match(/class="button"/g) ?? []).toHaveLength(1)
  })

  it('renders each post with breadcrumbs, takeaways, the right Playbook card and a Markdown twin', () => {
    for (const post of getPublishedPosts()) {
      const route = `/posts/${post.slug}/`
      const html = readRoute(route)
      const main = mainHtml(html)

      expect(h1Text(html)).toBe(post.data.title)
      expect(html).toContain('aria-label="Breadcrumb"')
      expect(main).toContain(`href="/topics/${post.data.topic}/"`)
      expect(main).toContain('href="/about/"')
      expect(findLink(html, 'alternate', 'text/markdown')).toBe(`/posts/${post.slug}.md`)
      expect(routeExists(`/posts/${post.slug}.md`)).toBe(true)

      if (Array.isArray(post.data.takeaways)) {
        expect(main).toContain('Key takeaways')
        for (const item of post.data.takeaways as string[]) {
          expect(visibleText(main)).toContain(item)
        }
      } else {
        expect(main).not.toContain('Key takeaways')
      }

      const placement = (post.data.playbook as string | undefined) ?? 'end'
      const cards = main.match(/playbook-card--(inline|end)\b/g) ?? []
      if (placement === 'none') {
        expect(cards, post.slug).toEqual([])
      } else {
        expect(cards, post.slug).toEqual([`playbook-card--${placement}`])
      }
      const published = new Date(post.data.date as string).toISOString()
      expect(main).toContain(`datetime="${published}"`)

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

  it('renders the Playbook page with one main buy button, real facts and the two questions', () => {
    const html = readRoute(PRODUCT_ROUTE)
    const main = mainHtml(html)
    const text = visibleText(main)

    expect(h1Text(html)).toBe(PRODUCT.name)
    expect(text).toContain(
      'Use Tytus’s strategy to protect scarce selections, choose what to book after your first tap, and adapt when the park day changes.'
    )
    expect(text).toContain(
      'A Walt Disney World planning spreadsheet covering all four parks and eight entrance-and-rope-drop touring setups.'
    )
    expect(text).toContain(PRODUCT_SELLER_NOTE)
    expect(text).toContain(PRODUCT_EDITION_LABEL)
    for (const fact of Object.values(PRODUCT_FACTS)) {
      expect(text).toContain(fact)
    }
    for (const faq of PRODUCT_FAQS) {
      expect(text).toContain(faq.question)
      expect(text).toContain(faq.answer)
    }
    expect(text).toContain(PRODUCT.limits)
    for (const heading of [
      'See the current park-day layout',
      'What’s included',
      'Before you buy',
    ]) {
      expect(text).toContain(heading)
    }
    expect(main).toContain('href="#proof"')
    expect(main).toContain('<dl class="product-facts"')
    for (const gone of [
      'Before you join the list',
      'Join the launch list',
      'Get the release details',
      'Travel agents',
    ]) {
      expect(text).not.toContain(gone)
    }
    // Questions stay visible: FAQPage markup needs the answers on the page, not collapsed.
    expect(main).not.toMatch(/<details\b|<summary\b/i)
    expect(text).not.toMatch(/Windows|coming soon|release details|before launch/i)
    expect(text).not.toMatch(
      /\$9|v1\.0|three modes|\bRC\b|\bMVP\b|\bDraft\b|Owner Review|A travel agent can book/i
    )

    // One filled button; the end-of-page repeat is an outline button with the same label.
    const filled = main.match(/<a\b[^>]*class="button product-button"[^>]*>/g) ?? []
    expect(filled).toHaveLength(1)
    expect(filled[0]).toContain(`href="${PRODUCT_ETSY_LISTING_URL}"`)
    expect(filled[0]).not.toMatch(/target=/)
    const etsyLinks = [...main.matchAll(/href="(https:\/\/www\.etsy\.com[^"]*)"/g)].map((m) => m[1])
    expect(etsyLinks).toEqual([PRODUCT_ETSY_LISTING_URL, PRODUCT_ETSY_LISTING_URL])
    expect(text.match(/Buy on Etsy — \$15/g) ?? []).toHaveLength(2)

    // The real workbook screenshot loads eagerly (it is the desktop LCP) with descriptive alt text.
    const images = main.match(/<img\b[^>]*>/g) ?? []
    expect(images).toHaveLength(1)
    expect(images[0]).toContain(`alt="${PRODUCT.workbookPreview.alt}"`)
    expect(images[0]).toContain('loading="eager"')
    expect(text).toContain(PRODUCT.workbookPreview.caption)
    expect(main).not.toMatch(/href="mailto:/i)
    expect(html).toContain('aria-current="page"')
    expect(html).not.toContain('aria-label="Breadcrumb"')
  })

  it('lists every published article on the articles page with a working topic filter', () => {
    const html = readRoute('/articles/')
    for (const post of getPublishedPosts()) {
      expect(html).toContain(`href="/posts/${post.slug}/"`)
      expect(html).toContain(`data-topic="${post.data.topic}"`)
    }
    for (const topic of getPublishedTopics()) {
      expect(html).toContain(`id="filter-${topic.id}"`)
      expect(html).toContain(`#filter-${topic.id}:checked`)
    }
    expect(html).toContain('id="filter-all"')
  })

  it('renders each published topic hub with its posts and breadcrumbs', () => {
    for (const topic of getPublishedTopics()) {
      const html = readRoute(`/topics/${topic.id}/`)
      expect(h1Text(html)).toBe(topic.data.title)
      expect(html).toContain('aria-label="Breadcrumb"')
      const posts = getPublishedPosts().filter((post) => post.data.topic === topic.id)
      for (const post of posts) {
        expect(html).toContain(`href="/posts/${post.slug}/"`)
      }
    }
  })

  it('renders the About page with the author’s methodology unchanged', () => {
    const html = readRoute('/about/')
    const text = visibleText(html)
    expect(h1Text(html)).toBe('About Decoding Disney')
    expect(text).toContain('Tytus')
    expect(text).toContain('First-hand experience stays labeled as experience.')
    expect(text).toContain('official sources')
    expect(text).toContain('independent, unofficial')
    expect(text).toContain('The Playbook is available as a digital download on Etsy.')
    expect(text).not.toMatch(/coming soon|not yet released/i)
  })

  it('renders Start here, Disclosures and Newsletter pages', () => {
    expect(h1Text(readRoute('/start-here/'))).toBe('Start here')
    expect(readRoute('/start-here/')).toContain(`href="${PRODUCT_ROUTE}"`)

    const disclosures = visibleText(readRoute('/disclosures/'))
    expect(disclosures).toContain(INDEPENDENCE_NOTICE)
    expect(disclosures).toContain('How the site makes money')
    expect(disclosures).toContain('Privacy')

    const newsletter = readRoute('/newsletter/')
    expect(h1Text(newsletter)).toBe('Newsletter')
    // No signup URL yet: the page says so and stays out of search.
    expect(findMetaContent(newsletter, 'name', 'robots')).toBe('noindex, follow')
    expect(visibleText(newsletter)).toContain('isn’t open yet')
  })

  it('renders the 404 page with routes back into the site', () => {
    const html = readRoute('/404.html')
    expect(h1Text(html)).toBe('Page not found')
    expect(findMetaContent(html, 'name', 'robots')).toBe('noindex, follow')
    const main = mainHtml(html)
    expect(main).toMatch(/<a\b[^>]*href="\/"/)
    expect(main).toContain(`href="${PRODUCT_ROUTE}"`)
    expect(main).toContain('href="/articles/"')
  })

  it('links to the Playbook from the header and the footer of other pages', () => {
    for (const route of ['/', '/about/', '/articles/']) {
      const html = readRoute(route)
      const header = html.match(/<header class="site-header"[\s\S]*?<\/header>/)?.[0] ?? ''
      const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? ''
      expect(header).toContain(`href="${PRODUCT_ROUTE}"`)
      expect(footer).toContain('site-footer__playbook')
    }
    const productHtml = readRoute(PRODUCT_ROUTE)
    const productFooter =
      productHtml.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? ''
    expect(productFooter).not.toContain('site-footer__playbook')
    expect(productHtml).toContain(`href="mailto:${CONTACT_EMAIL}"`)
  })
})
