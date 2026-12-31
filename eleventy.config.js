import { IdAttributePlugin, InputPathToUrlTransformPlugin, HtmlBasePlugin } from "@11ty/eleventy";
import pluginSyntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import pluginNavigation from "@11ty/eleventy-navigation";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import markdownIt from "markdown-it";
import fs from "node:fs/promises";
import path from "node:path";

import pluginFilters from "./_config/filters.js";
import pluginFeed from "./_config/feed.js";

/** @param {import("@11ty/eleventy").UserConfig} eleventyConfig */
export default async function(eleventyConfig) {
	// Unpublished blog posts are excluded from pages, collections, and feeds.
	eleventyConfig.addPreprocessor("published", "md", (data) => {
		if (data.page.inputPath.startsWith("./content/blog/") && data.published === false) {
			return false;
		}
	});

	// Eleventy keeps old output files when a previously published post or asset is removed.
	// Remove stale files and empty directories from _site while keeping cached images and assets
	// referenced by the current full build.
	eleventyConfig.on("eleventy.after", async ({ directories, results, incremental, outputMode }) => {
		if (incremental || outputMode !== "fs") return;

		const outputDir = path.resolve(directories.output);
		const keep = new Set(results.map(({ outputPath }) => path.resolve(outputPath)));

		// Keep passthrough-copied files.
		keep.add(path.join(outputDir, "images", "feed-photo.jpeg"));
		keep.add(path.join(outputDir, "feed", "pretty-atom-feed.xsl"));
		async function collectPassthrough(srcDir, destDir) {
			let entries;
			try {
				entries = await fs.readdir(srcDir, { withFileTypes: true });
			} catch (error) {
				if (error.code === "ENOENT") return;
				throw error;
			}
			for (const entry of entries) {
				const srcPath = path.join(srcDir, entry.name);
				const destPath = path.join(destDir, entry.name);
				if (entry.isDirectory()) {
					await collectPassthrough(srcPath, destPath);
				} else {
					keep.add(path.resolve(destPath));
				}
			}
		}
		await collectPassthrough(path.resolve("public"), outputDir);

		// Keep local images and bundled assets referenced in the built pages.
		const argPrefix = process.argv.find((arg) => arg.startsWith("--pathprefix="))?.slice("--pathprefix=".length);
		const rawPrefix = argPrefix || eleventyConfig.pathPrefix || "/";
		const cleanPrefix = rawPrefix.replace(/^\/+|\/+$/g, "");
		const prefixWithSlash = cleanPrefix ? `/${cleanPrefix}/` : "/";

		const addReferencedUrl = (rawUrl) => {
			const url = rawUrl.trim().split(/[?#]/)[0];
			if (!url || /^(?:https?:|mailto:|data:|#)/i.test(url)) return;
			let rel = url;
			if (prefixWithSlash !== "/" && rel.startsWith(prefixWithSlash)) {
				rel = rel.slice(prefixWithSlash.length);
			} else if (rel.startsWith("/")) {
				rel = rel.slice(1);
			} else {
				return;
			}
			try {
				rel = decodeURIComponent(rel);
			} catch { /* Keep raw path if decoding fails. */ }
			if (rel) {
				keep.add(path.resolve(outputDir, rel));
			}
		};

		const attrRegex = /\b(?:src|href|srcset)=["']([^"']+)["']/gi;
		for (const { content } of results) {
			if (typeof content !== "string") continue;
			for (const match of content.matchAll(attrRegex)) {
				const full = match[0].toLowerCase();
				const value = match[1];
				if (full.startsWith("srcset=")) {
					for (const part of value.split(",")) {
						const candidate = part.trim().split(/\s+/)[0];
						if (candidate) addReferencedUrl(candidate);
					}
				} else {
					addReferencedUrl(value);
				}
			}
		}

		async function removeStale(directory) {
			let entries;
			try {
				entries = await fs.readdir(directory, { withFileTypes: true });
			} catch (error) {
				if (error.code === "ENOENT") return;
				throw error;
			}
			for (const entry of entries) {
				const filename = path.join(directory, entry.name);
				if (entry.isDirectory()) {
					await removeStale(filename);
					const remaining = await fs.readdir(filename);
					if (remaining.length === 0) {
						await fs.rmdir(filename);
					}
				} else if (!keep.has(path.resolve(filename))) {
					await fs.unlink(filename);
				}
			}
		}
		await removeStale(outputDir);
	});

	// Drafts, see also _data/eleventyDataSchema.js
	eleventyConfig.addPreprocessor("drafts", "*", (data, content) => {
		if (data.draft) {
			data.title = `${data.title} (draft)`;
		}

		if(data.draft && process.env.ELEVENTY_RUN_MODE === "build") {
			return false;
		}
	});

	// Copy the contents of the `public` folder to the output folder
	// For example, `./public/css/` ends up in `_site/css/`
	eleventyConfig
		.addPassthroughCopy({
			"./public/": "/",
			"./content/blog/26-10-31/pongo.jpeg": "/images/feed-photo.jpeg",
		})
		.addPassthroughCopy("./content/feed/pretty-atom-feed.xsl");

	// Run Eleventy when these files change:
	// https://www.11ty.dev/docs/watch-serve/#add-your-own-watch-targets

	// Watch CSS files
	eleventyConfig.addWatchTarget("css/**/*.css");
	// Watch images for the image pipeline.
	eleventyConfig.addWatchTarget("content/**/*.{svg,webp,png,jpg,jpeg,gif}");

	// Per-page bundles, see https://github.com/11ty/eleventy-plugin-bundle
	// Bundle <style> content and adds a {% css %} paired shortcode
	eleventyConfig.addBundle("css", {
		toFileDirectory: "dist",
		// Add all <style> content to `css` bundle (use <style eleventy:ignore> to opt-out)
		// Supported selectors: https://www.npmjs.com/package/posthtml-match-helper
		bundleHtmlContentFromSelector: "style",
	});

	// Bundle <script> content and adds a {% js %} paired shortcode
	eleventyConfig.addBundle("js", {
		toFileDirectory: "dist",
		// Add all <script> content to the `js` bundle (use <script eleventy:ignore> to opt-out)
		// Supported selectors: https://www.npmjs.com/package/posthtml-match-helper
		bundleHtmlContentFromSelector: "script",
	});

	// Official plugins
	eleventyConfig.addPlugin(pluginSyntaxHighlight, {
		preAttributes: { tabindex: 0 }
	});
	eleventyConfig.addPlugin(pluginNavigation);
	eleventyConfig.addPlugin(HtmlBasePlugin);
	eleventyConfig.addPlugin(InputPathToUrlTransformPlugin);

	eleventyConfig.addPlugin(pluginFeed);

	// Image optimization: https://www.11ty.dev/docs/plugins/image/#eleventy-transform
	eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
		// Output formats for each image.
		formats: ["avif", "webp", "auto"],

		// widths: ["auto"],

		failOnError: false,
		htmlOptions: {
			imgAttributes: {
				// e.g. <img loading decoding> assigned on the HTML tag will override these values.
				loading: "lazy",
				decoding: "async",
			}
		},

		sharpOptions: {
			animated: true,
		},
	});

	// Filters
	eleventyConfig.addPlugin(pluginFilters);

	eleventyConfig.addPlugin(IdAttributePlugin, {
		// by default we use Eleventy’s built-in `slugify` filter:
		// slugify: eleventyConfig.getFilter("slugify"),
		// selector: "h1,h2,h3,h4,h5,h6", // default
	});

	eleventyConfig.addShortcode("currentBuildDate", () => {
		return (new Date()).toISOString();
	});

	eleventyConfig.addPairedShortcode("assumption", (content) => {
		// Blank lines let Markdown render inside the HTML wrapper.
		return `\n\n<div class="message-box assumption-box">\n\n${content}\n\n</div>\n\n`;
	});

	eleventyConfig.addPairedShortcode("quote", (content) => {
		return `\n\n<blockquote class="quote">\n\n${content}\n\n</blockquote>\n\n`;
	});

	const renderFigure = (content, src, alt = "", extraClass = "") => {
		const caption = content.trim();
		const escapedSrc = String(src).replace(/"/g, "&quot;");
		const escapedAlt = String(alt).replace(/"/g, "&quot;");
		if (!caption) {
			return `\n\n<figure class="blog-figure">\n<img src="${escapedSrc}" alt="${escapedAlt}">\n</figure>\n\n`;
		}
		const classes = ["blog-figure", "blog-figure--captioned", extraClass].filter(Boolean).join(" ");
		return `\n\n<figure class="${classes}">\n<img src="${escapedSrc}" alt="${escapedAlt}">\n<figcaption>\n\n${caption}\n\n</figcaption>\n</figure>\n\n`;
	};

	eleventyConfig.addPairedShortcode("figure", (content, src, alt = "") => {
		return renderFigure(content, src, alt);
	});

	eleventyConfig.addPairedShortcode("sidefigure", (content, src, alt = "") => {
		return renderFigure(content, src, alt, "blog-figure--side");
	});

	eleventyConfig.addCollection("securityProofs", (collectionApi) => {
		return collectionApi
			.getFilteredByTag("posts")
			.filter((item) => item.data.series === "security-proofs")
			.sort((a, b) => a.date - b.date);
	});

	// Features to make your build faster (when you need them)

	// If your passthrough copy gets heavy and cumbersome, add this line
	// to emulate the file copy on the dev server. Learn more:
	// https://www.11ty.dev/docs/copy/#emulate-passthrough-copy-during-serve

	// eleventyConfig.setServerPassthroughCopyBehavior("passthrough");

	const { katex } = await import("@mdit/plugin-katex");

	// Create a markdown-it instance and use the plugin
	const mdLib = markdownIt({
		html: true,
		breaks: true,
		linkify: true
	}).use(katex, { output: "mathml" });

	// Set the modified library as Eleventy's markdown library
	eleventyConfig.setLibrary("md", mdLib);
};

export const config = {
	// Control which files Eleventy will process
	// e.g.: *.md, *.njk, *.html, *.liquid
	templateFormats: [
		"md",
		"njk",
		"html",
		"liquid",
		"11ty.js",
	],

	// Pre-process *.md files with: (default: `liquid`)
	markdownTemplateEngine: "njk",

	// Pre-process *.html files with: (default: `liquid`)
	htmlTemplateEngine: "njk",

	// These are all optional:
	dir: {
		input: "content",          // default: "."
		includes: "../_includes",  // default: "_includes" (`input` relative)
		data: "../_data",          // default: "_data" (`input` relative)
		output: "_site"
	},

	// -----------------------------------------------------------------
	// Optional items:
	// -----------------------------------------------------------------

	// If your site deploys to a subdirectory, change `pathPrefix`.
	// Read more: https://www.11ty.dev/docs/config/#deploy-to-a-subdirectory-with-a-path-prefix

	// When paired with the HTML <base> plugin https://www.11ty.dev/docs/plugins/html-base/
	// it will transform any absolute URLs in your HTML to include this
	// folder name and does **not** affect where things go in the output folder.

	// pathPrefix: "/",
};
