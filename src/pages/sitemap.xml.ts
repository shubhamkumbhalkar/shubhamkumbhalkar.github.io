import type { APIRoute } from 'astro';
import { audiencePath, audiences, caseStudies } from '../data';
import type { AudienceSlug } from '../data/types';
import { lastModifiedFor } from '../lib/build-info';

const paths = [
  '/',
  ...audiences.map((item) => audiencePath(item.slug as AudienceSlug)),
  '/work/',
  ...caseStudies.map((study) => `/work/${study.slug}/`),
  '/writing/',
  '/cv/',
];

/** Data files whose edits change each page; drives a per-URL lastmod. */
function sourcesFor(path: string): string[] {
  const shared = ['src/data/profile.json', 'src/layouts/Base.astro'];
  if (path === '/') return [...shared, 'src/data/home.json', 'src/pages/index.astro'];
  if (path.startsWith('/work/')) return [...shared, 'src/data/case-studies.json'];
  if (path === '/writing/') return [...shared, 'src/data/writing.json', 'src/data/publications.json'];
  if (path === '/cv/') return [...shared, 'src/data/experience.json', 'src/pages/cv/index.astro'];
  return [...shared, 'src/data/audiences.json', 'src/data/judging.json', 'src/data/testimonials.json'];
}

export const GET: APIRoute = ({ site }) => {
  const urls = paths
    .map((path) => {
      const loc = new URL(path, site).toString();
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastModifiedFor(sourcesFor(path))}</lastmod>\n  </url>`;
    })
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
