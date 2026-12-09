/** Prefix a site path with the deployment base (e.g. "/ucc-website/"). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, "");
  return `${base}/${path.replace(/^\/+/, "")}`;
}
