/** Shared helpers for people in content.about.leadership. */

/** "Valtteri Kärkkäinen" -> "valtteri-karkkainen". */
export const personSlug = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

/** What stays the same about someone when their name changes. The site's first people are known by the name they started with. */
export const personId = (p: { id?: string; name: string }) => p.id ?? personSlug(p.name);

/** The end of their bio card's address: the name, or the id for names without Latin letters. */
export const bioKey = (p: { id?: string; name: string }) => personSlug(p.name) || personId(p);

/** "Sunkyung Sommarberg" -> "SS", for people without a photo. */
export const initials = (name: string) => name.split(/\s+/).map((w) => [...w][0] ?? "").join("").slice(0, 2);

/** The part of a portrait that stays in view when it is cropped. */
export const faceStyle = (p: { focus?: string }) => (p.focus ? `object-position:${p.focus}` : undefined);

/** The link that opens someone's bio card on the Senior Pastor page. */
export const bioPath = (p: { id?: string; name: string }) => `/senior-pastor/#bio-${bioKey(p)}`;
