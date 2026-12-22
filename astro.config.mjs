import cloudflareAdapter from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

// Two homes for the same site:
// - GitHub Pages demo (default): https://samuelhenris.github.io/ucc-website/, finished files only.
// - Cloudflare (DEPLOY_TARGET=cloudflare): the real site, at the root of its own address, with the
//   database, the bulletin built live from it, and the admin.
const cloudflare = process.env.DEPLOY_TARGET === "cloudflare";
const file = (path) => new URL(path, import.meta.url).pathname;

// The admin exists only on Cloudflare: the demo has no server to protect it.
const admin = {
  name: "ucc-admin",
  hooks: {
    "astro:config:setup": ({ injectRoute, addMiddleware }) => {
      const page = (pattern, name) => injectRoute({ pattern, entrypoint: file(`./src/admin/${name}`), prerender: false });
      page("/admin", "home.astro");
      page("/admin/login", "login.astro");
      page("/admin/logout", "logout.ts");
      page("/admin/service/[date]", "service.astro");
      page("/admin/preview/[date]", "preview.astro");
      page("/admin/api/service/[date]", "api-service.ts");
      addMiddleware({ order: "pre", entrypoint: file("./src/admin/middleware.ts") });
    },
    "astro:route:setup": ({ route }) => {
      if (route.component.startsWith("src/pages/bulletin/")) route.prerender = false;
    },
  },
};

export default defineConfig({
  site: cloudflare ? "https://ucc-website.uccfinland.workers.dev" : "https://samuelhenris.github.io",
  base: cloudflare ? "/" : "/ucc-website",
  outDir: cloudflare ? "dist-cloudflare" : "dist",
  trailingSlash: "always",
  integrations: cloudflare ? [admin] : [],
  // 'compile': photos are resized while building. Sign-in uses its own sessions in the database.
  adapter: cloudflare ? cloudflareAdapter({ imageService: "compile", prerenderEnvironment: "node" }) : undefined,
  session: cloudflare ? false : undefined,
  vite: {
    resolve: { alias: { "virtual:bulletins": file(cloudflare ? "./src/server/bulletins-live.ts" : "./src/server/bulletins-static.ts") } },
  },
});
