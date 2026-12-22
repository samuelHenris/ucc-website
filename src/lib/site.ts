/** The site's words and photos for a page: the project's own, with what the church has published on top. */
import { media as baseMedia, type Credit } from "../content/media";
import type { MediaId, SiteContent } from "../content/schema";
import { content as baseContent } from "../content/site";
import type { ImageMetadata } from "astro";

export type Media = Record<MediaId, { src: ImageMetadata; alt: string; credit?: Credit }>;
export interface Site { content: SiteContent; media: Media }
export const baseSite: Site = { content: baseContent, media: baseMedia };

export { withServiceTimes } from "./site-times";

/** Read once per page view (kept in Astro.locals). Pages built ahead of time use the project's own words. */
export async function loadSite(astro: { locals: App.Locals; isPrerendered: boolean }): Promise<Site> {
  if (astro.locals.site) return astro.locals.site;
  if (astro.isPrerendered) return baseSite;
  const { loadLiveSite } = await import("virtual:site");
  return (astro.locals.site = await loadLiveSite());
}
