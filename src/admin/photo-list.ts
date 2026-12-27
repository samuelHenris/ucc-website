import { getImage } from "astro:assets";
import { uploadWidths } from "../lib/picture-widths";
import { baseSite } from "../lib/site";
import type { Db } from "../server/db";
import { listPhotos } from "../server/photos";

// Portraits of the staff are only for the Senior Pastor page (first there) and the welcome team on the church pages (last).
const PEOPLE = ["shaun", "daniel", "miriam", "sean"];
/** Every photo that can be chosen: the church's own first. */
export async function photoList(db: Db, people: "first" | "last" | false = false) {
  const added = await listPhotos(db);
  const own = await Promise.all(Object.entries(baseSite.media).filter(([id]) => people || !PEOPLE.includes(id)).sort(([a], [b]) => (Number(PEOPLE.includes(b)) - Number(PEOPLE.includes(a))) * (people === "last" ? -1 : 1)).map(async ([id, m]) => ({ id, alt: m.alt, thumb: (await getImage({ src: m.src, width: 480 })).src })));
  return [...added.map((p) => ({ id: p.id, alt: p.alt, thumb: `/media/${p.id}/${uploadWidths(p.width)[0]}/` })), ...own];
}
