// Builds the CV PDFs from the Markdown files in curriculum_vitae/.
//
// Runs every time Astro starts (`npm run dev`, `npm run build`, `npm run cv`) and writes the PDFs
// into public/docs/, where the site links to them. During `npm run dev` the PDFs are rebuilt each
// time a CV file (or the photo it uses) is saved. The Markdown conventions this understands are
// described in curriculum_vitae/README.md; the look of the PDF is set by STYLE below, and TIGHTER
// holds the tighter looks used to keep a CV within its page limit.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openSync } from 'fontkit';
import { fromMarkdown } from 'mdast-util-from-markdown';
import pdfmake from 'pdfmake';
import sharp from 'sharp';
import { ICONS } from '../lib/icons.ts';

// --- look of the PDF ---------------------------------------------------------------------------
// Sizes are in points (72 pt = 1 inch). The colours are the website's light theme
// (src/styles/theme.css), so the CV and the site look like one family.
const STYLE = {
  pageSize: 'A4', // or 'LETTER'
  margins: [46, 38, 46, 40], // left, top, right, bottom
  color: {
    ink: '#0f1b2d', // name, titles, labels
    body: '#2c3645', // running text
    muted: '#5c6878', // places, dates, page numbers
    faint: '#9aa5b4', // the "|" separators
    rule: '#cfd8e3', // hairlines
    accent: '#1d5ea8', // section titles, icons, bullets, links
  },
  size: { name: 26, contacts: 9.5, summary: 10.5, section: 12.5, title: 10.5, text: 10, meta: 9.5, footer: 8 },
  lineHeight: 1.28,
  space: { section: 13, afterSection: 6, entry: 7, item: 1.5 },
  bulletIndent: 12, // bullet text, from the left margin
  photoSize: 104, // diameter of the round photo
  labelColumn: 92, // widest label column (longer labels wrap) in sections made of "**Label:** text" lines
};

// Tighter versions of the look, for a CV longer than its page limit (`pages` in astro.config.mjs).
// They are tried in this order and the first one that fits is used. Each lists only what it changes
// in STYLE. If none fits, the CV keeps the normal look and runs past the limit.
const TIGHTER = [
  {
    margins: [43, 35, 43, 38],
    size: { summary: 10.25, title: 10.25, text: 9.75, meta: 9.25 },
    lineHeight: 1.25,
    space: { section: 11.5, afterSection: 5.5, entry: 6, item: 1.25 },
  },
  {
    margins: [40, 30, 40, 36],
    size: { summary: 10, title: 10, text: 9.5, meta: 9 },
    lineHeight: 1.2,
    space: { section: 10, afterSection: 5, entry: 5, item: 1 },
  },
];

/** STYLE with one of the TIGHTER changes applied. */
const tighter = (change) => ({
  ...STYLE,
  ...change,
  size: { ...STYLE.size, ...change.size },
  space: { ...STYLE.space, ...change.space },
});

// Icons put in front of header links, picked by the link's address (drawings from src/lib/icons.ts).
const LINK_ICONS = [
  [/linkedin\.com/, 'linkedin'],
  [/github\.com/, 'github'],
  [/(^|\.|\/)(x|twitter)\.com/, 'x'],
  [/scholar\.google\./, 'scholar'],
];

/** The separator that splits a line into a left part and a right-aligned part. */
const COLUMN_SEPARATOR = ' · ';

// No ligatures: the PDF library maps "ff", "fi", … wrongly in the text layer, so copying the text
// (or a recruiter's CV parser) would read "diffusion" as "difusion".
const NO_LIGATURES = { liga: false };

// --- fonts -------------------------------------------------------------------------------------
// Body: Source Sans 3 (Adobe), with Semibold as its bold. Name and section titles: Literata, the
// website's font.
const require = createRequire(import.meta.url);
const sans = (file) => path.join(path.dirname(require.resolve('source-sans/package.json')), 'TTF', file);
const literata = (weight) => require.resolve(`@fontsource/literata/files/literata-latin-${weight}-normal.woff`);
const FONTS = {
  Sans: {
    normal: sans('SourceSans3-Regular.ttf'),
    bold: sans('SourceSans3-Semibold.ttf'),
    italics: sans('SourceSans3-It.ttf'),
    bolditalics: sans('SourceSans3-SemiboldIt.ttf'),
  },
  Heading: { normal: literata(600), bold: literata(700), italics: literata(600), bolditalics: literata(700) },
};
const FONT_FILES = new Set(Object.values(FONTS).flatMap((f) => Object.values(f)));

