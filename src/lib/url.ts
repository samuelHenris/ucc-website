/** Prefix a site path with the deployment base (e.g. "/ucc-website/"). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, "");
  return `${base}/${path.replace(/^\/+/, "")}`;
}

/** A link that may be external (left as is) or a site path (given the base). */
export function href(path: string): string {
  return /^(https?:|mailto:|tel:)/.test(path) ? path : url(path);
}
