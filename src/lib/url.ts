/**
 * Prefix a site path with the base path the site is served from.
 * Locally the base is "/", so paths are unchanged. On GitHub Pages the site lives under
 * /<repo-name>/, so "/media/x.jpg" becomes "/websiteportfolio/media/x.jpg".
 * External links (https://…) and in-page anchors (#main) pass through untouched.
 */
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBase<T extends string | null | undefined>(path: T): T {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path;
  return `${base}${path}` as T;
}

/** The current page's path without the base, e.g. "/about" (used for the active menu item). */
export function pathWithoutBase(pathname: string): string {
  const p = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return p.replace(/\/$/, '') || '/';
}
