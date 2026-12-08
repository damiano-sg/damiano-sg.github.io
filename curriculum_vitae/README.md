# Curriculum vitae

My two CVs, written in Markdown. The site turns each one into the PDF it links to:

| Markdown | PDF on the site | Page limit |
|---|---|---|
| `cv-full.md` | `docs/Damiano-Sgarbossa-CV.pdf` | 2 |
| `cv-short.md` | `docs/Damiano-Sgarbossa-CV-short.pdf` | 1 |

The PDFs are rebuilt into `public/docs/` by `npm run dev` (again on every save), `npm run build`, and `npm run cv` (PDFs only, no web server). Don't edit or replace the PDFs in `public/docs/` by hand: they are overwritten. To rename a PDF, change a page limit or add another CV, change the list in `astro.config.mjs`.

## Page limits

A CV that is longer than its limit in the normal look is set in a tighter one: slightly smaller text, lines closer together, less space between sections and narrower margins. If even the tightest look doesn't fit, the CV keeps the normal look and simply runs longer, and the build log says so. The log also says how many pages each PDF has and whether it needed the tighter look. The full CV currently needs a tighter look (the first of the two) to fit on two pages, so there is only a little room left in it.

## How the Markdown becomes the PDF

The PDFs share the website's look: the name and section titles are in Literata (the site's font), the text is in Source Sans 3, and the colours are the site's light theme. Paper is A4. Bold, italics, links and line breaks (a `\` at the end of a line) come out as written. On top of that:

| Write | Get |
|---|---|
| `# Name` (first line) | The name, large, in Literata. |
| First paragraph after the name | The contact lines. Links to LinkedIn, GitHub, X/Twitter and Google Scholar get their icon in front. |
| `![…](path)` before the first section | The photo, cropped to a circle, to the right of the header. The path is relative to this folder. |
| Any other paragraph before the first section | The summary, under the contact lines. |
| `## Title` | A section: blue title with a hairline running to the right margin. |
| `left · right` (space, middle dot, space) | One line with `right` in grey, aligned to the right margin: "**Job title** · City", "*Team* · dates". The split is at the last ` · `. |
| A paragraph of such lines | An entry: its first line is a little larger. A plain paragraph right after it is its description. |
| `- item` | A bullet. |
| A section made only of `**Label:** text` lines | The labels in a column on the left, the text next to them (Skills, Open source projects). |
| `<u>text</u>` | Underlined text. |

A few things happen on their own: your name (from the `# ` line) is set in semibold wherever it appears in the body, such as in author lists; `|` separators are drawn in a light grey; short brackets like "(Vienna, 2024)" and short link texts like "link to paper" are never split across two lines; and a CV longer than one page gets your name and the page number at the foot of each page.

Anything else (`###` headings, tables, numbered lists, images inside sections) stops the build with a message naming the file and line.

Fonts, sizes, colours, spacing, margins and paper size are set in `STYLE` at the top of `src/integrations/cv-pdf.mjs`, and the tighter looks in `TIGHTER` just below it.
