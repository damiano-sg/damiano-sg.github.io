// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cvPdf from './src/integrations/cv-pdf.mjs';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Final public address of the site (used for absolute URLs, sitemaps, social cards).
  site: 'https://damiano-sg.github.io',

  integrations: [
    // Builds the CV PDFs from the Markdown in curriculum_vitae/: Markdown file → PDF name and page
    // limit. A CV longer than its limit is set tighter to fit (and runs longer if it still can't).
    cvPdf({
      sourceDir: 'curriculum_vitae',
      outDir: 'public/docs',
      files: {
        'cv-full.md': { pdf: 'Damiano-Sgarbossa-CV.pdf', pages: 2 },
        'cv-short.md': { pdf: 'Damiano-Sgarbossa-CV-short.pdf', pages: 1 },
      },
    }),
    // Writes sitemap-index.xml for search engines (submit it in Google Search Console).
    sitemap({ filter: (page) => !page.includes('/404') }),
  ],
});
