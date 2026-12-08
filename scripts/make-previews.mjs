#!/usr/bin/env node
/**
 * Screenshot the top of every project page (Branded Content and Personal Projects) for the hover previews.
 *
 *   npm run previews            (also runs automatically before `npm run build`)
 *
 * Starts the Astro dev server, opens /<section>/<slug>?preview=1 for each project in
 * src/data/<section>.json at 1440x900 (header and nav hidden by ?preview=1), and saves
 * public/previews/<slug>.jpg at 960x600 (16:10), which is sharp at the preview's display size.
 *
 * If Playwright's browser isn't installed (for example on a hosting provider's build machine),
 * it prints a warning and keeps the existing images instead of failing the build.
 * Pass --strict to make that an error. One-time setup on a new machine:
 *   npx playwright install chromium
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');
const outDir = path.join(root, 'public', 'previews');
const MAX_BYTES = 150 * 1024;

const sections = ['branded-content', 'personal-projects'];
const projects = [];
for (const section of sections) {
  const list = JSON.parse(await readFile(path.join(root, `src/data/${section}.json`), 'utf8'));
  for (const { slug } of list) projects.push({ section, slug });
}

function skip(reason) {
  const msg = `previews: skipped (${reason}). Existing images in public/previews are kept.`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(msg);
  process.exit(0);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  skip('Playwright is not installed');
}

let browser;
try {
  browser = await chromium.launch();
} catch {
  skip('no Playwright browser; run `npx playwright install chromium` once to enable');
}

const { dev } = await import('astro');
const server = await dev({ root, logLevel: 'error', server: { port: 4399, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.address.port}`;

// Scale a 1440x900 PNG down to a 960x600 JPEG using a canvas in a scratch page.
const shrinkPage = await browser.newPage();
async function shrink(png) {
  const dataUrl = await shrinkPage.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 600 });
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, 960, 600);
    return canvas.toDataURL('image/jpeg', 0.72);
  }, `data:image/png;base64,${png.toString('base64')}`);
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

let failed = 0;
try {
  await mkdir(outDir, { recursive: true });
  // Capture at 1440x900 at normal scale, then shrink to 960x600. (Capturing at a scale other than 1
  // squashes third-party embeds such as Instagram's, so the shrinking is done separately.)
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });

  for (const { section, slug } of projects) {
    const file = path.join(outDir, `${slug}.jpg`);
    try {
      // Not 'networkidle': embedded players (YouTube, TikTok) can keep the network busy indefinitely.
      const res = await page.goto(`${base}/${section}/${slug}?preview=1`, { waitUntil: 'load' });
      if (!res || !res.ok()) throw new Error(`HTTP ${res?.status()}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(4000); // let any embed above the fold draw its thumbnail
      const png = await page.screenshot({ type: 'png' });
      await writeFile(file, await shrink(png));
      const { size } = await stat(file);
      const kb = Math.round(size / 1024);
      console.log(`✓ previews/${slug}.jpg  ${kb} KB${size > MAX_BYTES ? '  (over 150 KB budget)' : ''}`);
    } catch (err) {
      failed++;
      console.error(`✗ ${slug}: ${err.message}`);
    }
  }
} finally {
  await browser.close();
  await server.stop();
}

if (failed) process.exit(1);
