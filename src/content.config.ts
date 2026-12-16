import { defineCollection, reference } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

// Topic hubs: src/content/topics/<id>.md. The body is the hub introduction, written by Tytus.
const topics = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/topics' }),
  schema: z.object({
    title: z.string().trim().min(1),
    shortTitle: z.string().trim().min(1),
    description: z.string().trim().min(1),
    order: z.number().int(),
    // Draft hubs appear only in `npm run dev`; they are never built, linked or listed in production.
    draft: z.boolean().default(false),
    // Show the Park Day Playbook card on the hub.
    playbook: z.boolean().default(false),
    // Notes for Tytus; shown only in `npm run dev`.
    todo: z.array(z.string().trim().min(1)).default([]),
  }),
})

const posts = defineCollection({
  // One folder per post: src/content/posts/<slug>/index.md, so the entry id is the slug.
  loader: glob({
    pattern: '*/index.md',
    base: './src/content/posts',
    generateId: ({ entry }) => entry.replace(/\/index\.md$/, ''),
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        excerpt: z.string(),
        date: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        draft: z.boolean().default(false),
        author: z.object({ name: z.string() }),
        coverImage: image().optional(),
        coverImageAlt: z.string().trim().min(1).optional(),
        ogImage: z
          .object({
            url: z.string(),
            width: z.number().int().positive().optional(),
            height: z.number().int().positive().optional(),
          })
          .optional(),
        keywords: z.array(z.string()).optional(),
        // The hub this post belongs to; drives breadcrumbs, related posts and the topic filter.
        topic: reference('topics'),
        // Plain-language answers shown above the article and in its Markdown twin.
        takeaways: z.array(z.string().trim().min(1)).min(1).max(5).optional(),
        // Where the Park Day Playbook card appears: after the takeaways, at the end, or nowhere.
        playbook: z.enum(['inline', 'end', 'none']).default('end'),
      })
      .superRefine((data, ctx) => {
        if (data.coverImage && !data.coverImageAlt) {
          ctx.addIssue({
            code: 'custom',
            message: 'coverImageAlt is required when coverImage is present',
            path: ['coverImageAlt'],
          })
        }

        if (data.coverImageAlt && !data.coverImage) {
          ctx.addIssue({
            code: 'custom',
            message: 'coverImage is required when coverImageAlt is present',
            path: ['coverImage'],
          })
        }
      }),
})

export const collections = { topics, posts }
