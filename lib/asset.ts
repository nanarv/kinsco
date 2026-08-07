// Prefixes a root-relative asset path (e.g. "/mascot.png") with the site's basePath,
// so plain <img> src and CSS background-image references resolve correctly whether
// the site is served at "/" (local dev) or "/kinsco" (GitHub Pages project site).
export function asset(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
  return `${base}${path}`;
}
