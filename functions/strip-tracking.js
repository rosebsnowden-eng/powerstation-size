/** Query keys that mint duplicate URLs. Calculator state lives in the hash, not search. */
export const TRACKING_KEYS = ['ref'];

/** Return a URL with tracking search keys removed, or null if the href is already clean. */
export function stripTrackingSearch(href) {
  const next = new URL(href);
  let changed = false;
  for (const key of TRACKING_KEYS) {
    if (!next.searchParams.has(key)) continue;
    next.searchParams.delete(key);
    changed = true;
  }
  return changed ? next : null;
}