pdfmake.setFonts(FONTS);
pdfmake.setUrlAccessPolicy(() => false); // never download anything
pdfmake.setLocalAccessPolicy((file) => FONT_FILES.has(file)); // read only the font files

const fontCache = new Map();
const font = (file) => fontCache.get(file) ?? fontCache.set(file, openSync(file)).get(file);

/** Width of a string in points, as the PDF will set it. */
function textWidth(text, file, size) {
  const f = font(file);
  return (f.layout(text, NO_LIGATURES).advanceWidth / f.unitsPerEm) * size;
}

/** Distance from the top of a line to its baseline (pdfmake centres the font in the line box). */
function baseline(file, size, lineHeight) {
  const f = font(file);
  return (f.ascent / f.unitsPerEm) * size + (size * lineHeight - ((f.ascent - f.descent) / f.unitsPerEm) * size) / 2;
}

// --- Markdown → PDF ------------------------------------------------------------------------------

/**
 * Writes the PDF for one CV Markdown file. With a page limit, a CV that is longer than that in the
 * normal look is set in the first TIGHTER look that fits.
 * @param {{ pages?: number }} [options] pages: the page limit
 * @returns {Promise<{ deps: Set<string>, pages: number, tightened: boolean }>} deps: the files the
 *   PDF was made from (the Markdown and any image), for watching; pages: the PDF's page count.
 */
export async function writeCvPdf(markdownFile, pdfFile, { pages: limit } = {}) {
  const markdown = readFileSync(markdownFile, 'utf8');
  let chosen;
  for (const style of limit ? [STYLE, ...TIGHTER.map(tighter)] : [STYLE]) {
    const result = await renderCv(markdown, markdownFile, style);
    chosen ??= result; // the normal look, kept if no look fits
    if (!limit || result.pages <= limit) {
      chosen = result;
      break;
    }
  }
  mkdirSync(path.dirname(pdfFile), { recursive: true });
  writeFileSync(pdfFile, chosen.pdf);
  return { deps: chosen.deps, pages: chosen.pages, tightened: chosen.style !== STYLE };
}

/** Lays out the CV in one look: the PDF's bytes and its page count. */
async function renderCv(markdown, file, style) {
  const { doc, deps } = await cvDocument(markdown, file, style);
  let pages = 1;
  const footer = doc.footer;
  doc.footer = (page, count) => {
    pages = count; // pdfmake tells only the footer how many pages there are
    return footer(page, count);
  };
  const pdf = Buffer.from(await pdfmake.createPdf(doc).getBuffer());
  return { pdf, pages, deps, style };
}

/** Turns CV Markdown into a pdfmake document definition, in the given look (STYLE by default). */
export async function cvDocument(markdown, file, style = STYLE) {
  const [left, , right, bottom] = style.margins;
  const pageWidth = { LETTER: 612, A4: 595.28 }[style.pageSize];
  if (!pageWidth) throw new Error(`cv-pdf: unknown pageSize "${style.pageSize}", use "A4" or "LETTER"`);

  const nodes = fromMarkdown(markdown).children;
  const firstSection = nodes.findIndex((n) => n.type === 'heading' && n.depth === 2);
  const header = firstSection === -1 ? nodes : nodes.slice(0, firstSection);
  const name = plainText(header.find((n) => n.type === 'heading' && n.depth === 1));
  const ctx = {
    file,
    name,
    width: pageWidth - left - right,
    images: {},
    deps: new Set([path.resolve(file)]),
    linkColor: style.color.accent,
    style,
  };

  const content = [await headerBlock(header, ctx)];
  let section = null;
  for (const node of firstSection === -1 ? [] : nodes.slice(firstSection)) {
    if (node.type === 'heading' && node.depth === 2) {
      section = { heading: node, nodes: [] };
      content.push(section);
    } else {
      section.nodes.push(node);
    }
  }
  for (let i = 1; i < content.length; i++) content[i] = sectionBlock(content[i], ctx);

  return {
    doc: {
      pageSize: style.pageSize,
      pageMargins: style.margins,
      info: { title: `${name} – Curriculum Vitae`, author: name, subject: 'Curriculum Vitae' },
      defaultStyle: {
        font: 'Sans',
        fontSize: style.size.text,
        lineHeight: style.lineHeight,
        lineHeightMode: 'css',
        color: style.color.body,
        fontFeatures: NO_LIGATURES,
      },
      // Name and page number at the foot of every page, when there is more than one. The line sits
      // 24 pt above the paper's edge, whatever the bottom margin.
      footer: (page, pages) =>
        pages < 2
          ? null
          : {
              columns: [{ text: `${name} · Curriculum Vitae` }, { text: `${page} / ${pages}`, alignment: 'right' }],
              fontSize: style.size.footer,
              color: style.color.muted,
              margin: [left, Math.max(0, bottom - 24), right, 0],
            },
      images: ctx.images,
      content,
    },
    deps: ctx.deps,
  };
}

