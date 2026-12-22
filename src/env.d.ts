/// <reference types="astro/client" />
declare namespace App {
  interface Locals { adminEmail?: string }
}
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
/** bulletins-live.ts on Cloudflare, bulletins-static.ts for the demo (astro.config.mjs). */
declare module "virtual:bulletins" {
  export const loadWeeks: () => Promise<import("./lib/bulletin-weeks").Week[]>;
  export const loadServices: (date: string) => Promise<import("./content/schema").Bulletin[]>;
}
