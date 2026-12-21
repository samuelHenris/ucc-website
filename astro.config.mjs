import { defineConfig } from "astro/config";

// Two homes for the same site:
// - GitHub Pages demo (default): https://samuelhenris.github.io/ucc-website/
// - Cloudflare (DEPLOY_TARGET=cloudflare): its own address, so the site sits at the root.
const cloudflare = process.env.DEPLOY_TARGET === "cloudflare";

export default defineConfig({
  site: cloudflare ? "https://ucc-website.agricola-website.workers.dev" : "https://samuelhenris.github.io",
  base: cloudflare ? "/" : "/ucc-website",
  outDir: cloudflare ? "dist-cloudflare" : "dist",
  trailingSlash: "always",
});
