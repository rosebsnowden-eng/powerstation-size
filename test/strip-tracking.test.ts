import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stripTrackingSearch } from '../functions/strip-tracking.js';

test('301 target drops ref and keeps the path', () => {
  const next = stripTrackingSearch('https://powerstationsize.com/?ref=xinquji');
  assert.equal(next?.href, 'https://powerstationsize.com/');
});

test('keeps calculator hash and other query keys', () => {
  const next = stripTrackingSearch(
    'https://powerstationsize.com/calculator/?ref=xinquji&keep=1#calculator?load=fridge',
  );
  assert.equal(
    next?.href,
    'https://powerstationsize.com/calculator/?keep=1#calculator?load=fridge',
  );
});

test('leaves clean URLs alone', () => {
  assert.equal(stripTrackingSearch('https://powerstationsize.com/'), null);
  assert.equal(stripTrackingSearch('https://powerstationsize.com/guides/surge-vs-boost/'), null);
});

test('robots.txt disallows Cloudflare email-protection paths', () => {
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.match(robots, /^Disallow: \/cdn-cgi\//m);
});
