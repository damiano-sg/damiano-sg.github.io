// Small helpers shared by pages and components.
import type { ImageMetadata } from 'astro';
import { getEntry } from 'astro:content';

/** All images under /assets/img, so YAML can refer to them by plain path ("assets/img/..."). */
const images = import.meta.glob<{ default: ImageMetadata }>('/assets/img/**/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
});

/** Turn "assets/img/foo.jpg" (as written in YAML) into an image Astro can optimize. */
export function img(path: string): ImageMetadata {
  const found = images[`/${path}`];
  if (!found) throw new Error(`Image not found: ${path}`);
  return found.default;
}

/** Prefix a site-internal path with the base URL (keeps links working if the site moves to a sub-path). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

/** Map a nav "page" name from site.yaml to its URL. */
export const pageUrl = (page: string) => (page === 'index' ? url('') : url(`${page}/`));

/** The site settings (content/site.yaml). */
export async function getSite() {
  const entry = await getEntry('site', 'main');
  if (!entry) throw new Error('content/site.yaml is missing');
  return entry.data;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Render the tiny inline-Markdown subset used in YAML text fields: [links](url), **bold**, *italic*. */
export function inlineMd(text: string): string {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
}

/**
 * "name@example.com" -> "name [at] example [dot] com". Pages contain only this form, so
 * scrapers that read the HTML don't get the address; src/scripts/site.ts turns it back
 * into a normal clickable address for visitors (see [data-email]).
 */
export const obfuscateEmail = (email: string) => email.replace('@', ' [at] ').replace(/\./g, ' [dot] ');

/** "2026-01-19" -> "19 Jan 2026" */
export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Date -> "Jul 2024" */
export const monthYear = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/** "Jan 2026 - Present" -> "Jan 2026 – Present" (proper dash). */
export const dashes = (s: string) => s.replace(/\s+-\s+/g, ' – ');

/** Bold the site owner's name in an author list. */
export const boldName = (authors: string, name: string) =>
  escapeHtml(authors).replace(escapeHtml(name), `<b>${escapeHtml(name)}</b>`);

export type TalkKind = 'award' | 'spotlight' | 'poster' | 'talk';
export interface Talk { type: string; kind: TalkKind; event: string; place: string; when: string; year: number }

/**
 * Split a talk line written as "Type: Event, Place (Mon YYYY)" into its parts, e.g.
 * "Poster: ICLR MLGenX Workshop, Vienna (May 2024)". The type picks the badge color.
 */
export function parseTalk(line: string): Talk {
  const i = line.indexOf(':');
  const type = i > 0 ? line.slice(0, i).trim() : '';
  let rest = (i > 0 ? line.slice(i + 1) : line).trim();
  const m = rest.match(/\(([A-Z][a-z]{2}) (\d{4})\)\s*$/);
  if (m) rest = rest.slice(0, m.index).trim();
  const j = rest.lastIndexOf(',');
  const kind: TalkKind = /award/i.test(type) ? 'award' : /spotlight/i.test(type) ? 'spotlight' : /poster/i.test(type) ? 'poster' : 'talk';
  return {
    type,
    kind,
    event: j > 0 ? rest.slice(0, j).trim() : rest,
    place: j > 0 ? rest.slice(j + 1).trim() : '',
    when: m ? `${m[1]} ${m[2]}` : '',
    year: m ? Number(m[2]) : 0,
  };
}

/** "2022" or "2022–2023" for a list of talks. */
export function yearRange(talks: Talk[]): string {
  const ys = talks.map((t) => t.year).filter(Boolean);
  if (!ys.length) return '';
  const lo = Math.min(...ys), hi = Math.max(...ys);
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

/** Icon + label for each kind of project link in projects.yaml. */
export const LINK_KINDS: Record<string, [icon: string, label: string]> = {
  paper: ['paper', 'Paper'],
  code: ['code', 'Code'],
  video: ['play', 'Talk video'],
  website: ['globe', 'Website'],
};

/** "PRX Life · 2025" (or "Research project" when a project has neither). */
export const projectMeta = (p: { venue?: string; year?: number }) =>
  [p.venue, p.year].filter(Boolean).join(' · ') || 'Research project';

/** "RAG-ESM: Improving pretrained ..." -> "Improving pretrained ...". */
export const subtitle = (title: string) => {
  const s = title.replace(/^[^:]+:\s*/, '');
  return (s.charAt(0).toUpperCase() + s.slice(1)).replace(/([^.])$/, '$1.');
};

/** "Machine Learning" -> "machine-learning" */
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** "https://www.example.com/x" -> "example.com" */
export const domainOf = (u: string) => new URL(u).hostname.replace(/^www\./, '');
