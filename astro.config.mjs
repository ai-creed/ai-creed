import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
	site: "https://ai-creed.dev",
	integrations: [mdx(), sitemap()],
	// Keep spaces between inline elements split across lines in the templates.
	compressHTML: true,
	build: { format: "directory" },
	// ai-14all was renamed to Phingoo; keep old links and bookmarks working.
	redirects: { "/projects/ai-14all": "/projects/phingoo" },
});
