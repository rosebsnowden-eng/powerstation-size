#!/usr/bin/env node
/**
 * Post-build gate on the generated site (dist/). Runs at the end of
 * scripts/copy-sitemaps.mjs, so the deploy sequence
 *   validate:data -> astro build -> copy-sitemaps
 * cannot publish a page that breaks a site rule.
 *
 * Rules (each one names what to change when it fails):
 *   urls         every route in scripts/url-manifest.txt still resolves (page or redirect)
 *   links        every internal href resolves to a page, asset, or redirect
 *   dashes       no em or en dash in visible text, including text that comes from JSON data
 *   claims       no banned claim phrase in visible text (scripts/copy-rules.mjs)
 *   cpap         a page whose h1 names CPAP, ResMed or AirSense says "not medical advice"
 *   schema       no Review, AggregateRating, MedicalDevice or MedicalWebPage structured data
 *   affiliate    no brand-program or affiliate-network link while meta.affiliate_approved is not true;
 *                Amazon links carry the configured tag; at most 5 Amazon links per page
 *   sources      every guide links to at least 2 outside sources
 *   sitemap      every built page route ending in / is listed in sitemap.xml (the list is hand-maintained in src/pages/sitemap.xml.ts)
 *   calculator   every guide and scenario page links to /calculator/
 *
 * Run alone with: node scripts/check-dist.mjs [distDir]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BANNED_PHRASES } from './copy-rules.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SELF_HOSTS = new Set(['powerstationsize.com', 'www.powerstationsize.com']);
const BRAND_HOSTS = /(?:^|\.)(?:ecoflow|jackery|bluetti|bluettipower|anker|ankersolix|anker-solix)\.[a-z.]+$/i;
const NETWORK_HOSTS = /(?:^|\.)(?:impact\.com|impactradius\.com|sjv\.io|pxf\.io|ojrq\.net|awin1\.com|shareasale\.com|linksynergy\.com|cj\.com|anrdoezrs\.net|tkqlhce\.com|partnerstack\.com|avantlink\.com|flexlinks\.com)$/i;
const TRACKING_PARAM = /^(?:aff|affiliate|ref|irclickid|clickid|sid|ranmid|awc|cjevent|click_id|subid|tag|utm_.+)$/i;
const FORBIDDEN_SCHEMA = new Set(['Review', 'AggregateRating', 'MedicalDevice', 'MedicalWebPage']);
const MAX_AMAZON_LINKS = 5;
const MIN_GUIDE_SOURCES = 2;

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const ENTITIES = { '&quot;': '"', '&#39;': "'", '&apos;': "'", '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
const decode = (s) => s.replace(/&(?:quot|#39|apos|amp|lt|gt|nbsp);/g, (m) => ENTITIES[m]);

export function routeOf(distDir, file) {
  const rel = '/' + relative(distDir, file).split('\\').join('/');
  if (rel.endsWith('/index.html')) return rel.slice(0, -'index.html'.length);
  return rel;
}

function redirectSources(distDir) {
  const f = join(distDir, '_redirects');
  if (!existsSync(f)) return new Set();
  const out = new Set();
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const [from] = t.split(/\s+/);
    if (from.startsWith('/')) out.add(from);
  }
  return out;
}

function resolves(distDir, redirects, path) {
  if (redirects.has(path)) return true;
  const clean = decodeURIComponent(path);
  const base = join(distDir, clean);
  if (clean.endsWith('/')) return existsSync(join(base, 'index.html'));
  if (existsSync(base) && statSync(base).isFile()) return true;
  return existsSync(join(base, 'index.html')) || existsSync(base + '.html');
}

function analyze(html) {
  const schemaTypes = [];
  const withoutScripts = html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, body) => {
    if (/application\/ld\+json/.test(m)) {
      for (const t of body.matchAll(/"@type"\s*:\s*"([^"]+)"/g)) schemaTypes.push(t[1]);
    }
    return ' ';
  });
  const visible = decode(
    withoutScripts
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  );
  const h1 = decode((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '').replace(/<[^>]+>/g, ' '));
  const hrefs = [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)].map((m) => decode(m[1]));
  return { schemaTypes, visible, h1, hrefs };
}

export function checkDist(distDir, { affiliateApproved = false, amazonTag = '', manifest = /** @type {string[]} */ ([]) } = {}) {
  const errors = [];
  const redirects = redirectSources(distDir);
  const pages = walk(distDir).filter((f) => f.endsWith('.html'));

  for (const route of manifest) {
    if (!resolves(distDir, redirects, route)) {
      errors.push(`urls: ${route} is in scripts/url-manifest.txt but no longer resolves. Never change an existing URL. Restore the page, or add a 301 in public/_redirects.`);
    }
  }

  const sitemapFile = join(distDir, 'sitemap.xml');
  const sitemap = existsSync(sitemapFile) ? readFileSync(sitemapFile, 'utf8') : null;

  for (const file of pages) {
    const route = routeOf(distDir, file);
    const { schemaTypes, visible, h1, hrefs } = analyze(readFileSync(file, 'utf8'));
    const at = (msg) => errors.push(`${route}  ${msg}`);

    if (sitemap !== null && route.endsWith('/') && !sitemap.includes(`<loc>https://powerstationsize.com${route}</loc>`)) {
      at('sitemap: page is not listed in sitemap.xml. Add its path to the list in src/pages/sitemap.xml.ts.');
    }

    const dash = visible.match(/.{0,40}[\u2013\u2014].{0,40}/);
    if (dash) at(`dashes: em or en dash in visible text: "${dash[0].trim()}". Use a comma, colon, or period.`);

    for (const { pattern, why } of BANNED_PHRASES) {
      if (pattern.test(visible)) at(`claims: ${why} (${pattern}).`);
    }

    if (/CPAP|ResMed|AirSense/i.test(h1) && !/not medical advice/i.test(visible)) {
      at('cpap: h1 names CPAP or ResMed but the page never says "not medical advice". Add <Disclaimer medical />.');
    }

    for (const t of schemaTypes) {
      if (FORBIDDEN_SCHEMA.has(t)) at(`schema: ${t} structured data implies first-hand testing or a medical device. Remove it.`);
    }

    let amazon = 0;
    let outside = 0;
    for (const href of hrefs) {
      if (href.startsWith('/') && !href.startsWith('//')) {
        const path = href.split('#')[0].split('?')[0];
        if (path && !resolves(distDir, redirects, path)) at(`links: internal link ${href} does not resolve.`);
        continue;
      }
      let url;
      try { url = new URL(href); } catch { continue; }
      if (!/^https?:$/.test(url.protocol)) continue;
      const host = url.hostname.toLowerCase();
      if (SELF_HOSTS.has(host)) continue;
      if (/(?:^|\.)amazon\.[a-z.]+$/.test(host) || host === 'amzn.to') {
        amazon += 1;
        if (!amazonTag || url.searchParams.get('tag') !== amazonTag) at(`affiliate: Amazon link without tag=${amazonTag || '(meta.amazon_tag is empty)'}: ${href}`);
        continue;
      }
      outside += 1;
      if (!affiliateApproved) {
        if (NETWORK_HOSTS.test(host)) at(`affiliate: affiliate network link while meta.affiliate_approved is false: ${href}`);
        if (BRAND_HOSTS.test(host) && [...url.searchParams.keys()].some((k) => TRACKING_PARAM.test(k))) {
          at(`affiliate: brand link with tracking parameters while meta.affiliate_approved is false: ${href}`);
        }
      }
    }
    if (amazon > MAX_AMAZON_LINKS) at(`affiliate: ${amazon} Amazon links, limit is ${MAX_AMAZON_LINKS}.`);

    if (/^\/(?:guides|scenarios)\/[^/]+\/$/.test(route) && !hrefs.some((h) => h.startsWith('/calculator/'))) {
      at('calculator: guide or scenario page never links to /calculator/.');
    }
    if (/^\/guides\/[^/]+\/$/.test(route) && outside < MIN_GUIDE_SOURCES) {
      at(`sources: guide links to ${outside} outside source(s), needs at least ${MIN_GUIDE_SOURCES}. Cite every number to a manufacturer or standards page.`);
    }
  }
  return errors;
}

function main() {
  const distDir = process.argv[2] ?? join(root, 'dist');
  const db = JSON.parse(readFileSync(join(root, 'src', 'data', 'power-stations.json'), 'utf8'));
  const manifestFile = join(root, 'scripts', 'url-manifest.txt');
  const manifest = readFileSync(manifestFile, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const errors = checkDist(distDir, {
    affiliateApproved: db.meta?.affiliate_approved === true,
    amazonTag: db.meta?.amazon_tag ?? '',
    manifest,
  });
  if (errors.length) {
    console.error('Site check FAILED\n');
    for (const e of errors) console.error(`  ${e}`);
    console.error(`\n${errors.length} issue(s).`);
    process.exit(1);
  }
  console.log(`OK  site check passed: ${manifest.length} existing URLs resolve, links, copy, schema, affiliate and source rules hold.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
