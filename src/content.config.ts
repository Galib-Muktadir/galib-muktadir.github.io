import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const people = defineCollection({
  loader: file('src/data/people.json'),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      name: z.string(),
      group: z.enum(['Core research team', 'Student researchers']),
      note: z.string().optional(),
      photo: image(),
      links: z.array(z.object({ label: z.string(), url: z.string() })),
    }),
});

const topics = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/topics' }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    duration: z.string(),
    levels: z.array(z.enum(['Undergraduate', 'Postgraduate'])).min(1),
    contacts: z.array(z.string()).min(1),
    proposal: z.url(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      title: z.string(),
      place: z.string(),
      summary: z.string(),
      setting: z.string(),
      team: z.array(reference('people')),
      teamNote: z.string(),
      drawing: z.enum(['decked', 'igirder']).optional(),
      image: image(),
      imageAlt: z.string(),
      imageCaption: z.string(),
    }),
});

const talks = defineCollection({
  loader: file('src/data/talks.json'),
  schema: z.object({
    area: z.enum(['tutorials', 'talks']),
    order: z.number(),
    title: z.string(),
    kind: z.string(),
    summary: z.string(),
    playlist: z.string().optional(),
    // The page adds videos that joined the playlist after the ones listed here.
    followPlaylist: z.boolean().default(false),
    note: z.string().optional(),
    sections: z.array(
      z.object({
        title: z.string(),
        videos: z.array(
          z.object({
            title: z.string(),
            youtube: z.string().length(11),
            speaker: z.string().optional(),
            description: z.string().optional(),
          }),
        ),
      }),
    ),
  }),
});

export const collections = { people, topics, projects, talks };
