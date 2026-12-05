# 07 - Operations

## Weekly review

Record four numbers every week: pages published, indexation rate (Search Console), organic sessions (GA4), commissions.

## Deployment

Cloudflare Pages Direct Upload project `powerstationsize` (production branch `main`), preview https://powerstationsize.pages.dev/.

```bash
npm ci && npm run validate:data && npx astro build && node scripts/copy-sitemaps.mjs
npx wrangler pages deploy dist --project-name=powerstationsize --branch=main --commit-dirty=true
```

`copy-sitemaps.mjs` also runs `scripts/check-dist.mjs`, so a failing site rule stops a deploy. Check the apex, `www`, and the unique deployment URL after each upload.

Custom domains `powerstationsize.com` and `www` are attached (proxied CNAMEs to `powerstationsize.pages.dev`). Do not recreate DNS for a content deploy; the deployment token may lack DNS-write. Email: Cloudflare Email Routing, `hello@powerstationsize.com` to the operator's inbox, receive only. Keep Scrape Shield off so the address is readable in page source.

## Price and specification refresh

Manufacturer list prices move, and a stale price is the most likely way an accurate page becomes an
inaccurate one.

- Prices are stored with a `price_updated` date. The data gate warns when any price is more than 30
  days old.
- Refresh prices monthly by opening each `source_url` and reading the current figure. Update
  `price_usd_list` and `price_updated` together.
- Refresh more often around major sale periods, which is when list prices and sale prices diverge
  most and when the risk of publishing a misleading number is highest.
- Availability changes faster than price. A model that goes out of stock or is discontinued should
  have its `availability` field updated in the same pass, because recommending an unavailable unit
  wastes the reader's time and ours.

## Handling a specification error

A wrong number is the most serious failure this site can produce. The procedure:

1. Confirm the error against the manufacturer page named in `source_url`. If the manufacturer
   changed the specification, the record is stale rather than wrong.
2. Correct the record and update `verified_at`.
3. Leave a note in the record's `notes` field describing what changed and when, so a future reader
   can see the correction rather than wondering why a number moved.
4. If the error was published and someone reported it, reply to them. A correction notice on the
   page is not required, but an acknowledgement to the person who found it is what keeps people
   reporting instead of leaving.

## Re-verification cadence

| Cadence | Action |
|---|---|
| Monthly | Refresh prices and availability for every record. |
| Quarterly | Re-read the full specification table for every record, not just the price. Manufacturers revise capacity and output figures without changing the model name, and an unannounced revision is exactly the case the source URL exists to catch. |
| On report | Immediately, whenever a reader disputes a figure. |

## Monitoring for silent breakage

Two failure modes do not announce themselves:

- **Broken source URLs.** A manufacturer retires a product page and the source link 404s. Nothing on
  the site breaks visually, but the traceability the whole project rests on is gone. A periodic link
  check on `source_url` values is the fix.
- **Sitemap drift.** Adding pages without resubmitting the sitemap means pages sit unindexed and the
  indexation number reads as a content problem when it is a plumbing problem.

## What to do when traffic is flat

At 90 days, evaluate against the stop conditions in `05-content-and-seo.md`, not against how the
work feels. The specific trap is responding to a flat quarter by publishing more pages faster, when
the likely cause is either that the pages are not good enough to index or that the niche thesis is
wrong. Publishing more of the same answers neither question.

