/** Turns the pages of a PDF into pictures, here in the browser. Loaded only when someone adds a PDF. */
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { MAX_PAGES } from "../lib/links";

GlobalWorkerOptions.workerSrc = worker;
/** Sharp on a phone, also when zoomed in. */
const WIDTH = 1400, TALLEST = 4200;

export interface PagePicture { blob: Blob; width: number; height: number }

/** No pictures for a PDF with more than MAX_PAGES pages: it opens as a file instead. */
export async function pdfPages(file: File, progress: (page: number, of: number) => void): Promise<PagePicture[]> {
  const task = getDocument({ data: await file.arrayBuffer(), wasmUrl: "/pdfjs/wasm/", standardFontDataUrl: "/pdfjs/standard_fonts/", iccUrl: "/pdfjs/iccs/" });
  try {
    const pdf = await task.promise.catch((e: Error) => {
      throw new Error(e.name === "PasswordException" ? "This PDF has a password. Save a copy without one and try again." : "This PDF can’t be opened. Save it as a PDF again and try once more.");
    });
    if (pdf.numPages > MAX_PAGES) return [];
    const out: PagePicture[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      progress(n, pdf.numPages);
      const page = await pdf.getPage(n), full = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(WIDTH / full.width, TALLEST / full.height) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport, background: "#fff" }).promise;
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
      if (!blob) throw new Error("This PDF is too large for this browser. Save a smaller copy and try again.");
      out.push({ blob, width: canvas.width, height: canvas.height });
      page.cleanup(); canvas.width = canvas.height = 0;
    }
    return out;
  } finally { void task.destroy(); }
}
