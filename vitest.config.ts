import { getViteConfig } from "astro/config";

export default getViteConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Mirror astro.config's base so import.meta.env.BASE_URL matches the build.
    env: { BASE_URL: "/ucc-website/" },
  },
});