// --- header ------------------------------------------------------------------------------------

/** Name, contact lines, optional summary and round photo: everything before the first "## " section. */
async function headerBlock(nodes, ctx) {
  const headerCtx = { ...ctx, linkColor: undefined, name: undefined };
  let name;
  let photo;
  let contacts;
  const summary = [];
  for (const node of nodes) {
    if (node.type === 'heading' && node.depth === 1) name = node;
    else if (node.type === 'paragraph' && isImageOnly(node)) photo = node.children.find((c) => c.type === 'image');
    else if (node.type === 'paragraph' && !contacts) contacts = node;
    else if (node.type === 'paragraph') summary.push(node);
    else fail(ctx, node, `${describe(node)} is not supported before the first "## " section`);
  }
  if (!name) throw new Error(`${ctx.file}: the CV must start with the name as a "# " heading`);

  const stack = [
    {
      text: inlines(name.children, headerCtx),
      font: 'Heading',
      fontSize: ctx.style.size.name,
      color: ctx.style.color.ink,
      lineHeight: 1.1,
      characterSpacing: 0.2,
      margin: [0, 0, 0, 6],
    },
    ...(contacts ? splitLines(contacts.children).map((line) => contactLine(line, headerCtx)) : []),
    ...summary.map((p) => ({
      text: inlines(p.children, headerCtx),
      fontSize: ctx.style.size.summary,
      margin: [0, 9, 0, 0],
    })),
  ];
  if (!photo) return { stack, margin: [0, 0, 0, 2] };

  const photoFile = path.resolve(path.dirname(ctx.file), decodeURIComponent(photo.url));
  ctx.images.photo = await roundPhoto(photoFile, ctx.style.photoSize);
  ctx.deps.add(photoFile);
  return {
    columnGap: 0,
    columns: [
      { width: '*', stack },
      { width: 22, text: '' },
      { width: ctx.style.photoSize, image: 'photo', margin: [0, 2, 0, 0] },
    ],
    margin: [0, 0, 0, 2],
  };
}

