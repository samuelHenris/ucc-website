import type { Db } from "./db";

export interface Photo { id: string; alt: string; width: number; height: number }
export const listPhotos = async (db: Db) => (await db.prepare("SELECT id, alt, width, height FROM photos ORDER BY created_at DESC").all<Photo>()).results;
export const addPhoto = (db: Db, p: Photo, now = new Date()) =>
  db.prepare("INSERT INTO photos (id, alt, width, height, created_at) VALUES (?, ?, ?, ?, ?)").bind(p.id, p.alt, p.width, p.height, now.toISOString()).run();
/** The first bytes of every JPEG. */
export const isJpeg = (b: Uint8Array) => b.length > 1000 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
