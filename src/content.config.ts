import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** The articles of "My thoughts": one folder each, with an index.md and its images. */
const thoughts = defineCollection({
  loader: glob({
    base: './src/content/thoughts',
    pattern: '*/index.md',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      lang: z.enum(['fr', 'en']),
      cover: image().optional(),
    }),
});

export const collections = { thoughts };
