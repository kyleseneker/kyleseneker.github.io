import assert from 'node:assert/strict';
import { appendFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import config from '../astro.config.mjs';
import { songs } from '../src/data/stations.ts';
import { findChrome } from './chrome.mjs';

export async function checkSite(page, expected = process.env.SITE_RELEASE) {
  const release = () => page.evaluate(() => document.querySelector('meta[name="site-release"]')?.content);
  const actual = await release();
  assert.ok(actual, 'The homepage has no release marker. Check the Pages deployment and cache.');
  if (expected) assert.equal(actual, expected, 'Pages is serving a different build');
  assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), new URL('/', config.site).href);
  assert.equal(await page.getAttribute('meta[property="og:image"]', 'content'), new URL('/og.png', config.site).href);
  const robots = await page.request.get('/robots.txt', { timeout: 10000, maxRedirects: 0 });
  assert.equal(robots.status(), 200, '/robots.txt');
  assert.ok((await robots.text()).split('\n').includes(`Sitemap: ${config.site}/sitemap-index.xml`), 'Wrong sitemap in robots.txt');
  const sitemap = await page.request.get('/sitemap-index.xml', { timeout: 10000, maxRedirects: 0 });
  assert.equal(sitemap.status(), 200, '/sitemap-index.xml');
  assert.ok((await sitemap.text()).includes(`<loc>${config.site}/sitemap-0.xml</loc>`), 'Wrong site in sitemap index');
  await page.locator('#den').evaluate(image => image.decode());
  await page.click('[data-go=homelab]');
  await page.waitForSelector('#office[data-room=homelab] #shop');
  await page.locator('#shop').evaluate(image => image.decode());
  await page.click('[data-go=studio]');
  await page.click('.latest');
  await page.waitForSelector('#reading-title');
  await page.keyboard.press('Escape');

  for (const [path, selector] of [
    ['/about/', 'main .view'],
    ['/projects/', 'main .project-sheet'],
    ['/writing/', 'main .posts a[data-essay]'],
    ['/resume/', 'main a[download]'],
  ]) {
    await page.click(`.site-header:visible a[href="${path}"]`);
    await page.waitForSelector(selector);
    assert.equal(await release(), actual, `Mixed releases at ${path}`);
  }

  const pdf = await page.request.get('/resume.pdf', { timeout: 10000, maxRedirects: 0 });
  assert.equal(pdf.status(), 200, '/resume.pdf');
  assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');
  for (const [path, type] of [
    ['/og.png', /^image\/png$/],
    [songs[0].url, /^audio\/(mpeg|mp3)$/],
    // The homelab docs and apt page load these.
    ['/shared/site.css', /^text\/css$/],
    ['/shared/mkdocs.css', /^text\/css$/],
    ['/shared/fonts/space-grotesk-latin-wght-normal.woff2', /^font\/woff2$/],
  ]) {
    const asset = await page.request.head(path, { timeout: 10000, maxRedirects: 0 });
    assert.equal(asset.status(), 200, path);
    assert.match(asset.headers()['content-type']?.split(';')[0] ?? '', type, path);
  }
  return actual;
}

async function live(browser) {
  const page = await browser.newPage({ baseURL: config.site, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(12000);
  const origin = new URL(config.site).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  try {
    const response = await page.goto('/');
    assert.equal(response.status(), 200, response.url());
    const actual = await checkSite(page);
    assert.deepEqual(errors, []);
    console.log('Verified office, lab, notebook, main pages, PDF, preview, radio and shared styles for', actual);
    if (process.env.GITHUB_STEP_SUMMARY && process.env.SITE_RELEASE) {
      await appendFile(process.env.GITHUB_STEP_SUMMARY, `Verified [the public site](${origin}/) at release \`${actual}\`.\n`);
    }
  } finally {
    await page.close();
  }
}

if (import.meta.main) {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--mute-audio'] });
  // Check the same URLs as visitors. A Pages edge may still have the old HTML cached.
  const deadline = Date.now() + (process.env.GITHUB_ACTIONS ? 630000 : 0);
  try {
    for (;;) {
      try {
        await live(browser);
        break;
      } catch (error) {
        if (Date.now() >= deadline) throw error;
        console.warn(error.message, 'Retrying in 30 seconds.');
        await wait(30000);
      }
    }
  } finally {
    await browser.close();
  }
}
