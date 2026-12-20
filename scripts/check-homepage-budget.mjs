// Homepage initial-transfer budget: document + every automatically
// fetched subresource — stylesheets, preload targets, icons (plus /favicon.ico if
// present), images and video posters; srcset counts its LARGEST candidate so the
// measurement upper-bounds real transfer on every device. Only preload="none"
// media payloads are excluded. gzip via Node zlib defaults. Ceiling: 262,144 bytes
// (256 KiB). The one allowed script, /piirax-player.js, counts toward the budget.
// External resources cannot be measured from dist, so they are forbidden.
// Relative URLs resolve against the referencing document or stylesheet.
// CSS is traversed recursively, including quoted @import chains, and inline
// <style> elements / style attributes are scanned with the same resolver.
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { parse } from "parse5";

const LIMIT = 262_144;
const PLAYER = "/piirax-player.js";
const DOCUMENT = "/index.html";
const HTML = "http://www.w3.org/1999/xhtml";
const html = readFileSync("dist/index.html", "utf8");
const urls = new Set();

const external = [];
const missing = [];
// Classify one URL: cross-origin → forbidden; local — root-relative OR relative,
// resolved against the referencing document/stylesheet — → counted.
const take = (u, basePath = DOCUMENT) => {
	if (!u) return;
	if (/^[a-z][a-z0-9+.-]*:/i.test(u) && !/^https?:/i.test(u)) return; // data:, mailto:, …
	if (/^(?:https?:)?\/\//i.test(u)) {
		external.push(u.split(/[?#]/)[0]); // cross-origin auto-fetch is forbidden; reported below
		return;
	}
	urls.add(new URL(u, `https://local${basePath}`).pathname);
};

function* elements(node, inTemplate = false) {
	if (node.tagName) yield { node, inTemplate };
	for (const child of node.childNodes ?? []) yield* elements(child, inTemplate);
	if (node.content) yield* elements(node.content, true);
}

const scripts = [];
const handlers = [];
const scriptLoads = [];

const readElements = (scriptingEnabled) =>
	Array.from(elements(parse(html, { scriptingEnabled })), ({ node, inTemplate }) => ({
		node,
		inTemplate,
		attrs: new Map(node.attrs.map(({ name, value }) => [name, value])),
	}));
const activeElements = readElements(true);
for (const { node, inTemplate, attrs } of activeElements) {
	for (const name of attrs.keys()) {
		if (name.startsWith("on")) handlers.push(`${node.tagName}[${name}]`);
	}
	if (node.tagName === "script") {
		const src = attrs.get("src");
		const active = !inTemplate && node.namespaceURI === HTML;
		scripts.push({ src, empty: node.childNodes.length === 0, active });
		if (src !== PLAYER && /^(?:https?:)?\/\//i.test(src?.trim())) take(src.trim());
	}
	if (node.tagName === "link") {
		const rel = (attrs.get("rel") ?? "").toLowerCase();
		const tokens = rel.split(/\s+/);
		if (
			tokens.includes("modulepreload") ||
			(tokens.includes("preload") && attrs.get("as")?.toLowerCase() === "script")
		) {
			scriptLoads.push(rel);
		}
	}
}
const [script] = scripts;
const validScript = scripts.length === 1 && script.src === PLAYER && script.empty && script.active;
if (validScript) take(script.src);

const scanSrcset = (srcset, basePath) => {
	// EVERY candidate is classified — external ones are forbidden, local ones are
	// resolved; only the LARGEST existing local candidate counts toward the total.
	const candidates = srcset.split(",").map((c) => c.trim().split(/\s+/)[0]);
	let best = null;
	let bestSize = -1;
	for (const c of candidates) {
		if (/^(?:https?:)?\/\//i.test(c)) {
			external.push(c.split(/[?#]/)[0]);
			continue;
		}
		const resolved = new URL(c, `https://local${basePath}`).pathname;
		const p = `dist${resolved}`;
		if (!existsSync(p)) {
			missing.push(resolved);
			continue;
		}
		const size = gzipSync(readFileSync(p)).length;
		if (size > bestSize) {
			best = resolved;
			bestSize = size;
		}
	}
	if (best) urls.add(best);
};
if (existsSync("dist/favicon.ico")) take("/favicon.ico");

// CSS discovery covers ALL carriers — linked stylesheets, inline <style>
// elements, and style="" attributes — with one recursive resolver. Both
// url(...) and quoted @import "…" forms are parsed; locally imported
// stylesheets join the worklist; external references hit the same
// forbidden-externals gate as everything else.
const scanCssText = (cssText, basePath) => {
	for (const [, , u] of cssText.matchAll(/url\((["']?)([^)"']+)\1\)/g)) take(u, basePath);
	for (const [, , u] of cssText.matchAll(/@import\s+(["'])([^"']+)\1/g)) take(u, basePath);
};

const externalBases = new Set();
const scanResources = (nodes) => {
	const href = nodes
		.find(
			({ node, inTemplate, attrs }) =>
				!inTemplate &&
				node.namespaceURI === HTML &&
				node.tagName === "base" &&
				attrs.has("href"),
		)
		?.attrs.get("href");
	let basePath = DOCUMENT;
	if (href !== undefined) {
		const normalized = href.trim().replace(/[\t\n\r]/g, "");
		const baseURL = URL.parse(normalized, `https://local${DOCUMENT}`);
		if (
			baseURL &&
			(baseURL.origin !== "https://local" ||
				URL.canParse(normalized) ||
				/^[\\/]{2}/.test(normalized))
		) {
			externalBases.add(href);
		} else if (baseURL) {
			basePath = baseURL.pathname;
		}
	}
	for (const { node, attrs } of nodes) {
		if (
			node.tagName === "link" &&
			/stylesheet|preload|icon|apple-touch-icon/i.test(attrs.get("rel"))
		) {
			take(attrs.get("href"), basePath);
		}
		// Include both the fallback and the largest srcset candidate to upper-bound transfer.
		if (node.tagName === "img") take(attrs.get("src"), basePath);
		if (node.tagName === "video") take(attrs.get("poster"), basePath);
		if (attrs.get("srcset")) scanSrcset(attrs.get("srcset"), basePath);
		if (attrs.has("style")) scanCssText(attrs.get("style"), basePath);
		if (node.tagName === "style") {
			scanCssText(node.childNodes.map((child) => child.value ?? "").join(""), basePath);
		}
	}
};
scanResources(activeElements);
// The browser only exposes noscript fallback resources with scripting disabled.
if (activeElements.some(({ node }) => node.tagName === "noscript"))
	scanResources(readElements(false));

const cssQueue = [...urls].filter((u) => u.endsWith(".css"));
const cssSeen = new Set(cssQueue);
while (cssQueue.length) {
	const css = cssQueue.shift();
	const p = `dist${css}`;
	if (!existsSync(p)) continue; // reported as missing by the accounting loop
	scanCssText(readFileSync(p, "utf8"), css);
	for (const u of urls) {
		if (u.endsWith(".css") && !cssSeen.has(u)) {
			cssSeen.add(u);
			cssQueue.push(u);
		}
	}
}

let total = gzipSync(readFileSync("dist/index.html")).length;
const rows = [["/index.html", total]];
for (const u of urls) {
	const p = `dist${u}`;
	if (!existsSync(p)) {
		missing.push(u);
		continue;
	}
	const size = gzipSync(readFileSync(p)).length;
	rows.push([u, size]);
	total += size;
}

for (const [u, size] of rows.sort((a, b) => b[1] - a[1])) {
	console.log(`${String(size).padStart(8)}  ${u}`);
}
console.log(`${String(total).padStart(8)}  TOTAL (limit ${LIMIT})`);
if (externalBases.size) {
	console.error(
		`check:budget FAILED — external document bases are forbidden: ${[...externalBases].join(", ")}`,
	);
	process.exit(1);
}
if (external.length) {
	console.error(
		`check:budget FAILED — external automatically fetched resources are forbidden: ${[...new Set(external)].join(", ")}`,
	);
	process.exit(1);
}
if (!validScript) {
	console.error(
		`check:budget FAILED — homepage requires exactly one empty <script> with src="${PLAYER}" (found ${scripts.length} script tag(s))`,
	);
	process.exit(1);
}
if (handlers.length) {
	console.error(
		`check:budget FAILED — inline event handlers are forbidden: ${handlers.join(", ")}`,
	);
	process.exit(1);
}
if (scriptLoads.length) {
	console.error(
		`check:budget FAILED — additional script loads are forbidden: ${scriptLoads.join(", ")}`,
	);
	process.exit(1);
}
if (missing.length) {
	console.error(
		`check:budget FAILED — referenced but missing from dist: ${[...new Set(missing)].join(", ")}`,
	);
	process.exit(1);
}
if (total > LIMIT) {
	console.error(`check:budget FAILED — ${total} > ${LIMIT} bytes gzip`);
	process.exit(1);
}
console.log("check:budget ok");
