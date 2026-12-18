// Download-link guard (spec §5.3/§7.1/§10). Runs in CI before every deploy.
// Requires Node >= 22.6 for type stripping.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { RECENTLY_SHIPPED } from "../src/data/recently-shipped.ts";

const errors = [];

// Phingoo versions and download files live on phingoo.app (ai-creed/phingoo-site);
// this site links there and carries no download URL of its own.

// 1. Dist scans: no download links, release pages only from their module, no install destinations.
const pages = [];
(function walk(dir) {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p);
		else if (p.endsWith(".html")) pages.push(p);
	}
})("dist");

const RELEASES_PREFIX = "https://github.com/ai-creed/phingoo/releases";
const allowedPages = new Set(
	RECENTLY_SHIPPED.map((e) => e.href).filter((h) => h.startsWith(RELEASES_PREFIX)),
);
const PAGE_ORIGIN_RE = /data-dl-origin="recently-shipped"/;
for (const page of pages) {
	const html = readFileSync(page, "utf8");
	// Every rendered release-page anchor must match the shipped module's destinations
	// and carry its origin marker.
	for (const [tag] of html.matchAll(/<a\b[^>]*>/g)) {
		const hrefMatch = tag.match(/href="([^"]*)"/);
		if (!hrefMatch) continue;
		const href = hrefMatch[1];
		const isDownload = href.includes("/releases/download/");
		const isReleasePage = !isDownload && href.includes("github.com/ai-creed/phingoo/releases");
		if (!isDownload && !isReleasePage) continue;
		if (isDownload) {
			errors.push(`download link in ${page} (downloads belong on phingoo.app): ${href}`);
		}
		if (isReleasePage && !allowedPages.has(href)) {
			errors.push(`release-page link not derived from the data modules in ${page}: ${href}`);
		}
		if (isReleasePage && !PAGE_ORIGIN_RE.test(tag)) {
			errors.push(
				`release link rendered without a module-owned origin marker in ${page}: ${href}`,
			);
		}
	}
	for (const bad of ["apps.apple.com", "testflight.apple.com", "itms-services:"]) {
		if (html.includes(bad)) errors.push(`forbidden install destination "${bad}" in ${page}`);
	}
}
// 2. Source provenance, in three layers:
//    (a) normalized-substring scan: quotes/backticks/plus/commas/brackets/
//        whitespace stripped, so adjacent-literal splits collapse and fail;
//    (b) constant folding (TypeScript AST): const string pieces assembled with
//        `+` or template literals fold to their static values and are re-tested,
//        in code files, .astro frontmatter and template expressions;
//    (c) rendered-output origin: release-page links render only through
//        RecentlyShipped, which stamps data-dl-origin (PhingooSiteLink stamps its
//        own for the phingoo.app CTAs); the marker attribute is banned outside
//        those owner components so it cannot be forged.
// No file may carry a download URL. recently-shipped.ts is exempt only from the
// release-PAGE and version rules.
const SHIPPED_MODULE = join("src", "data", "recently-shipped.ts");
// The ONLY files allowed to emit the rendered-origin marker attribute:
const MARKER_ALLOWED = new Set([
	join("src", "components", "PhingooSiteLink.astro"),
	join("src", "components", "RecentlyShipped.astro"),
]);
const FLAGSHIP_MDX = new Set([
	join("src", "content", "projects", "phingoo.mdx"),
	join("src", "content", "projects", "ai-xavier.mdx"),
	join("src", "content", "projects", "ai-samantha.mdx"),
]);
const VERSION_FREE = (file) =>
	FLAGSHIP_MDX.has(file) ||
	file.startsWith("src/components/") ||
	file.startsWith("src/lib/") ||
	file.startsWith("src/pages/");
const SEMVER_RE = /\bv?\d+\.\d+\.\d+\b/;
const TEXT_RE = /\.(astro|ts|tsx|js|jsx|mjs|cjs|md|mdx|html|json|css|svg|ya?ml)$/;
const CODE_RE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const FORBIDDEN_FOLDED = [
	/\/releases\/download\//,
	/github\.com\/ai-creed\/(?:phingoo|ai-14all)\/releases/,
	/\/releases\/(latest|tag\/)/,
];

