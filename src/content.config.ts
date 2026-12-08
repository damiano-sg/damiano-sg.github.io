// Content schemas: these describe the files in /content and catch typos at build time.
// You normally never need to edit this file. Edit the YAML/Markdown in /content instead.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { existsSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';

// --- helpers ---------------------------------------------------------------
/** Wraps a single-object YAML file (like site.yaml) as a one-entry collection with id "main". */
const singleton = (path: string) =>
  file(path, { parser: (text) => [{ id: 'main', ...parseYaml(text) }] });

/** A path to an image under assets/img/, checked to exist. */
const imagePath = z
  .string()
  .regex(/^assets\/img\//, 'Image paths must start with "assets/img/"')
  .refine((p) => existsSync(p), { error: (iss) => `Image not found: ${String(iss.input)}` });

/** A path to a file served as-is from public/ (e.g. docs/CV.pdf), checked to exist. */
const publicPath = z
  .string()
  .refine((p) => existsSync(`public/${p}`), { error: (iss) => `File not found in public/: ${String(iss.input)}` });

const link = z.object({ label: z.string(), url: z.url() });

const SECTIONS = ['hero', 'about', 'selected_projects', 'defense_video', 'news', 'gallery'] as const;

// --- collections -------------------------------------------------------------
const site = defineCollection({
  loader: singleton('content/site.yaml'),
  schema: z.object({
    name: z.string(),
    site_title: z.string(),
    headline: z.string(),
    tagline: z.string(),
    kicker: z.string().default(''),
    facts: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    emails: z.array(z.email()),
    social: z.array(link),
    all_publications_link: z.url(),
    hero_links: z.array(z.string()).default(['cv', 'email']),
    news_visible: z.number().int().positive().default(5),
    projects_intro: z.string().default(''),
    cv: z.object({ full: publicPath, short: publicPath }),
    homepage_sections: z.array(z.enum(SECTIONS)),
    nav: z.array(z.object({ label: z.string(), page: z.string() })),
    banner_image: imagePath,
    banner_credit: z.object({ text: z.string(), short: z.string().optional(), url: z.url() }),
    profile_image: imagePath,
    defense_video: z.object({
      heading: z.string(),
      caption_title: z.string().default(''),
      description: z.string(),
      youtube_id: z.string().default(''),
      drive_embed: z.url(),
    }),
  }),
});

const prose = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/prose' }),
  schema: z.object({ title: z.string() }),
});

const projects = defineCollection({
  // "order" = position in the file, so pages can list projects in the order you wrote them
  loader: file('content/projects.yaml', {
    parser: (text) => (parseYaml(text) as Array<Record<string, unknown>>).map((item, i) => ({ ...item, order: i })),
  }),
  schema: z.object({
    order: z.number().int(),
    short: z.string(),
    title: z.string(),
    authors: z.string().optional(),
    venue: z.string().optional(),
    year: z.number().int().optional(),
    selected: z.boolean().default(false),
    thumb: imagePath.optional(),
    figure: imagePath.optional(),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    details: z.string().optional(),
    links: z.record(z.string(), z.url()).default({}),
    slides: z.url().optional(),
    highlights: z.array(z.string()).default([]),
  }),
});

const news = defineCollection({
  loader: file('content/news.yaml', {
    // news items have no id field: use the date (+ position, in case two share a date)
    parser: (text) =>
      (parseYaml(text) as Array<Record<string, unknown>>).map((item, i) => ({
        id: `${String(item.date).slice(0, 10)}-${i}`,
        ...item,
      })),
  }),
  schema: z.object({ date: z.coerce.date(), text: z.string() }),
});

const gallery = defineCollection({
  loader: file('content/gallery.yaml', {
    parser: (text) =>
      (parseYaml(text) as Array<Record<string, unknown>>).map((item, i) => ({ id: String(i + 1).padStart(2, '0'), ...item })),
  }),
  schema: z.object({
    file: imagePath,
    caption: z.string().default(''),
    size: z.enum(['normal', 'large', 'wide']).default('normal'),
  }),
});

const cv = defineCollection({
  loader: singleton('content/cv.yaml'),
  schema: z.object({
    intro: z.string().default(''),
    downloads: z.array(z.object({ label: z.string(), file: publicPath })),
    experience: z.array(
      z.object({
        dates: z.string(),
        role: z.string(),
        org: z.string(),
        org_url: z.url().optional(),
        location: z.string().optional(),
        bullets: z.array(z.string()).default([]),
      }),
    ),
    education: z.array(
      z.object({
        dates: z.string(),
        school: z.string(),
        degree: z.string(),
        thesis: z.object({ title: z.string(), url: z.url() }).optional(),
        advisors: z.string().optional(),
      }),
    ),
    awards: z.array(z.object({ date: z.coerce.date(), title: z.string(), work: z.string(), venue: z.string() })),
    talks: z.array(z.object({ paper: z.string(), items: z.array(z.string()) })),
  }),
});

const resources = defineCollection({
  loader: singleton('content/resources.yaml'),
  schema: z.object({
    intro: z.string(),
    categories: z.array(
      z.object({
        name: z.string(),
        items: z.array(z.object({ title: z.string(), url: z.url(), text: z.string() })),
      }),
    ),
  }),
});

export const collections = { site, prose, projects, news, gallery, cv, resources };
