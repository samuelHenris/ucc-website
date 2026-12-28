/** The links and files under an event or a notice: a page of the site, another website, or a PDF the church added. */

export const MAX_LINKS = 5;
export const MAX_PDF = 10_000_000;
/** A longer PDF gets no pictures and opens as a file. */
export const MAX_PAGES = 20;
export interface SiteLink { label: string; href: string; /** Of a PDF, in bytes. */ size?: number | undefined; /** Width and height of each page's picture: the PDF then unfolds on the page. */ pages?: [number, number][] | undefined }

const FILE = /^\/media\/(pdf-[a-z0-9]{12})\/[a-z0-9-]{1,60}\/$/;
/** The id of a PDF the church added; undefined for any other link. */
export const fileIdOf = (href: string) => FILE.exec(href)?.[1];

/** The pictures of a PDF's pages. "_" never comes in the name at the end of its own address. */
export const pagePictures = (l: SiteLink) => { const id = fileIdOf(l.href); return id ? (l.pages ?? []).map(([width, height], i) => ({ src: `/media/${id}/_${i + 1}/`, width, height })) : []; };
export const unfolds = (l: SiteLink) => pagePictures(l).length > 0;

/** A page of the site, or a full web address. */
export const goodLink = (s: string) => /^\/(?![/\\])\S*$/.test(s) || /^https:\/\/[^\s/]+\.[^\s]+$/.test(s);

/** What people paste, made into a full address: "https://" twice, "www.x.fi" without it, or Spotify's own "spotify:playlist:…". */
export function tidyLink(s: string): string {
  const t = s.trim().replace(/^https:\/\/(?=https?:\/\/)/, "");
  const spotify = /^(?:https:\/\/)?spotify:(playlist|album|track|artist|episode|show):(\w+)$/.exec(t);
  if (spotify) return `https://open.spotify.com/${spotify[1]}/${spotify[2]}`;
  return /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}([/?#]\S*)?$/i.test(t) ? `https://${t}` : t;
}

export const sizeText = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1).replace(".0", "")} MB`);
/** What is behind a link, so nobody leaves the site by surprise: "PDF" (it opens to read, so no size or talk of downloading), "Spotify", "example.com". */
export function linkNote(l: SiteLink): string {
  if (fileIdOf(l.href)) return "PDF";
  if (!l.href.startsWith("https://")) return "";
  const host = l.href.slice(8).split(/[/?#]/)[0]!.replace(/^www\./, "");
  return /(^|\.)spotify\.com$/.test(host) ? "Spotify" : host;
}
