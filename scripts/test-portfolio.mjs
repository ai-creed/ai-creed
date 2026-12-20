import { deepEqual as eq, ok, throws } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { buildCase, withTestRoot } from "./portfolio-fixtures.mjs";

const instant = "2026-12-20T12:00:00Z";
const later = "2026-12-20T12:00:01Z";
const published = { title: "A post", excerpt: "An excerpt", published: true, publishedAt: instant };
const probe = {
	"src/pages/portfolio-fixture.astro": `---
import { getCollection, render } from "astro:content";
const entries = await getCollection("writing");
const rendered = await Promise.all(entries.map((entry) => render(entry)));
---
<pre id="writing-ids">{JSON.stringify(entries.map(({ id }) => id).sort())}</pre>
{rendered.map(({ Content }) => <Content />)}
`,
};

function source(slug, data = {}, file = `${slug}.md`) {
	return { file, data: { slug, ...data }, body: "Fixture text" };
}

function document({ file, data, body }) {
	const yaml = Object.entries(data)
		.filter(([, value]) => value !== undefined)
		.map(([key, value]) => `${key}: ${key === "publishedAt" ? value : JSON.stringify(value)}`)
		.join("\n");
	return { [`src/content/writing/${file}`]: `---\n${yaml}\n---\n${body}\n` };
}

async function policy() {
	const { selectPosts, month } = await import("../src/lib/publication.ts");
	const files = [
		source("b", published),
		source("a", { ...published, publishedAt: "2026-12-20T19:00:00+07:00" }),
		source("older", { ...published, publishedAt: "2026-12-20T11:59:59Z" }),
		source("0-older", { ...published, publishedAt: "2026-12-20T20:00:00+09:00" }),
		source("later", { ...published, publishedAt: later }),
		source("unflagged", { ...published, published: undefined }),
		source("draft"),
		source("explicit-false", { published: false }),
	];
	for (const input of [files, [...files].reverse()]) {
		eq(
			selectPosts(input, instant).map(({ post }) => post.slug),
			["a", "b", "older", "0-older"],
		);
	}
	eq(month("2027-01-01T00:01:00+07:00"), "December 2026");
	const renamed = source("one-2", { ...published, title: "Renamed title" });
	eq(selectPosts([renamed], instant)[0].post.slug, "one-2");

	for (const slug of [
		undefined,
		"",
		"Upper",
		"-left",
		"right-",
		"double--hyphen",
		"a/b",
		"a_b",
	]) {
		const bad = source(slug, {}, "invalid-slug.md");
		throws(() => selectPosts([bad], instant), /invalid-slug\.md/);
		await rejectBuild([bad]);
	}
	for (const [left, right] of [
		[{}, published],
		[{ ...published, publishedAt: later }, {}],
		[published, published],
	]) {
		const duplicates = [
			source("collision", left, "collision-a.md"),
			source("collision", right, "nested/collision-b.mdx"),
		];
		throws(
			() => selectPosts(duplicates, instant),
			(error) => duplicates.every(({ file }) => error.message.includes(file)),
		);
		await rejectBuild(duplicates);
	}

	for (const date of [instant, later]) {
		for (const invalid of [
			{ title: undefined },
			{ excerpt: undefined },
			{ publishedAt: undefined },
			{ title: " " },
			{ excerpt: "\t" },
			{ publishedAt: "2027-02-29T12:00:00Z" },
			{ publishedAt: "2026-12-20T12:00:00" },
			{ publishedAt: "2026-12-20T12:00:00+00:99" },
			{ publishedAt: "soon" },
		]) {
			const built = await rejectBuild([
				source("bad", { ...published, publishedAt: date, ...invalid }),
			]);
			const field = Object.keys(invalid)[0];
			ok(built.log.includes(field), built.log);
		}
	}
}

async function rejectBuild(sources) {
	const files = Object.assign({}, ...sources.map(document));
	const built = await buildCase(files, instant);
	ok(built.status !== 0, built.log);
	for (const { file } of sources) ok(built.log.includes(file), built.log);
	return built;
}

async function checkCollection(result, ids) {
	eq(result.status, 0, result.log);
	const html = await readFile(join(result.dist, "portfolio-fixture/index.html"), "utf8");
	const matched = html.match(/<pre id="writing-ids">(.*?)<\/pre>/);
	ok(matched, html);
	eq(JSON.parse(matched[1].replaceAll("&quot;", '"')), ids);
	eq(result.log.match(/portfolio fixture clock/g)?.length, 1, result.log);
	return html;
}

