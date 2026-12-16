import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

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

export const collections = { posts }
