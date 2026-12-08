# damiano-sg.github.io

Personal academic website of Damiano Sgarbossa, built with [Astro](https://astro.build) and published on GitHub Pages.

All text and settings live in plain files under `content/`. You can update the site without touching any code.

## Preview locally

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install        # once, after cloning
npm run dev        # live preview at http://localhost:4321, reloads as you edit
```

Before publishing, you can check the exact production build:

```sh
npm run build      # writes the finished site to dist/
npm run preview    # serves dist/ at http://localhost:4321
```

If you made a mistake in a content file (a typo in an image path, a missing field), `npm run dev` and `npm run build` stop with a message that names the file and the problem.

## Update the content

| What | File |
|---|---|
| Name, tagline, emails, social links, homepage buttons, "at a glance" facts | `content/site.yaml` |
| "About me" text | `content/prose/about.md` |
| "Other interests" text | `content/prose/interests.md` |
| News timeline | `content/news.yaml` |
| Projects and publications | `content/projects.yaml` |
| CV overview (experience, education, awards, talks) | `content/cv.yaml` |
| Useful resources | `content/resources.yaml` |
| Photo mosaic | `content/gallery.yaml` |
| Full and short CV (the PDFs are built from these) | `curriculum_vitae/` |
| Images | `assets/img/` |

The YAML files contain comments explaining each field. Text fields accept simple Markdown: `[link text](https://...)` and `**bold**`.

### Common tasks

- **Add a news item:** add a `- date: … / text: …` entry to `content/news.yaml`. The order doesn't matter, because the site sorts news by date. `news_visible` in `site.yaml` sets how many show before "Show all".
- **Add a project:** copy an existing entry in `content/projects.yaml` and put its figure in `assets/img/projects/`. Projects appear in the order of the file. Set `selected: true` to also show it on the homepage. That needs a small `thumb` image, or the `figure` is used.
- **Add a talk:** add a line to `talks` in `content/cv.yaml` (and to the project's `highlights`), written as `Type: Event, Place (Mon YYYY)`. The badge color follows the type: "award", "spotlight", "poster", anything else is a talk.
- **Add or reorder photos:** put the photo in `assets/img/gallery/` and add a line to `content/gallery.yaml`. `size: large` makes it a big 2×2 tile, `wide` a double-width one.
- **Update the CV PDFs:** edit `curriculum_vitae/cv-full.md` or `cv-short.md`. `npm run dev` and `npm run build` turn them into the PDFs in `public/docs/` (`npm run cv` does only that). `curriculum_vitae/README.md` explains how the Markdown is laid out in the PDF. Don't put CV PDFs in `public/docs/` by hand: they are overwritten.
- **Switch the defense video to YouTube:** after uploading, put the video id (the part after `watch?v=`) in `defense_video.youtube_id` in `site.yaml`.

Images are resized and converted to WebP automatically at build time. Use the largest original you have.

## Customize the look

- **Colors and font:** `src/styles/theme.css` is the single place for colors (light and dark mode), the font, text size and content width.
- **Homepage sections:** reorder or remove lines under `homepage_sections` in `site.yaml`. The available sections are `hero`, `about`, `selected_projects`, `defense_video`, `news` and `gallery`.
- **Navigation:** the `nav` list in `site.yaml`.
- **Homepage buttons:** `hero_links` in `site.yaml`.
- **Section headings** like "Selected projects" are in the components under `src/components/sections/`.
- **Page layouts and styles:** `src/pages/` holds the pages. `src/styles/` holds one stylesheet per page plus `global.css`.

To use a different font, install it from [Fontsource](https://fontsource.org), for example `npm install @fontsource-variable/inter`. Then replace the two Literata `@import` lines at the top of `src/styles/global.css` and update `--font` in `theme.css`.

## Publish

Every push to the `main` branch rebuilds the site and publishes it to https://damiano-sg.github.io. This is set up in `.github/workflows/deploy.yml`, and takes about a minute. You can follow the progress in the repository's **Actions** tab.

## Project layout

```
content/          all text and settings (edit these)
curriculum_vitae/ the CVs in Markdown (turned into the PDFs at build time)
assets/img/       images (optimized at build time)
public/           files served as-is (generated CV PDFs, favicon)
src/pages/        one file per page
src/components/   homepage sections and small building blocks
src/layouts/      shared page shell (header, menu, footer)
src/styles/       theme.css (colors, font) + page stylesheets
src/scripts/      menu, light/dark switch, photo viewer, filters
src/integrations/ cv-pdf.mjs: turns curriculum_vitae/ into the CV PDFs
```

Credits: banner illustration from [RCSB PDB-101](https://pdb101.rcsb.org/), CC BY 4.0.