async function checkNoPrivateAsset(dir) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			await checkNoPrivateAsset(path);
		} else {
			ok(!entry.name.includes("PRIVATE_PORTFOLIO_IMAGE"), path);
			ok(!(await readFile(path)).includes("PRIVATE_PORTFOLIO_IMAGE"), path);
		}
	}
}

async function collection() {
	const entries = [
		{
			...source("a", published, "nested/a.md"),
			body: "![Public fixture](./public-fixture.svg)",
		},
		{
			...source("b", published, "nested/b.mdx"),
			body: "<strong>Published MDX fixture</strong>",
		},
		source("scheduled", { ...published, publishedAt: later }),
		{
			...source("private", {}, "private.mdx"),
			body: 'import privateImage from "./PRIVATE_PORTFOLIO_IMAGE.svg";\n\n<img src={privateImage.src} alt="Private" />',
		},
	];
	const files = Object.assign(
		{
			...probe,
			"src/content/writing/nested/public-fixture.svg":
				'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" /></svg>',
			"src/content/writing/PRIVATE_PORTFOLIO_IMAGE.svg":
				'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><desc>PRIVATE_PORTFOLIO_IMAGE</desc></svg>',
		},
		...entries.map(document),
	);
	const first = await buildCase(files, instant);
	const html = await checkCollection(first, ["a", "b"]);
	ok(/<img [^>]*alt="Public fixture"/.test(html), html);
	ok(html.includes("<strong>Published MDX fixture</strong>"), html);
	await checkNoPrivateAsset(first.dist);
	const advanced = await buildCase({}, later, first.root);
	await checkCollection(advanced, ["a", "b", "scheduled"]);
	const demoted = Object.assign(
		{},
		...entries.map((entry) =>
			document({ ...entry, data: { slug: entry.data.slug, published: false } }),
		),
	);
	const empty = await buildCase(demoted, later, first.root);
	await checkCollection(empty, []);
	await checkNoPrivateAsset(empty.dist);
	await checkCollection(await buildCase(probe, instant), []);
}

function checkForcedFailureCleanup(root) {
	const child = spawnSync(
		process.execPath,
		["--experimental-strip-types", fileURLToPath(import.meta.url), "--force-failure"],
		{ encoding: "utf8" },
	);
	if (child.error) throw child.error;
	const path = child.stdout.trim();
	eq(child.status, 1, child.stderr);
	ok(child.stderr.includes("forced test failure"), child.stderr);
	eq(dirname(path), root);
	ok(!existsSync(path), path);
}

async function assets() {
	const directory = fileURLToPath(new URL("../public/portfolio/", import.meta.url));
	const widths = new Map();
	for (const name of ["vu.webp", "vu-small.webp", "mark.png", "mars.webp"]) {
		const { width, height } = await sharp(join(directory, name)).metadata();
		ok(width > 0 && height > 0, `Invalid image dimensions for ${name}`);
		widths.set(name, width);
	}
	ok(widths.get("vu-small.webp") < widths.get("vu.webp"), "Expected a narrower portrait variant");
	for (const [language, expectedCueCount] of [
		["en", 16],
		["vi", 25],
	]) {
		const file = await readFile(join(directory, `${language}.vtt`), "utf8");
		const [header, ...lines] = file.split(/\r?\n/);
		eq(header, "WEBVTT", language);
		const timestamp = /^(?:\d{2}:)?\d{2}:\d{2}\.\d{3} --> (?:\d{2}:)?\d{2}:\d{2}\.\d{3}$/;
		eq(lines.filter((line) => timestamp.test(line)).length, expectedCueCount, language);
		const video = await stat(join(directory, `mars-${language}.webm`));
		ok(video.isFile() && video.size > 0, language);
	}
}

const groups = { policy, collection, assets };
const names = process.argv.slice(2);
await withTestRoot(async (root) => {
	if (names[0] === "--force-failure") {
		console.log(root);
		throw new Error("forced test failure");
	}
	checkForcedFailureCleanup(root);
	for (const name of names.length ? names : Object.keys(groups)) {
		ok(Object.hasOwn(groups, name), `Unknown portfolio test group: ${name}`);
		try {
			await groups[name]();
			console.log(`PASS ${name}`);
		} catch (error) {
			console.error(`FAIL ${name}`, error);
			process.exitCode = 1;
		}
	}
});
