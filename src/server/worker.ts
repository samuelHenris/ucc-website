/** The Worker: the site, and the clean-up that runs every night (wrangler.jsonc, triggers). */
import server from "@astrojs/cloudflare/entrypoints/server";
import { todayInFinland } from "../lib/bulletin-weeks";
import type { Db } from "./db";
import { cleanUpFiles } from "./files";

interface Env { DB: Db; PHOTOS: { delete(key: string): Promise<void> } }
export default {
  ...server,
  async scheduled(_event: unknown, env: Env) {
    const gone = await cleanUpFiles(env.DB, env.PHOTOS, todayInFinland());
    if (gone.length) console.log(`Deleted ${gone.length} PDF(s) no longer needed.`);
  },
};
