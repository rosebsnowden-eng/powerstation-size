import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDist } from '../scripts/check-dist.mjs';
import { devices } from '../src/data/devices.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function page(dist: string, route: string, body: string, head = '') {
  const dir = join(dist, route);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), `<html><head>${head}</head><body>${body}</body></html>`);
}
const OUT = '<a href="/calculator/">calc</a>' + '<a href="https://example.org/a">a</a><a href="https://example.org/b">b</a>';
type Opts = { affiliateApproved: boolean; amazonTag: string; manifest: string[] };
const OPTS: Opts = { affiliateApproved: false, amazonTag: 'site-20', manifest: [] };

function run(build: (dist: string) => void, opts: Partial<Opts> = {}) {
  const dist = mkdtempSync(join(tmpdir(), 'dist-'));
  mkdirSync(join(dist, 'calculator'), { recursive: true });
  writeFileSync(join(dist, 'calculator', 'index.html'), '<h1>Calc</h1>');
  page(dist, 'guides/ok/', `<h1>Fine</h1><p>Plain.</p>${OUT}`);
  build(dist);
  return checkDist(dist, { ...OPTS, ...opts });
}
const has = (errors: string[], rule: string) => errors.some((e) => e.includes(`${rule}:`));

test('site check passes a clean page set', () => {
  assert.deepEqual(run(() => {}), []);
});
test('a removed URL from the manifest fails, a redirect keeps it alive', () => {
  assert.ok(has(run(() => {}, { manifest: ['/guides/gone/'] }), 'urls'));
  assert.deepEqual(run((d) => writeFileSync(join(d, '_redirects'), '/guides/gone/ /guides/ok/ 301\n'), { manifest: ['/guides/gone/'] }), []);
});
test('a dead internal link fails', () => {
  assert.ok(has(run((d) => page(d, 'about/', '<h1>About</h1><a href="/nope/">x</a>')), 'links'));
});
test('em and en dashes in visible text fail, in a script they do not', () => {
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><p>one \u2014 two</p>')), 'dashes'));
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><p>5\u201310 W</p>')), 'dashes'));
  assert.deepEqual(run((d) => page(d, 'about/', '<h1>A</h1><script>var a = "\u2014";</script>')), []);
});
test('first-person test claims fail', () => {
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><p>We tested it overnight.</p>')), 'claims'));
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><p>Our testing shows 8 hours.</p>')), 'claims'));
  assert.deepEqual(run((d) => page(d, 'about/', '<h1>A</h1><p>Estimated, not tested.</p>')), []);
});
test('a CPAP page without the medical notice fails', () => {
  assert.ok(has(run((d) => page(d, 'cpap/', '<h1>CPAP backup</h1><p>Runs 8 h.</p>')), 'cpap'));
  assert.deepEqual(run((d) => page(d, 'cpap/', '<h1>CPAP backup</h1><p>Not medical advice.</p>')), []);
});
test('review and medical device structured data fail', () => {
  for (const t of ['Review', 'AggregateRating', 'MedicalDevice']) {
    const ld = `<script type="application/ld+json">{"@type":"${t}"}</script>`;
    assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1>', ld)), 'schema'), t);
  }
});
test('brand affiliate links fail until approval, Amazon links need the tag and a cap', () => {
  const brand = '<a href="https://www.ecoflow.com/us/delta-2?aff=123">x</a>';
  assert.ok(has(run((d) => page(d, 'about/', `<h1>A</h1>${brand}`)), 'affiliate'));
  assert.deepEqual(run((d) => page(d, 'about/', `<h1>A</h1>${brand}`), { affiliateApproved: true }), []);
  assert.deepEqual(run((d) => page(d, 'about/', '<h1>A</h1><a href="https://www.ecoflow.com/us/delta-2">spec</a>')), []);
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><a href="https://www.impact.com/x">x</a>')), 'affiliate'));
  assert.ok(has(run((d) => page(d, 'about/', '<h1>A</h1><a href="https://www.amazon.com/s?k=x">x</a>')), 'affiliate'));
  const six = Array.from({ length: 6 }, (_, i) => `<a href="https://www.amazon.com/s?k=${i}&tag=site-20">x</a>`).join('');
  assert.ok(run((d) => page(d, 'about/', `<h1>A</h1>${six}`)).some((e: string) => e.includes('limit is 5')));
});
test('a built page missing from sitemap.xml fails', () => {
  const listed = (d: string) => writeFileSync(join(d, 'sitemap.xml'), '<urlset><url><loc>https://powerstationsize.com/guides/ok/</loc></url><url><loc>https://powerstationsize.com/calculator/</loc></url></urlset>');
  assert.deepEqual(run(listed), []);
  assert.ok(has(run((d) => { listed(d); page(d, 'guides/new-one/', `<h1>New</h1><a href="/calculator/">c</a>${OUT}`); }), 'sitemap'));
});
test('a guide that never links to the calculator fails', () => {
  assert.ok(has(run((d) => page(d, 'guides/nocalc/', `<h1>X</h1>${OUT.replace('<a href="/calculator/">calc</a>', '')}`)), 'calculator'));
});
test('a guide with fewer than two outside sources fails', () => {
  assert.ok(has(run((d) => page(d, 'guides/thin/', '<h1>Thin</h1><a href="https://example.org/a">a</a>')), 'sources'));
});

test('no price-history or price-alert dependency', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const banned = names.filter((n) => /keepa|camelcamelcamel|price|pricing|alert/i.test(n));
  assert.deepEqual(banned, [], 'Price tracking is out of scope (docs removed; see AGENTS.md). Remove these dependencies.');
});
test('astro.config site and src/data/site.ts url are identical', () => {
  const cfg = readFileSync(join(root, 'astro.config.mjs'), 'utf8').match(/site:\s*'([^']+)'/)?.[1];
  const siteTs = readFileSync(join(root, 'src', 'data', 'site.ts'), 'utf8').match(/url:\s*'([^']+)'/)?.[1];
  assert.equal(cfg, siteTs);
});
test('CPAP rows stay separate and compressor loads carry a startup surge', () => {
  const cpap = devices.filter((d) => d.group === 'medical');
  assert.ok(cpap.length >= 3, 'CPAP with and without a heated humidifier must be separate device rows');
  assert.equal(new Set(cpap.map((d) => d.typical_w)).size > 1, true, 'CPAP rows must not collapse to one wattage');
  for (const d of devices.filter((x) => /fridge|freezer|pump|compressor/i.test(x.id))) {
    assert.notEqual(d.surge_w, null, `${d.id} has a compressor or motor and needs surge_w`);
  }
});
test('official and standards device sources carry a URL', () => {
  for (const d of devices) {
    if (d.source_type !== 'estimated') assert.ok(d.source_url, `${d.id} is ${d.source_type} and needs source_url`);
  }
});
test('no scroll listeners or scroll animation libraries in src', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((e) => {
    const f = join(dir, e);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });
  for (const f of walk(join(root, 'src')).filter((p) => /\.(astro|ts|css)$/.test(p))) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /addEventListener\(\s*['"]scroll['"]|scroll-timeline|animation-timeline/, `${f}: motion is hover and active only`);
  }
});
