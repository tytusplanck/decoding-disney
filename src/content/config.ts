import { defineCollection, z } from 'astro:content'

const posts = defineCollection({
  type: 'content',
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
            code: z.ZodIssueCode.custom,
            message: 'coverImageAlt is required when coverImage is present',
            path: ['coverImageAlt'],
          })
        }

        if (data.coverImageAlt && !data.coverImage) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'coverImage is required when coverImageAlt is present',
            path: ['coverImage'],
          })
        }
      }),
})

export const collections = { posts }
