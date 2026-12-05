#!/usr/bin/env node
/**
 * Cloudflare Pages can strip .xml. Copy an extensionless twin so /sitemap
 * still returns the urlset if that happens.
 */
import { appendFileSync, copyFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const src = join(dist, 'sitemap.xml');
if (!existsSync(src)) {
  console.error('missing dist/sitemap.xml');
  process.exit(1);
}
copyFileSync(src, join(dist, 'sitemap'));
copyFileSync(src, join(dist, 'sitemap-index.xml'));
copyFileSync(src, join(dist, 'sitemap-index'));
copyFileSync(src, join(dist, 'sitemap-0.xml'));
copyFileSync(src, join(dist, 'sitemap-0'));
console.log('copied sitemap aliases over the old Astro index files');

/**
 * Hashed /_astro files 404 after the next build changes the hash.
 * Point known retired names at the files this build actually emitted.
 * Skip a name when it is the current file, so the rule is not a self-redirect.
 */
const retiredAssets = [
  'Base.ClgxraW6.css',
  'Base.Ch7jr7jV.css',
  'Base.OMxznuEQ.css',
  'Calculator.astro_astro_type_script_index_0_lang.F50Ozuzd.js',
  'Calculator.astro_astro_type_script_index_0_lang.CyyYJpxc.js',
];
const astroFiles = readdirSync(join(dist, '_astro'));
function currentAsset(prefix, ext) {
  const matches = astroFiles.filter((name) => name.startsWith(prefix) && name.endsWith(ext));
  if (matches.length !== 1) {
    console.error(`expected one ${prefix}*${ext} in dist/_astro, found ${matches.join(', ') || 'none'}`);
    process.exit(1);
  }
  return matches[0];
}
const currentCss = currentAsset('Base.', '.css');
const currentJs = currentAsset('Calculator.astro_astro_type_script_index_0_lang.', '.js');
const assetRedirects = retiredAssets.flatMap((name) => {
  const target = name.endsWith('.css') ? currentCss : currentJs;
  if (name === target) return [];
  return [`/_astro/${name} /_astro/${target} 301`];
});
const redirectsFile = join(dist, '_redirects');
const already = readFileSync(redirectsFile, 'utf8');
const missing = assetRedirects.filter((line) => !already.includes(line));
if (missing.length) {
  appendFileSync(redirectsFile, `\n${missing.join('\n')}\n`);
  console.log(`added ${missing.length} retired asset redirects`);
}

const redirects = readFileSync(join(dist, '_redirects'), 'utf8');
for (const line of redirects.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const parts = trimmed.split(/\s+/);
  if (parts.length < 2 || !parts[1].startsWith('/')) continue;
  const target = join(dist, parts[1].slice(1));
  if (!existsSync(target)) {
    console.error(`redirect target missing from dist: ${parts[1]}`);
    process.exit(1);
  }
}
console.log('redirect targets exist in dist');

const gate = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'check-dist.mjs'), dist], { stdio: 'inherit' });
if (gate.status !== 0) process.exit(gate.status ?? 1);
