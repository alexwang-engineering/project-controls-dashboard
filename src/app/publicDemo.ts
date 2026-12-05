/**
 * True only in the public demo build (built with VITE_PUBLIC_DEMO=true and
 * published to GitHub Pages). The product build never offers sample data: a new
 * installation starts empty and stays empty until the user imports their files.
 */
export const isPublicDemoBuild = import.meta.env.VITE_PUBLIC_DEMO === "true";

/** Router basename from Vite's base path ("/" for the product, "/<repo>/" on Pages). */
export const routerBasename =
  import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
