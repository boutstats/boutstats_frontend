/**
 * Isolated synthetic catalog UI is off unless the public demo flag is set.
 * Next.js inlines NEXT_PUBLIC_* values at `next build` / `next dev` start.
 * Changing the flag later requires a rebuild or a restart of the dev server.
 */
export function isSyntheticCatalogUiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BOUTSTATS_SYNTHETIC_CATALOG_UI === "1";
}
