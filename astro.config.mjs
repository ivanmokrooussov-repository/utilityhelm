import { copyFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { lastmodForPath } from "./src/lib/lastmod.ts";

// Public site URL. Keep this in sync with siteUrl in src/config.ts.
export default defineConfig({
  site: "https://utility.helmhubtools.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [
    sitemap({
      serialize(item) {
        const path = new URL(item.url).pathname;
        return { ...item, lastmod: lastmodForPath(path) };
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
