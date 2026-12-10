import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { factsSchema } from './lib/facts';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z
    .object({
      title: z.string(),
      date: z.coerce.date(),
      // Last day of a post that covers several days; the CMS writes an emptied field as ''.
      endDate: z.preprocess((v) => (v === '' ? null : v), z.coerce.date().nullish()),
      place: z.string().min(1),
      lat: z.number().min(-90).max(90).nullish(),
      lng: z.number().min(-180).max(180).nullish(),
      cover: z.string().nullish(),
      facts: factsSchema,
      draft: z.boolean().default(false),
    })
    .refine((data) => !data.endDate || data.endDate >= data.date, {
      message: 'De einddatum (t/m) mag niet vóór de datum liggen.',
      path: ['endDate'],
    }),
});

export const collections = { posts };
