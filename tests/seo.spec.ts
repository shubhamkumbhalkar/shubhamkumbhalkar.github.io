import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { caseStudyPaths } from './pages';

async function graph(page: Page): Promise<Record<string, unknown>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  return (JSON.parse(raw ?? '{}')['@graph'] ?? []) as Record<string, unknown>[];
}

const byType = (items: Record<string, unknown>[], type: string) => items.filter((item) => item['@type'] === type);

test('home is the ProfilePage for the Person, inside a named WebSite', async ({ page }) => {
  await page.goto('/');
  const items = await graph(page);
  const [person] = byType(items, 'Person');
  const [profilePage] = byType(items, 'ProfilePage');
  const [website] = byType(items, 'WebSite');
  expect(person.name).toBe('Shubham Kumbhalkar');
  expect(person.givenName).toBe('Shubham');
  expect(person.familyName).toBe('Kumbhalkar');
  expect((person.sameAs as string[]).length).toBeGreaterThanOrEqual(6);
  expect((person.image as { url: string }).url).toMatch(/headshot\.jpg$/);
  expect(profilePage.mainEntity).toEqual({ '@id': person['@id'] });
  expect(website.name).toBe('Shubham Kumbhalkar');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'profile');
  await expect(page.locator('h1')).toHaveText('Shubham Kumbhalkar');
  await expect(page).toHaveTitle(/^Shubham Kumbhalkar/);
});

test('home has a real bio, not just links', async ({ page }) => {
  await page.goto('/');
  const words = (await page.locator('#about').innerText()).split(/\s+/).length;
  expect(words).toBeGreaterThan(80);
});

test('case studies are Articles by the Person with breadcrumbs', async ({ page }) => {
  for (const path of caseStudyPaths) {
    await page.goto(path);
    const items = await graph(page);
    const [article] = byType(items, 'Article');
    const [crumbs] = byType(items, 'BreadcrumbList');
    expect(article.author).toEqual({ '@id': 'https://shubhamkumbhalkar.github.io/#person' });
    expect((crumbs.itemListElement as unknown[]).length).toBe(3);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  }
});

test('off-site article markup appears only on /writing/', async ({ page }) => {
  for (const path of ['/', '/for/editors/', '/for/engineers/', '/for/hiring/']) {
    await page.goto(path);
    expect(byType(await graph(page), 'ScholarlyArticle')).toHaveLength(0);
  }
  await page.goto('/writing/');
  expect(byType(await graph(page), 'ScholarlyArticle').length).toBeGreaterThan(0);
});

test('sitemap lists every page with a lastmod date', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>/g)].length;
  const lastmods = [...xml.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)].length;
  expect(locs).toBeGreaterThan(5);
  expect(lastmods).toBe(locs);
  expect(xml).not.toContain('<priority>');
});

test('verification tags render only when a token is set', async ({ page }) => {
  const site = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
  await page.goto('/');
  await expect(page.locator('meta[name="google-site-verification"]')).toHaveCount(site.verification.google ? 1 : 0);
});

test('phone header fits on one row', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const height = await page.locator('.site-header').evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeLessThan(80);
});
