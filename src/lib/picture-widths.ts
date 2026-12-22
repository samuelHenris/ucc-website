/** Sizes made of each photo in the project (scripts/pictures.mjs) and of each photo the church adds (in the browser). */
export const WIDTHS = [160, 320, 480, 640, 900, 1200, 1600, 1920, 2400];
const UPLOAD = [320, 900, 1600, 2400];
export const uploadWidths = (original: number) => {
  const top = Math.min(original, 2400);
  return [...UPLOAD.filter((w) => w < top), top];
};
export const pickWidth = (widths: number[], wanted: number) => widths.find((w) => w >= wanted) ?? widths.at(-1)!;
