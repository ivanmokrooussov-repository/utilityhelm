import { copyFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

const lastmod = "2026-12-27";

// Public site URL. Keep this in sync with siteUrl in src/config.ts.
export default defineConfig({
  site: "https://utility.helmhubtools.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [
    sitemap({
      serialize(item) {
        return { ...item, lastmod };
      },
    }),
    {
      name: "sitemap-xml-alias",
      hooks: {
        "astro:build:done": ({ dir }) => {
          const folder = dir.pathname;
          copyFileSync(`${folder}sitemap-index.xml`, `${folder}sitemap.xml`);
        },
      },
    },
  ],
});
