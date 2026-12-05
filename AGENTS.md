# Agent rules

Before a PR: `npm test` and `npm ci && npm run validate:data && npx astro build && node scripts/copy-sitemaps.mjs` pass. Their errors name the fix. Do not edit a check to make it pass.

Judgment rules the checks cannot catch:

- Every figure comes from a manufacturer or standards page you opened for this task. Cite it inline with a link, the document name, and the date read. Transcribe, never convert units or borrow a figure from a sibling model. If the source does not state it, leave it out (null in data).
- Never imply first-hand testing or measurement. Wattages in `devices.ts` marked `estimated` are labelled as estimates.
- X-Boost, Power Lifting and SurgePad are resistive boost, not inverter surge. Never say a station clears a motor or compressor start on a `peak_is_surge: false` figure. Pages compute with `src/lib/calculate.ts` (`runtimeFor`, `matchStations`) and never redo its arithmetic.
- CPAP and other therapy content: never recommend shortening therapy, running a machine until it fails, or changing humidifier settings. Missing inrush data is not proof of no surge. Make no safety promise about a night of therapy.
- Electrical content: no wiring or backfeed instructions, no "whole-home" claim without the transfer-switch requirement.
- No price tracking, price alerts, or marketplace price feeds. No new paid service or subscription.
- Brand-program affiliate links stay off until the operator says a program approved the site. Do not flip `meta.affiliate_approved` yourself.
- Do not write broad "best of" roundups. A page needs one original table or calculation, and states which limit binds before it names a model. No page sets built from estimated wattages.
- Design stays restrained: one accent colour, tokens in `src/styles/global.css`, no decorative imagery, hover and active motion only.