// Fold statically-known string constants: literals, parenthesized forms,
// const-identifier references, `+` concatenation, and template literals whose
// spans are all known. `seed` lets template expressions inherit the constants
// declared in an .astro frontmatter. Parsed as TSX so JSX-ish chunks fold too.
function foldWithConsts(code, file, seed = new Map()) {
	const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
	const consts = new Map(seed);
	const valueOf = (node) => {
		if (ts.isStringLiteralLike(node)) return node.text;
		if (ts.isIdentifier(node)) return consts.get(node.text);
		if (ts.isParenthesizedExpression(node)) return valueOf(node.expression);
		if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
			const left = valueOf(node.left);
			const right = valueOf(node.right);
			return left !== undefined && right !== undefined ? left + right : undefined;
		}
		if (ts.isTemplateExpression(node)) {
			let out = node.head.text;
			for (const span of node.templateSpans) {
				const v = valueOf(span.expression);
				if (v === undefined) return undefined;
				out += v + span.literal.text;
			}
			return out;
		}
		if (
			ts.isCallExpression(node) &&
			ts.isPropertyAccessExpression(node.expression) &&
			node.expression.name.text === "join" &&
			ts.isArrayLiteralExpression(node.expression.expression)
		) {
			const sep = node.arguments.length === 0 ? "," : valueOf(node.arguments[0]);
			if (sep === undefined) return undefined;
			const parts = node.expression.expression.elements.map(valueOf);
			return parts.every((p) => p !== undefined) ? parts.join(sep) : undefined;
		}
		return undefined;
	};
	const folded = [];
	const visit = (node) => {
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
			const v = valueOf(node.initializer);
			if (v !== undefined) consts.set(node.name.text, v);
		}
		const v = valueOf(node);
		if (v !== undefined) folded.push(v);
		ts.forEachChild(node, visit);
	};
	visit(sf);
	return { folded, consts };
}

// Every balanced top-level {…} chunk in a template — attribute expressions,
// children, even <style> rule bodies (those fold to nothing and are harmless).
function templateExpressions(template) {
	const out = [];
	for (let i = 0; i < template.length; i++) {
		if (template[i] !== "{") continue;
		let depth = 1;
		let j = i + 1;
		while (j < template.length && depth > 0) {
			if (template[j] === "{") depth++;
			else if (template[j] === "}") depth--;
			j++;
		}
		if (depth === 0) {
			out.push(template.slice(i + 1, j - 1));
			i = j - 1;
		}
	}
	return out;
}

// Fold a file end to end. Code files fold directly. For .astro, the TS
// frontmatter folds first and its constants SEED every template expression —
// so pieces declared in frontmatter and assembled in the rendered expression
// still fold to the full destination. For .mdx, ESM import/export lines seed
// the body's expressions (YAML frontmatter cannot assemble strings).
function foldedValuesOf(file, text) {
	if (CODE_RE.test(file)) return foldWithConsts(text, file).folded;
	if (!file.endsWith(".astro") && !file.endsWith(".mdx")) return [];
	const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
	const template = fmMatch ? text.slice(fmMatch[0].length) : text;
	const seedSource = file.endsWith(".astro")
		? fmMatch
			? fmMatch[1]
			: ""
		: template
				.split("\n")
				.filter((line) => /^(import|export)\s/.test(line))
				.join("\n");
	const { folded, consts } = foldWithConsts(seedSource, file);
	const all = [...folded];
	for (const expr of templateExpressions(template)) {
		all.push(...foldWithConsts(`(${expr});`, file, consts).folded);
	}
	return all;
}

const sources = [];
(function walkSrc(dir) {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walkSrc(p);
		else if (TEXT_RE.test(p)) sources.push(p);
	}
})("src");
const DOWNLOAD_RE = /\/releases\/download\//;
for (const file of sources) {
	const text = readFileSync(file, "utf8");
	const squashed = text.replace(/["'`+,[\]\s]/g, "");
	const folded = foldedValuesOf(file, text);
	// Asset-URL exclusivity binds EVERY file — recently-shipped.ts included.
	// Both the normalized text AND every constant-folded value are tested for
	// the download pattern BEFORE the shipped-module exemption, so an asset URL
	// assembled from pieces inside recently-shipped.ts still fails.
	if (DOWNLOAD_RE.test(squashed) || folded.some((v) => DOWNLOAD_RE.test(v))) {
		errors.push(`download URL in source (downloads belong on phingoo.app): ${file}`);
	}
	if (squashed.includes("data-dl-origin") && !MARKER_ALLOWED.has(file)) {
		errors.push(`provenance marker outside its owner components: ${file}`);
	}
	if (file === SHIPPED_MODULE) continue; // may carry release-PAGE hrefs + version summaries
	if (/github\.com\/ai-creed\/(?:phingoo|ai-14all)\/releases/.test(squashed)) {
		errors.push(`hand-written Phingoo release URL outside the data modules: ${file}`);
	}
	if (/\/releases\/(latest|tag\/)/.test(squashed)) {
		errors.push(`hand-written release path outside the data modules: ${file}`);
	}
	for (const value of folded) {
		if (FORBIDDEN_FOLDED.some((re) => re.test(value))) {
			errors.push(`constant-folded release destination outside the data modules: ${file}`);
			break;
		}
	}
	if (/(?:ai-14all|phingoo)[-\s]v?\d+\.\d+\.\d+/i.test(text)) {
		errors.push(`hand-written Phingoo version outside the data modules: ${file}`);
	}
	if (VERSION_FREE(file) && SEMVER_RE.test(text)) {
		errors.push(`hand-written exact version in version-free source: ${file}`);
	}
}

if (errors.length) {
	console.error(`check:downloads FAILED (${errors.length}):\n` + errors.join("\n"));
	process.exit(1);
}
console.log(`check:downloads ok — ${pages.length} pages, ${sources.length} source files scanned`);
