import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const works = defineCollection({
  loader: glob({
    base: import.meta.env.MODE === 'fixtures' ? './libs/test/works' : './src/content/works',
    pattern: '*.mdx',
  }),
  schema: z.strictObject({
    tumblrId: z.string().regex(/^\d+$/).optional(),
    title: z.string().trim().min(1),
    date: z.iso.date(),
    category: z.enum(['personal', 'commissioned']),
    layoutType: z.enum(['stack', 'gallery']).default('stack'),
    images: z
      .array(
        z.strictObject({
          src: z.string().regex(/^(https:\/\/[^/\s]+\/|\/(?!\/))\S+$/),
          alt: z.string().trim().min(1),
          width: z.int().positive(),
          height: z.int().positive(),
        })
      )
      .min(1),
    draft: z.boolean().default(false),
  }),
})

export const collections = { works }
