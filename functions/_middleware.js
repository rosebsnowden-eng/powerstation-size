import { stripTrackingSearch } from './strip-tracking.js';

export async function onRequest(context) {
  const stripped = stripTrackingSearch(context.request.url);
  if (stripped) {
    return Response.redirect(stripped.toString(), 301);
  }
  return context.next();
}