/** The photo, cropped to a circle (like the portrait on the website), at about 300 dpi. */
async function roundPhoto(file, diameter) {
  const px = Math.round((diameter / 72) * 300);
  const mask = Buffer.from(`<svg width="${px}" height="${px}"><circle cx="${px / 2}" cy="${px / 2}" r="${px / 2}"/></svg>`);
  return sharp(readFileSync(file))
    .resize(px, px, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/** One contact line; links to known sites get their icon in front. */
function contactLine(line, ctx) {
  const segments = [];
  let current = [];
  for (const node of line) {
    const icon = node.type === 'link' ? LINK_ICONS.find(([re]) => re.test(node.url))?.[1] : undefined;
    if (icon) {
      if (current.length) segments.push({ nodes: current });
      segments.push({ icon });
      current = [];
    }
    current.push(node);
  }
  if (current.length) segments.push({ nodes: current });

  // A row of columns: text and icons side by side, then stretchy space.
  const size = ctx.style.size.contacts;
  const iconSize = size * 0.85;
  const iconTop = baseline(FONTS.Sans.normal, size, ctx.style.lineHeight) - iconSize * 0.9;
  const gap = (width) => ({ width, text: '' });
  return {
    fontSize: size,
    margin: [0, 0, 0, 1.5],
    columnGap: 0,
    columns: [
      ...segments.flatMap((s, i) =>
        s.icon
          ? [
              ...(i === 0 ? [] : [gap(size * 0.35)]),
              {
                width: iconSize,
                height: iconSize,
                svg: ICONS[s.icon].replaceAll('currentColor', ctx.style.color.accent),
                margin: [0, iconTop, 0, 0],
              },
              gap(size * 0.35),
            ]
          : [{ width: 'auto', noWrap: true, text: trimInlines(inlines(s.nodes, ctx)) }],
      ),
      gap('*'),
    ],
  };
}

// --- sections ----------------------------------------------------------------------------------

/** A "## " section: title with a hairline running to the right margin, then its entries. */
function sectionBlock({ heading, nodes }, ctx) {
  const title = plainText(heading);
  const size = ctx.style.size.section;
  const lineHeight = 1.25;
  const f = font(FONTS.Heading.normal);
  const xMiddle = baseline(FONTS.Heading.normal, size, lineHeight) - ((f.xHeight / f.unitsPerEm) * size) / 2;
  const titleBlock = {
    stack: [
      { text: title, font: 'Heading', fontSize: size, color: ctx.style.color.accent, lineHeight },
      {
        canvas: [
          {
            type: 'line',
            x1: textWidth(title, FONTS.Heading.normal, size) + 9,
            x2: ctx.width,
            y1: 0,
            y2: 0,
            lineWidth: 0.6,
            lineColor: ctx.style.color.rule,
          },
        ],
        relativePosition: { x: 0, y: xMiddle - size * lineHeight },
      },
    ],
    margin: [0, ctx.style.space.section, 0, ctx.style.space.afterSection],
  };

  // A section made only of "**Label:** text" lines (skills, projects) shows the labels in a column.
  const rows = nodes.map((n) => (n.type === 'paragraph' ? labelRows(n) : null));
  const blocks = rows.length && rows.every(Boolean) ? labelBlocks(rows.flat(), ctx) : entryBlocks(nodes, ctx);
  // Page breaks fall only between blocks, and never between the section title and its first block.
  return { stack: [{ stack: [titleBlock, ...blocks.slice(0, 1)], unbreakable: true }, ...blocks.slice(1)] };
}

/** A section's content, each paragraph grouped with what belongs to it (its bullets, or its description). */
function entryBlocks(nodes, ctx) {
  const groups = [];
  for (const node of nodes) {
    const last = groups.at(-1);
    if (node.type === 'paragraph') {
      if (isEntry(node)) groups.push({ entry: true, blocks: [entryBlock(node, ctx)] });
      else if (last?.entry && last.blocks.length === 1) last.blocks.push(descriptionBlock(node, ctx));
      else groups.push({ entry: false, blocks: [textBlock(node, ctx)] });
    } else if (node.type === 'list') {
      if (last) last.blocks.push(listBlock(node, ctx));
      else groups.push({ entry: false, blocks: [listBlock(node, ctx)] });
    } else {
      fail(ctx, node, `${describe(node)} is not supported in a section`);
    }
  }

  return groups.map((g, i) => ({
    stack: g.blocks,
    unbreakable: true,
    margin: [0, i === 0 ? 0 : ctx.style.space.entry, 0, 0],
  }));
}

/** A paragraph whose lines are "left · right" rows: the title lines of a job, degree, … */
function entryBlock(paragraph, ctx) {
  return {
    stack: splitLines(paragraph.children).map((line, i) => {
      const size = i === 0 ? ctx.style.size.title : ctx.style.size.text;
      const color = i === 0 ? ctx.style.color.ink : ctx.style.color.body;
      const row = splitRow(line);
      if (!row) return { text: inlines(line, ctx), fontSize: size, color };
      const { lineHeight } = ctx.style;
      const lift = baseline(FONTS.Sans.normal, size, lineHeight) - baseline(FONTS.Sans.normal, ctx.style.size.meta, lineHeight);
      return {
        columnGap: 12,
        columns: [
          { width: '*', text: inlines(row.left, ctx), fontSize: size, color },
          {
            width: 'auto',
            text: inlines(row.right, ctx),
            fontSize: ctx.style.size.meta,
            color: ctx.style.color.muted,
            alignment: 'right',
            margin: [0, lift, 0, 0],
          },
        ],
      };
    }),
  };
}

function descriptionBlock(paragraph, ctx) {
  return { text: inlines(paragraph.children, ctx), margin: [0, 2.5, 0, 0] };
}

function textBlock(paragraph, ctx) {
  return { text: inlines(paragraph.children, ctx) };
}

function listBlock(list, ctx) {
  if (list.ordered) fail(ctx, list, 'numbered lists are not supported, use "- " bullets');
  return {
    stack: list.children.map((item) => {
      const text = [];
      for (const child of item.children) {
        if (child.type !== 'paragraph') fail(ctx, child, `${describe(child)} is not supported inside a bullet`);
        if (text.length) text.push({ text: '\n' });
        text.push(...inlines(child.children, ctx));
      }
      return {
        columnGap: 0,
        margin: [0, ctx.style.space.item, 0, 0],
        columns: [
          { width: ctx.style.bulletIndent, text: '•', color: ctx.style.color.accent, margin: [2, 0, 0, 0] },
          { width: '*', text },
        ],
      };
    }),
    margin: [0, 1.5, 0, 0],
  };
}

/** "**Label:** text" lines of a paragraph as {label, value} rows, or null if not all lines are like that. */
function labelRows(paragraph) {
  const rows = [];
  for (const line of splitLines(paragraph.children)) {
    const [first, ...rest] = line;
    const label = first?.type === 'strong' ? plainText(first).trim() : '';
    if (!label.endsWith(':')) return null;
    rows.push({ label: label.slice(0, -1), value: trimNodes(rest) });
  }
  return rows.length ? rows : null;
}

/** Label rows, one block each: the label (wrapped if long) in a column on the left, its text beside it. */
function labelBlocks(rows, ctx) {
  const widest = Math.max(...rows.map((r) => textWidth(r.label, FONTS.Sans.bold, ctx.style.size.text)));
  const width = Math.min(ctx.style.labelColumn, Math.ceil(widest));
  return rows.map((r, i) => ({
    columnGap: 12,
    columns: [
      { width, text: r.label, bold: true, color: ctx.style.color.ink },
      { width: '*', text: inlines(r.value, ctx) },
    ],
    unbreakable: true,
    margin: [0, i === 0 ? 0 : 4, 0, 0],
  }));
}

// --- inline text -------------------------------------------------------------------------------

/** Markdown inline nodes → pdfmake text runs (bold, italics, links, <u>underline</u>). */
function inlines(nodes, ctx, style = {}) {
  const out = [];
  let extra = {};
  for (const node of nodes) {
    const s = { ...style, ...extra };
    switch (node.type) {
      case 'text':
        out.push(...textRuns(node.value.replace(/[ \t]*\n[ \t]*/g, ' '), s, ctx));
        break;
      case 'strong':
        out.push(...inlines(node.children, ctx, { ...s, bold: true }));
        break;
      case 'emphasis':
        out.push(...inlines(node.children, ctx, { ...s, italics: true }));
        break;
      case 'link':
        out.push(...inlines(node.children, ctx, { ...s, link: node.url, ...(ctx.linkColor && { color: ctx.linkColor }) }));
        break;
      case 'inlineCode':
        out.push({ ...s, text: node.value });
        break;
      case 'break':
        out.push({ ...s, text: '\n' });
        break;
      case 'html':
        if (/^<u>$/i.test(node.value)) extra = { ...extra, decoration: 'underline' };
        else if (/^<\/u>$/i.test(node.value)) delete (extra = { ...extra }).decoration;
        else fail(ctx, node, `HTML "${node.value}" is not supported (only <u>…</u> for underlining)`);
        break;
      default:
        fail(ctx, node, `${describe(node)} is not supported here`);
    }
  }
  return out;
}

/**
 * Plain text → runs, with a few typographic touches: " | " separators in a light colour, the CV
 * owner's name in semibold (in author lists), and short brackets like "(Vienna, 2024)" and short
 * link texts like "link to paper" kept on one line.
 */
function textRuns(text, style, ctx) {
  const nbsp = (s) => s.replaceAll(' ', ' ');
  const glued = style.link && text.length <= 30 ? nbsp(text) : text.replace(/\([^()]{1,24}\)/g, nbsp);
  const name = ctx.name ? escapeRegExp(ctx.name) : '(?!)';
  return glued
    .split(new RegExp(`( \\| |${name})`))
    .filter((part) => part)
    .map((part) => {
      if (part === ' | ') return { ...style, text: part, color: ctx.style.color.faint };
      if (part === ctx.name) return { ...style, text: part, bold: true };
      return { ...style, text: part };
    });
}

/** Splits a paragraph's inline nodes into lines at hard line breaks (a "\" at the end of a line). */
function splitLines(nodes) {
  const lines = [[]];
  for (const node of nodes) {
    if (node.type === 'break') lines.push([]);
    else lines.at(-1).push(node);
  }
  return lines.filter((line) => line.length);
}

/** Splits a line at its last " · " into the left part and the right-aligned part. */
function splitRow(line) {
  for (let i = line.length - 1; i >= 0; i--) {
    const node = line[i];
    const at = node.type === 'text' ? node.value.lastIndexOf(COLUMN_SEPARATOR) : -1;
    if (at === -1) continue;
    return {
      left: trimNodes([...line.slice(0, i), { ...node, value: node.value.slice(0, at) }]),
      right: trimNodes([{ ...node, value: node.value.slice(at + COLUMN_SEPARATOR.length) }, ...line.slice(i + 1)]),
    };
  }
  return null;
}

/** Drops the spaces at both ends of a run of inline nodes. */
function trimNodes(nodes) {
  const out = nodes.map((n) => ({ ...n }));
  if (out[0]?.type === 'text') out[0].value = out[0].value.trimStart();
  if (out.at(-1)?.type === 'text') out.at(-1).value = out.at(-1).value.trimEnd();
  return out.filter((n) => n.type !== 'text' || n.value);
}

const isEntry = (paragraph) => splitLines(paragraph.children).some((line) => splitRow(line));

const isImageOnly = (paragraph) =>
  paragraph.children.some((c) => c.type === 'image') &&
  paragraph.children.every((c) => c.type === 'image' || (c.type === 'text' && !c.value.trim()));

function trimInlines(runs) {
  const out = runs.map((r) => ({ ...r }));
  if (out.length) out[0].text = out[0].text.trimStart();
  if (out.length) out.at(-1).text = out.at(-1).text.trimEnd();
  return out;
}

function plainText(node) {
  if (!node) return '';
  if ('value' in node) return node.value;
  return (node.children ?? []).map(plainText).join('');
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const describe = (node) =>
  node.type === 'heading' ? `a "${'#'.repeat(node.depth)} " heading` : `Markdown of type "${node.type}"`;

function fail(ctx, node, message) {
  throw new Error(`${ctx.file}:${node.position?.start.line ?? '?'}: ${message}`);
}

// --- Astro integration ---------------------------------------------------------------------------

/**
 * @param {{ sourceDir: string, outDir: string, files: Record<string, string | { pdf: string, pages?: number }> }} options
 *   files maps each Markdown file in sourceDir to the PDF written to outDir: its name, or
 *   { pdf, pages } to also give the CV a page limit (see TIGHTER).
 */
export default function cvPdf({ sourceDir, outDir, files }) {
  let root;
  let watcher; // the dev server's file watcher, once it runs
  const watched = new Map(); // file the PDFs depend on → Markdown files that use it

  async function build(logger, only) {
    for (const [markdown, target] of Object.entries(files)) {
      const { pdf, pages: limit } = typeof target === 'string' ? { pdf: target } : target;
      const source = path.resolve(root, sourceDir, markdown);
      if (only && !only.has(source)) continue;
      watched.set(source, new Set([...(watched.get(source) ?? []), source])); // watched even if broken
      const { deps, pages, tightened } = await writeCvPdf(source, path.resolve(root, outDir, pdf), { pages: limit });
      for (const dep of deps) watched.set(dep, new Set([...(watched.get(dep) ?? []), source]));
      watcher?.add([...deps]);
      const done = `${path.join(sourceDir, markdown)} → ${path.join(outDir, pdf)}, ${pages} page${pages === 1 ? '' : 's'}`;
      if (limit && pages > limit) {
        logger.warn(`${done}: longer than its limit of ${limit} even in the tighter look. Shorten it, or raise "pages" in astro.config.mjs`);
      } else {
        logger.info(tightened ? `${done} (tighter look, to fit)` : done);
      }
    }
  }

  return {
    name: 'cv-pdf',
    hooks: {
      'astro:config:setup': async ({ config, command, logger }) => {
        root = fileURLToPath(config.root);
        if (command !== 'preview') await build(logger);
      },
      'astro:server:setup': ({ server, logger }) => {
        watcher = server.watcher;
        watcher.add([...watched.keys()]);
        const rebuild = async (file) => {
          const affected = watched.get(path.resolve(file));
          if (!affected) return;
          try {
            await build(logger, affected);
          } catch (error) {
            logger.error(String(error.message ?? error));
          }
        };
        watcher.on('change', rebuild);
        watcher.on('add', rebuild); // editors that save by replacing the file
      },
    },
  };
}
