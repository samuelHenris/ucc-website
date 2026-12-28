import cloudflareAdapter from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";
import { appendFile, cp } from "node:fs/promises";

// Two homes for the same site:
// - GitHub Pages demo (default): https://samuelhenris.github.io/ucc-website/, finished files only.
// - Cloudflare (DEPLOY_TARGET=cloudflare): the real site, at the root of its own address, with the
//   database, the bulletin built live from it, and the admin.
const cloudflare = process.env.DEPLOY_TARGET === "cloudflare";
const file = (path) => new URL(path, import.meta.url).pathname;

// On Cloudflare every page is built live (and kept in the page cache): the service times at the bottom of each one can change.

// The admin exists only on Cloudflare: the demo has no server to protect it.
const admin = {
  name: "ucc-admin",
  hooks: {
    "astro:config:setup": ({ injectRoute, addMiddleware }) => {
      const page = (pattern, name) => injectRoute({ pattern, entrypoint: file(`./src/admin/${name}`), prerender: false });
      page("/admin", "welcome.astro");
      page("/admin/sundays", "sundays.astro");
      page("/admin/login", "login.astro");
      page("/admin/logout", "logout.ts");
      page("/admin/service/[date]", "service.astro");
      page("/admin/preview/[date]", "preview.astro");
      page("/admin/api/service/[date]", "api-service.ts");
      page("/admin/home", "edit-home.astro");
      page("/admin/calendar", "edit-calendar.astro");
      page("/admin/church/[slug]", "edit-church.astro");
      page("/admin/preview/church/[slug]", "preview-church.astro");
      page("/admin/preview/home", "preview-home.astro");
      page("/admin/announcements", "edit-announcements.astro");
      page("/admin/preview/announcements", "preview-announcements.astro");
      page("/admin/senior-pastor", "edit-leadership.astro");
      page("/admin/preview/senior-pastor", "preview-leadership.astro");
      page("/admin/ministries", "edit-ministries.astro");
      page("/admin/preview/ministries", "preview-ministries.astro");
      page("/admin/preview/ministry/[n]", "preview-ministry.astro");
      page("/admin/preview/event/[n]", "preview-event.astro");
      page("/admin/api/content/[key]", "api-content.ts");
      page("/admin/api/photos", "api-photos.ts");
      page("/admin/api/files", "api-files.ts");
      page("/media/[id]/[size]", "media.ts");
      addMiddleware({ order: "pre", entrypoint: file("./src/admin/middleware.ts") });
    },
    "astro:route:setup": ({ route }) => {
      if (route.component.startsWith("src/pages/")) route.prerender = false;
    },
    // The photos in all their sizes (scripts/pictures.mjs), which never change under the same name.
    "astro:build:done": async ({ dir }) => {
      await cp(file("./.pictures"), new URL("pictures/", dir), { recursive: true });
      // What the admin needs to turn every kind of PDF into pictures (src/admin/pdf-pages.ts).
      for (const part of ["wasm", "standard_fonts", "iccs"]) await cp(file(`./node_modules/pdfjs-dist/${part}`), new URL(`pdfjs/${part}/`, dir), { recursive: true });
      await appendFile(new URL("_headers", dir), "\n/pictures/*\n  Cache-Control: public, max-age=31536000, immutable\n");
    },
  },
};

export default defineConfig({
  site: cloudflare ? "https://ucc-website.uccfinland.workers.dev" : "https://samuelhenris.github.io",
  base: cloudflare ? "/" : "/ucc-website",
  outDir: cloudflare ? "dist-cloudflare" : "dist",
  trailingSlash: "always",
  integrations: cloudflare ? [admin] : [],
  // Photo addresses come from src/lib/picture-service.js. Sign-in uses its own sessions in the database.
  image: cloudflare ? { service: { entrypoint: file("./src/lib/picture-service.js") } } : undefined,
  adapter: cloudflare ? cloudflareAdapter({ imageService: "custom", prerenderEnvironment: "node" }) : undefined,
  session: cloudflare ? false : undefined,
  vite: {
    define: { __BUILD__: JSON.stringify(String(Date.now())) },
    resolve: {
      alias: {
        "virtual:bulletins": file(cloudflare ? "./src/server/bulletins-live.ts" : "./src/server/bulletins-static.ts"),
        "virtual:site": file(cloudflare ? "./src/server/site-live.ts" : "./src/server/site-static.ts"),
      },
    },
  },
});
