// Cloudflare: photo addresses. Every size is made beforehand (scripts/pictures.mjs), or in the browser for photos
// the church adds, so pages built live need no resizing.
import { baseService } from "astro/assets";
import pictures from "../data/pictures.json";
import { pickWidth, uploadWidths } from "./picture-widths";

export default {
  validateOptions: baseService.validateOptions,
  getHTMLAttributes: baseService.getHTMLAttributes,
  getSrcSet: baseService.getSrcSet,
  getURL(options) {
    const { src } = options;
    if (typeof src === "string") return src;
    const wanted = options.width ?? src.width;
    if (src.src.startsWith("/media/")) return `${src.src}${pickWidth(uploadWidths(src.width), wanted)}/`;
    const name = src.src.split("/").pop().split(".")[0];
    const p = pictures[name];
    if (!p) throw new Error(`No ready-made sizes for "${name}": is it in src/assets/photos or src/assets/maps?`);
    return `/pictures/${name}.${p.hash}-${pickWidth(p.widths, wanted)}.webp`;
  },
};
