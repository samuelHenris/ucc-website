/** Shared helpers for people in content.about.leadership. */

/** "Valtteri Kärkkäinen" -> "valtteri-karkkainen": used for bio card ids and links. */
export const personSlug = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

/** "Sunkyung Sommarberg" -> "SS", for people without a photo. */
export const initials = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2);

/** The link that opens someone's bio card on the Senior Pastor page. */
export const bioPath = (name: string) => `/senior-pastor/#bio-${personSlug(name)}`;
