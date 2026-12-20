import { deepEqual as eq, match, ok, rejects, throws } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { chromium } from "playwright";
import { legacySnapshot, serve, visible, writingSlugs } from "./portfolio-browser.mjs";
import {
	buildCase,
	distFiles,
	withTestRoot,
	instant,
	later,
	published,
	source,
	document,
	journal,
	journalOrder,
	writingHref,
	journalExcerpt,
	journalBody,
	journalDocument,
	journalMany,
	privateFiles,
	futureFiles,
	privateMarkers,
	futureMarkers,
	figureCode,
	figureEvents,
	figureFiles,
	figurePaths,
	stillFigures,
} from "./portfolio-fixtures.mjs";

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
	for (const publishedAt of [
		"2026-12-20T11:59:60Z",
		"2026-12-20T12:00:60Z",
		"20261220T120060.125+0000",
	]) {
		const bad = source("seconds", { ...published, publishedAt });
		throws(() => selectPosts([bad], instant), /seconds\.md: publishedAt/, publishedAt);
		const built = await rejectBuild([bad]);
		match(built.log, /seconds\.md: publishedAt/);
	}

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

	// Update these digests after reviewing new exports against the original media.
	const reviewedDigests = {
		"vu.webp": "1ba3232e3c3efe504db9b65394511daa1bc35d53302e9db814d60ca703ddcd8c",
		"vu-small.webp": "ba5575a9118122d708228d1bcc6a7d3d43f5e7aae09dc86041746135b45c521d",
		"mark.png": "3034b2977aca9835cef18d1098e3cbaf74b7f9a5d6f83f233c8d40b14145b31c",
		"mars.webp": "5fb5aed5cc3e5de3e01029ef9dcd9c128dd6c44df3e059296f9aa4edbc582a23",
		"mars-en.webm": "8dcd486e388cae6930f0e9937b87674b6be5b28a4a82d05231cc183a6beef5d0",
		"mars-vi.webm": "8915b7ba206c8966d97f27dd2a612247e8bd2b586b6319960c70fa6b8506ce9a",
		"en.vtt": "5a52184be80673264cb9d0c711b0f75b0ab3cc726aa96335b414ec1d33772fc7",
		"vi.vtt": "f2b6e06d4972c2e5b7c925d9a23a83fe55d39b9369e35990887c06deaf0adbc6",
	};
	for (const [name, digest] of Object.entries(reviewedDigests)) {
		const bytes = await readFile(join(directory, name));
		eq(hash("sha256", bytes), digest, `${name} differs from the reviewed asset`);
	}
}

const intro =
	"I’m Vu, a software engineer in Vietnam. After more than 12 years of writing code, I’m still happiest making someone’s work a little easier.";
const about = [
	"I wanted to build something cool, so I started with a few tools I could use in my day job at Favro.",
	"Then I figured if they made my work easier, they’d probably help other developers too.",
	"The name ai-creed was inspired by my favorite game, Assassin’s Creed. I guess helping people do their work better with AI is a creed of my own, too.",
];

let browser;
let emptyBuild;

async function withBuiltSite(run) {
	const built = (emptyBuild ??= await buildCase({}, instant));
	await withBrowserSite(built, run);
}

async function withBrowserSite(built, run) {
	eq(built.status, 0, built.log);
	browser ??= await chromium.launch();
	const site = await serve(built.dist);
	try {
		await run(site.origin, built.dist);
	} finally {
		await site.close();
	}
}

async function jump(page, link, id, target = `#${id}`) {
	ok(await link.evaluate(visible), `Link to #${id} should be visible`);
	await link.click();
	await page.waitForURL((url) => url.hash === `#${id}`);
	ok(await page.locator(target).evaluate(visible), `Target ${target} should render`);
	await page.waitForFunction((selector) => {
		const { top, bottom } = document.querySelector(selector).getBoundingClientRect();
		return bottom > 0 && top < innerHeight;
	}, target);
}

async function portraitSample(locator) {
	const screenshot = await locator.screenshot();
	// Sample inside the rounded corners and tolerate fractional pixel placement.
	return sharp(screenshot)
		.resize(128, 128, { fit: "fill" })
		.extract({ left: 10, top: 10, width: 108, height: 108 })
		.removeAlpha()
		.raw()
		.toBuffer();
}

async function checkPortraitCrop(page, url, dimensions, viewportWidth) {
	const portrait = page.locator(".portfolio-photo img");
	const box = await portrait.boundingBox();
	ok(box, `Missing portrait at ${viewportWidth}px`);
	const [width, height] = dimensions;
	const expectedWidth = viewportWidth === 390 ? 316 : 443;
	ok(Math.abs(box.width - expectedWidth) <= 2, `Unexpected portrait width at ${viewportWidth}px`);
	ok(
		Math.abs(box.height - (box.width * height) / width) <= 2,
		`Unexpected portrait aspect at ${viewportWidth}px`,
	);

	// Render the reviewed crop in the same browser to avoid storing platform-specific screenshots.
	const reference = await browser.newPage({ viewport: page.viewportSize() });
	try {
		await reference.setContent(
			`<img src="${url}" style="display:block;width:${box.width}px;height:auto" />`,
		);
		const sample = reference.locator("img");
		await sample.evaluate((el) => el.decode());
		const expected = await portraitSample(sample);
		const actual = await portraitSample(portrait);
		eq(actual.length, expected.length);
		const error =
			actual.reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0) /
			actual.length;
		ok(
			error < 3,
			`Rendered portrait crop differs at ${viewportWidth}px (mean channel error ${error.toFixed(2)})`,
		);
	} finally {
		await reference.close();
	}
}

async function shell() {
	await withBuiltSite(async (origin, dist) => {
		const pageTitle = "Vu Phan · ai-creed";
		const canonical = "https://ai-creed.dev/";
		const socialImage = canonical + "og-home.png";
		const png = await readFile(join(dist, "og-home.png"));
		const { width, height } = await sharp(png).metadata();
		eq([width, height], [1200, 630]);
		eq(
			hash("sha256", png),
			"1db16f1f184a0203aeb9ba33630daa123c134c5a72056fea8aba99b8ebb890be",
			"Built PNG must match the reviewed social card",
		);
		for (const width of [390, 1440]) {
			const page = await browser.newPage({
				viewport: { width, height: 844 },
				reducedMotion: "reduce",
			});
			try {
				await page.goto(origin);
				eq(
					[
						await page.title(),
						await page.locator('meta[name="description"]').getAttribute("content"),
					],
					[pageTitle, intro],
				);
				eq(await page.locator('link[rel="canonical"]').getAttribute("href"), canonical);
				for (const [selector, expected] of [
					['meta[property="og:title"]', pageTitle],
					['meta[property="og:description"]', intro],
					['meta[property="og:url"]', canonical],
					['meta[property="og:image"]', socialImage],
					['meta[name="twitter:image"]', socialImage],
				])
					eq(await page.locator(selector).getAttribute("content"), expected, selector);
				const skip = page.locator(".skip-link");
				eq(
					[
						await page.getByRole("main").count(),
						await skip.getAttribute("href"),
						await page
							.getByRole("banner")
							.getByRole("link", { name: "ai-creed" })
							.getAttribute("href"),
					],
					[1, "#main", "/"],
				);
				await page.keyboard.press("Tab");
				ok(await skip.evaluate((el) => el === document.activeElement));
				await page.keyboard.press("Enter");
				eq(new URL(page.url()).hash, "#main");
				eq(
					(await page.locator(".portfolio-label").innerText()).replace(/\s+/g, " "),
					"Vu Phan / Founder of ai-creed",
				);
				eq(
					(await page.getByRole("heading", { level: 1 }).innerText()).replace(
						/\s+/g,
						" ",
					),
					"I build tools for people who work with AI.",
				);
				eq(await page.locator(".portfolio-lede").innerText(), intro);
				eq(await page.locator("#about p").allInnerTexts(), about);
				eq((await page.locator("body").innerText()).match(/Assassin’s Creed/g)?.length, 1);
				eq(
					await page.locator("#about .portfolio-identity").innerText(),
					"Vu Phan\nSoftware engineer and founder of ai-creed, Vietnam.",
				);
				for (const [selector, src, size] of [
					[
						".portfolio-photo img",
						width > 720 ? "vu.webp" : "vu-small.webp",
						width > 720 ? [900, 954] : [480, 424],
					],
					["#about img", "vu-small.webp", [480, 424]],
				]) {
					const image = page.locator(selector);
					await image.scrollIntoViewIfNeeded();
					const [url, dimensions] = await image.evaluate(async (el) => {
						await el.decode();
						return [
							new URL(el.currentSrc).pathname,
							[el.naturalWidth, el.naturalHeight],
						];
					});
					eq([url, dimensions], [`/portfolio/${src}`, size]);
					if (selector === ".portfolio-photo img") {
						await checkPortraitCrop(page, new URL(url, origin).href, size, width);
					}
				}
				const nav = page.getByRole("navigation", { name: "Main" });
				eq(
					await nav
						.locator('a[href^="/"]')
						.evaluateAll((links) => links.map((el) => el.getAttribute("href"))),
					["/#work", "/#about"],
				);
				for (const [label, id] of [
					["Work", "work"],
					["About", "about"],
				]) {
					await page.goto(origin);
					await jump(page, nav.getByRole("link", { name: label, exact: true }), id);
				}
				for (const [label, id] of [
					["See my work", "work"],
					["About me", "about"],
				]) {
					await page.goto(origin);
					await jump(page, page.getByRole("link", { name: label, exact: true }), id);
				}
				const hello = nav.locator('a[href^="mailto:"]');
				eq(await hello.evaluate(visible), width > 720);
				ok((await hello.textContent()).includes("Say hello"));
				eq(await hello.getAttribute("href"), "mailto:hello@ai-creed.dev");
				eq(
					await page.getByRole("link", { name: /Email me/ }).getAttribute("href"),
					"mailto:vu.phan@ai-creed.dev",
				);
				eq(
					await page.getByRole("link", { name: /GitHub/ }).getAttribute("href"),
					"https://github.com/vuphanse",
				);
				ok(
					await page.locator(".portfolio-story .portfolio-links").evaluate((el) => {
						const links = el.querySelectorAll("a");
						const { left, right } = el.getBoundingClientRect();
						return (
							links[0].getBoundingClientRect().left === left &&
							links[1].getBoundingClientRect().right === right
						);
					}),
					"About links should reach both edges of the prose column",
				);
				const footer = page.getByRole("contentinfo");
				ok(
					(await footer.innerText())
						.replace(/\s+/g, " ")
						.includes(`© ${new Date().getUTCFullYear()} AI-CREED LTD / VIETNAM`),
				);
				eq(
					await footer
						.getByRole("link", { name: "hello@ai-creed.dev" })
						.getAttribute("href"),
					"mailto:hello@ai-creed.dev",
				);
				await jump(page, footer.getByRole("link", { name: /Back to top/ }), "top");
			} finally {
				await page.close();
			}
		}
	});
	const fixture = await buildCase(
		{
			"src/pages/portfolio-shell-fixture.astro": `---
import Portfolio from "~/layouts/Portfolio.astro";
---
<Portfolio title="Fixture · Vu Phan" description="Fixture excerpt" hasWriting={true}>
	<h1>Fixture article</h1>
</Portfolio>`,
		},
		instant,
	);
	await withBrowserSite(fixture, async (origin) => {
		const page = await browser.newPage({ viewport: { width: 320, height: 740 } });
		const route = "/portfolio-shell-fixture/";
		try {
			await page.goto(origin + route);
			eq(await page.title(), "Fixture · Vu Phan");
			const nav = page.getByRole("navigation", { name: "Main" });
			const links = await nav.getByRole("link").all();
			eq(await Promise.all(links.map((link) => link.getAttribute("href"))), [
				"/#work",
				"/#writing",
				"/#about",
			]);
			for (const link of links) {
				ok(await link.evaluate(visible));
				const box = await link.boundingBox();
				ok(box.x >= 0 && box.x + box.width <= 320 && box.width >= 44 && box.height >= 44);
			}
			ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
			await jump(page, page.getByRole("link", { name: /Back to top/ }), "top");
			eq(new URL(page.url()).pathname, route);
		} finally {
			await page.close();
		}
	});
}

// Pre-portfolio build. Hash the normalized title, visible text, hrefs and install
// blocks to keep the complete legacy content baseline compact.
const legacyDigests = {
	"/bio/": "7c50673543cfe8ce834f81d15ad33574c71f382b33810b8cdbc076134e1caf09",
	"/404.html": "aa895e0051fd03546a68748b6b297a71e902ddabe49fb0832d5f746c5a11d1fc",
	"/projects/ai-cortex/": "57cc2f53d8fe617731f5a0e32b0ab2c08e4312d9749289ad02c335b96cfcd667",
	"/projects/ai-ezio/": "7c5337404b70542c0408a044b45c37466a8c8a3e4b942d69ac05c4e2ca5f368b",
	"/projects/ai-pref-nsync/": "403bb3d9fd1c1ba6d6fd5e05bffc6c4b4ab16dc1609059735d4c8167bfbcf764",
	"/projects/ai-samantha/": "a6ab787fbb396c3b350989f90c5f035fec3fcc0f95a8e4f06b16dad28c910d5d",
	"/projects/ai-whisper/": "47251dbf63a30ecd8cfe71dad6e48fd4556a4ecc51acde2b418d8bfe61861961",
	"/projects/ai-xavier/": "5b08251107b8e2d5db8c7bfcd0bb349b3b4b51f5a2b68bb5ea77bd94bab8ad03",
	"/projects/phingoo/": "09542baf1f7cd354b8087d05f269affd3272ad8cf3ba9bc9c2986209e0d4a9c4",
};

// Representative computed styles from the pre-portfolio build.
const legacyFont = 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace';
const legacyStyles = {
	html: { backgroundColor: "rgb(13, 13, 13)" },
	body: { backgroundColor: "rgb(13, 13, 13)", fontFamily: legacyFont },
	main: {
		backgroundColor: "rgba(0, 0, 0, 0)",
		color: "rgb(230, 230, 230)",
		fontFamily: legacyFont,
		fontSize: "15px",
	},
	".site-header": { borderBottomColor: "rgb(34, 34, 34)" },
	".site-header .brand": { color: "rgb(230, 230, 230)" },
	".site-footer": { borderTopColor: "rgb(34, 34, 34)" },
};

async function legacy() {
	await withBuiltSite(async (origin, dist) => {
		eq((await readdir(join(dist, "projects"))).filter((name) => name !== "ai-14all").sort(), [
			"ai-cortex",
			"ai-ezio",
			"ai-pref-nsync",
			"ai-samantha",
			"ai-whisper",
			"ai-xavier",
			"phingoo",
		]);
		const page = await browser.newPage({ reducedMotion: "reduce" });
		try {
			for (const [route, digest] of Object.entries(legacyDigests)) {
				eq((await page.goto(origin + route)).ok(), true, route);
				eq(await page.locator(".portfolio-header").count(), 0, route);
				for (const [selector, expected] of Object.entries(legacyStyles)) {
					const actual = await page.locator(selector).evaluate((el, properties) => {
						const style = getComputedStyle(el);
						return Object.fromEntries(
							properties.map((property) => [property, style[property]]),
						);
					}, Object.keys(expected));
					eq(actual, expected, `Changed legacy styles for ${selector} on ${route}`);
				}
				eq(
					hash("sha256", JSON.stringify(await page.evaluate(legacySnapshot))),
					digest,
					route,
				);
			}
			await page.goto(origin + "/projects/ai-14all/");
			await page.waitForURL((url) => url.pathname.replace(/\/$/, "") === "/projects/phingoo");
			for (const area of ["header", "main"]) {
				await page.goto(origin + "/projects/phingoo/");
				await jump(
					page,
					page.locator(`${area} a[href="/#products"]`),
					"products",
					"#work h2",
				);
				eq(await page.locator("#work h2").innerText(), "Selected work");
			}
		} finally {
			await page.close();
		}
	});
	const file = "src/content/projects/phingoo.mdx";
	const original = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
	const bad = await buildCase({ [file]: original.replace("rank: 1", "rank: 2") }, instant);
	ok(bad.status !== 0 && bad.log.includes("flagship contract"), bad.log);
}

async function work() {
	await withBuiltSite(async (origin) => {
		for (const width of [1440, 721, 720, 320]) {
			const page = await browser.newPage({ viewport: { width, height: 900 } });
			try {
				await page.goto(`${origin}/#work`);
				await page.evaluate(() => document.fonts.ready.then(() => null));
				const section = page.locator("#work");
				const products = section.locator(".products > article");
				const headings = products.getByRole("heading", { level: 3 });
				eq(await headings.allInnerTexts(), ["Phingoo", "piirax"]);
				ok(
					await page.evaluate(() => document.documentElement.scrollWidth === innerWidth),
					`Page should have no horizontal overflow at ${width}px`,
				);
				ok(
					await products.evaluateAll((nodes) =>
						nodes.every((node) => {
							const media = node.firstElementChild.getBoundingClientRect();
							const card = node.getBoundingClientRect();
							return media.left >= card.left && media.right <= card.right;
						}),
					),
					`Media should stay within each product card at ${width}px`,
				);
				const link = headings.getByRole("link", { name: "Phingoo", exact: true });
				eq(await link.evaluate((anchor) => anchor.href), "https://phingoo.app/");
				eq(await link.getAttribute("data-dl-origin"), "phingoo-site");
				eq(await products.locator(":scope > p").allInnerTexts(), [
					"Run coding agents in parallel across projects. See who needs you and jump straight into that session.",
					"Turn a question into a short animated video in English and Vietnamese.",
				]);
				const summaries = products.locator("summary");
				eq(await summaries.allInnerTexts(), ["Why I built it", "Why I built it"]);
				const checkAlignment = async () => {
					for (const controls of [headings, summaries]) {
						const tops = await controls.evaluateAll((nodes) =>
							nodes.map((node) => node.getBoundingClientRect().top + scrollY),
						);
						if (width > 720) eq(tops[0], tops[1], `Pair should align at ${width}px`);
						else
							ok(
								tops[0] < tops[1],
								`Pair should stack in source order at ${width}px`,
							);
					}
				};
				if (width === 721) {
					const heights = await products.locator(":scope > p").evaluateAll((nodes) => {
						nodes[0].style.maxWidth = "15ch";
						return nodes.map((node) => node.getBoundingClientRect().height);
					});
					ok(heights[0] > heights[1], "Desktop test must exercise unequal pitch heights");
				}
				await checkAlignment();
				const states = [];
				for (const index of [null, 0, 1, 0, 1]) {
					if (index !== null) await summaries.nth(index).click();
					states.push(
						await products
							.locator("details")
							.evaluateAll((nodes) => nodes.map((node) => node.open)),
					);
					if (index === 1 && states.length === 3) {
						eq(await products.locator("details p:visible").allInnerTexts(), [
							"I often work on several projects at once. I built Phingoo so I could manage all my coding agents in one window.",
							"I wanted to build a library of videos my sons could come back to as they grew up. I had a list of questions like “Why does the Moon look different every night?” and wanted to explain each one in a way they could understand.",
						]);
					}
					await checkAlignment();
				}
				eq(states, [
					[false, false],
					[true, false],
					[true, true],
					[false, true],
					[false, false],
				]);
				const tools = section.locator(".products + .developer-tools");
				eq(await tools.getByRole("heading").innerText(), "Developer tools");
				eq(
					await tools
						.getByRole("link")
						.evaluateAll((links) =>
							links.map((link) => [
								link.querySelector("strong").innerText,
								link.querySelector("span").innerText,
								link.href,
							]),
						),
					[
						[
							"ai-cortex",
							"Give your agents the decisions you made in earlier sessions.",
							"https://github.com/ai-creed/ai-cortex",
						],
						[
							"ai-whisper",
							"Have one agent implement a change and another review it.",
							"https://github.com/ai-creed/ai-whisper",
						],
					],
				);
			} finally {
				await page.close();
			}
		}
	});
}

async function sessions() {
	const expected = [
		{
			row: ["ai-creed", "codex", "Needs you"],
			detailPair: ["ai-creed / homepage", "Use the new portrait or the GitHub photo?"],
		},
		{
			row: ["piirax", "claude", "Working"],
			detailPair: ["piirax / writer-settings", "Running the sign-in tests…"],
		},
		{
			row: ["piirax", "codex", "Ready"],
			detailPair: ["piirax / subtitles", "Both language tracks are ready."],
		},
		{
			row: ["ai-whisper", "claude", "Working"],
			detailPair: ["ai-whisper / run-history", "Checking how paused runs appear…"],
		},
	];
	await withBuiltSite(async (origin) => {
		for (const javaScriptEnabled of [true, false]) {
			const page = await browser.newPage({ javaScriptEnabled });
			try {
				const startupCalls = [];
				const sockets = [];
				page.on("websocket", (socket) => sockets.push(socket.url()));
				page.on("request", (request) => {
					if (
						new URL(request.url()).origin !== origin ||
						["fetch", "xhr", "websocket", "eventsource"].includes(
							request.resourceType(),
						)
					) {
						startupCalls.push(request.url());
					}
				});
				await page.goto(`${origin}/#work`, { waitUntil: "networkidle" });
				const url = page.url();
				const calls = [];
				page.on("request", (request) => calls.push(request.url()));
				const group = page.getByRole("radiogroup", { name: "Choose a session" });
				const radios = group.getByRole("radio");
				const labels = group.locator("label");
				const rows = () =>
					labels.evaluateAll((nodes) =>
						nodes.map((node) =>
							[...node.querySelectorAll("span, small, strong")].map(
								(part) => part.innerText,
							),
						),
					);
				eq(await radios.count(), 4);
				eq(new Set((await rows()).map(([project]) => project)).size, 3);
				const check = async (index, keyboard = false) => {
					const checked = await radios.evaluateAll((nodes) =>
						nodes.flatMap((radio, i) => (radio.checked ? [i] : [])),
					);
					eq(checked, [index]);
					eq(
						await group
							.locator(".session-detail:visible")
							.locator("span")
							.allInnerTexts(),
						expected[index].detailPair,
					);
					eq(
						await rows(),
						expected.map(({ row }) => row),
					);
					for (const [i, { row }] of expected.entries()) {
						eq(
							await group
								.getByRole("radio", {
									name: row.join(" "),
									exact: true,
									checked: index === i,
								})
								.count(),
							1,
						);
						ok(await labels.nth(i).locator("strong").evaluate(visible));
					}
					if (keyboard) {
						ok(
							await radios
								.nth(index)
								.evaluate((radio) => document.activeElement === radio),
						);
						ok(
							await labels
								.nth(index)
								.evaluate(
									(label) => getComputedStyle(label).outlineStyle !== "none",
								),
						);
					}
					eq(page.url(), url);
				};
				await check(0);
				for (const index of [1, 2, 3, 0]) {
					await labels.nth(index).click();
					await check(index);
				}
				await page.getByRole("link", { name: "Phingoo", exact: true }).focus();
				await page.keyboard.press("Shift+Tab");
				await check(0, true);
				for (const index of [1, 2, 3, 0]) {
					await page.keyboard.press("ArrowDown");
					await check(index, true);
				}
				await page.keyboard.press("ArrowUp");
				await check(3, true);
				await page.waitForLoadState("networkidle");
				eq(startupCalls, []);
				eq(calls, []);
				eq(sockets, [], "Session demo opened a WebSocket");
			} finally {
				await page.close();
			}
		}
	});
}

const marsTitles = {
	en: "Why are sunsets on Mars blue?",
	vi: "Vì sao hoàng hôn trên Sao Hỏa lại có màu xanh?",
};
const marsFirstCues = {
	en: "On the Red Planet, the sunset is blue.\nIt's like Earth's sky, worn inside out.",
	vi: "Sao Hỏa được gọi là Hành tinh Đỏ, tại vì\nđất ở đó có nhiều chất giống như gỉ sắt.",
};

async function checkMarsTitle(title, language) {
	eq(
		[await title.innerText(), await title.getAttribute("lang")],
		[marsTitles[language], language],
	);
}

async function checkMarsPlayback(dialog, origin, language) {
	const url = `${origin}/portfolio/mars-${language}.webm`;
	const video = dialog.locator("video");
	await video
		.page()
		.waitForFunction(
			({ node, url }) => !node.paused && node.currentSrc === url && node.readyState >= 3,
			{ node: await video.elementHandle(), url },
		);
	eq(
		await video.evaluate((node) => [node.closest("dialog").open, node.paused, node.currentSrc]),
		[true, false, url],
	);
	eq(await dialog.getAttribute("aria-label"), marsTitles[language]);
	eq(await video.getAttribute("aria-label"), marsTitles[language]);
	eq(await dialog.getByRole("button", { pressed: true }).allInnerTexts(), [
		language.toUpperCase(),
	]);
	await checkMarsTitle(dialog.locator("[data-mars-title]"), language);
	eq(
		await video.evaluate((node) => [
			node.controls,
			node.playsInline,
			node.poster,
			node.preload,
			node.autoplay,
			node.controlsList.contains("nofullscreen"),
		]),
		[true, true, `${origin}/portfolio/mars.webp`, "none", false, false],
	);
	eq(
		await video
			.locator("track")
			.evaluateAll((tracks) =>
				tracks.map((track) => [
					track.kind,
					track.srclang,
					track.src,
					track.default,
					track.track.mode,
				]),
			),
		[["captions", language, `${origin}/portfolio/${language}.vtt`, false, "disabled"]],
	);
	const track = video.locator("track");
	await track.evaluate((node) => {
		node.track.mode = "showing";
	});
	await video
		.page()
		.waitForFunction((node) => node.readyState === 2, await track.elementHandle());
	const cues = await track.evaluate((node) => {
		const cues = Array.from(node.track.cues, (cue) => cue.text);
		node.track.mode = "disabled";
		return cues;
	});
	eq([cues[0], cues.length], [marsFirstCues[language], language === "en" ? 16 : 25]);
}

async function checkMarsVisit(page, origin, path, { trigger, first, keyboard, escape }) {
	const root = page.locator("[data-mars]").first();
	const card = root.locator(":scope > :not(dialog) [data-mars-title]");
	const dialog = root.getByRole("dialog");
	const video = root.locator("video");
	const mediaHits = [];
	const externalHits = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (
			/\.(webm|vtt|mp4|mp3|ogg|wav)$/.test(url.pathname) ||
			request.resourceType() === "media"
		)
			mediaHits.push(url.pathname);
		if (url.origin !== origin) externalHits.push(request.url());
	});
	await page.addInitScript(() => {
		window.marsCalls = [];
		for (const action of ["play", "pause"]) {
			const method = HTMLMediaElement.prototype[action];
			HTMLMediaElement.prototype[action] = function (...args) {
				if (!this.closest("[data-mars]")) return method.apply(this, args);
				const source = this.getAttribute("src");
				const before = this.currentTime;
				const result = method.apply(this, args);
				// Native pause finalizes the media clock before the close handler continues.
				window.marsCalls.push([
					action,
					source,
					action === "pause" ? this.currentTime : before,
				]);
				return result;
			};
		}
	});
	await page.goto(origin + path);
	const opener = root.getByRole("button", { name: trigger, exact: true });
	await opener.waitFor({ timeout: 2000 }).catch(() => {
		throw new Error(`Missing player action: ${trigger}`);
	});
	await checkMarsTitle(card, "en");
	if (path === "/") {
		eq(
			await page
				.locator("script")
				.evaluateAll((nodes) =>
					nodes.map((node) => [
						node.getAttribute("src"),
						node.defer,
						node.type,
						node.textContent,
					]),
				),
			[["/piirax-player.js", true, "", ""]],
		);
		eq(await page.locator("iframe, embed, object").count(), 0);
	}
	const activate = async (control) => {
		if (keyboard) {
			await control.focus();
			await page.keyboard.press("Enter");
		} else await control.click();
	};
	await activate(root.getByRole("button", { name: first.toUpperCase(), exact: true }));
	await checkMarsTitle(card, first);
	eq([mediaHits, externalHits, await page.evaluate(() => window.marsCalls)], [[], [], []]);
	await opener.scrollIntoViewIfNeeded();
	const beforeOpen = await page.evaluate(() => scrollY);
	await activate(opener);
	await checkMarsPlayback(dialog, origin, first);
	const second = first === "en" ? "vi" : "en";
	await page.evaluate(() => {
		window.marsCalls.length = 0;
	});
	await activate(dialog.getByRole("button", { name: second.toUpperCase(), exact: true }));
	await checkMarsPlayback(dialog, origin, second);
	await checkMarsTitle(card, second);
	const secondSrc = `/portfolio/mars-${second}.webm`;
	const [oldPause, newPlay] = await page.evaluate(() => window.marsCalls);
	eq(oldPause.slice(0, 2), ["pause", `/portfolio/mars-${first}.webm`]);
	eq(newPlay, ["play", secondSrc, 0]);

	const dismiss = async () => {
		if (escape) await page.keyboard.press("Escape");
		else await activate(dialog.getByRole("button", { name: "Close", exact: true }));
		await dialog.waitFor({ state: "hidden" });
		eq(await video.evaluate((node) => [node.paused, scrollY]), [true, beforeOpen]);
		ok(await opener.evaluate((node) => node === document.activeElement));
	};
	await page.waitForFunction(
		() => document.querySelector("[data-mars] video").currentTime >= 0.25,
	);
	await dismiss();
	const [pauseAction, pausedSrc, pausedAt] = await page.evaluate(() => window.marsCalls.at(-1));
	eq([pauseAction, pausedSrc], ["pause", secondSrc]);
	ok(pausedAt >= 0.25, "The clip should have advanced before dismissal");
	await activate(opener);
	await checkMarsPlayback(dialog, origin, second);
	eq(
		await page.evaluate(() => window.marsCalls.at(-1)),
		["play", secondSrc, pausedAt],
		"Playback should resume at the recorded pause time",
	);
	await video.evaluate((node) => {
		node.currentTime = node.duration - 0.15;
	});
	await page.waitForFunction((node) => node.ended, await video.elementHandle());
	await dismiss();
	await activate(opener);
	await checkMarsPlayback(dialog, origin, second);
	eq(await page.evaluate(() => window.marsCalls.at(-1)), ["play", secondSrc, 0]);
	await dismiss();
	const closedCalls = await page.evaluate(() => window.marsCalls.length);
	await activate(root.getByRole("button", { name: first.toUpperCase(), exact: true }));
	await checkMarsTitle(card, first);
	eq(await page.evaluate(() => window.marsCalls.length), closedCalls);
	eq(await video.evaluate((node) => [node.paused, node.getAttribute("src")]), [true, secondSrc]);
	await activate(opener);
	await checkMarsPlayback(dialog, origin, first);
	eq(await page.evaluate(() => window.marsCalls.at(-1)), [
		"play",
		`/portfolio/mars-${first}.webm`,
		0,
	]);
	await page.reload();
	await checkMarsTitle(card, "en");
}

async function checkMarsFullscreen(origin, path) {
	for (const [width, height, mobile] of [
		[1440, 900, false],
		[390, 844, true],
	]) {
		const page = await browser.newPage({
			viewport: { width, height },
			isMobile: mobile,
			hasTouch: mobile,
		});
		try {
			await page.goto(origin + path);
			const root = page.locator("[data-mars]").first();
			await root.getByRole("button", { name: "Watch", exact: true }).click();
			const dialog = root.getByRole("dialog");
			const cdp = await page.context().newCDPSession(page);
			await cdp.send("DOM.enable");
			for (const language of ["en", "vi"]) {
				await dialog
					.getByRole("button", { name: language.toUpperCase(), exact: true })
					.click();
				await checkMarsPlayback(dialog, origin, language);
				const video = dialog.locator("video");
				await page.waitForFunction(
					(node) => node.currentTime >= 0.5,
					await video.elementHandle(),
				);
				const track = video.locator("track");
				await track.evaluate((node) => {
					node.track.mode = "showing";
				});
				await page.waitForFunction(
					(node) => node.track.activeCues.length > 0,
					await track.elementHandle(),
				);
				eq(
					await track.evaluate((node) => {
						const cue = node.track.activeCues[0];
						const current = node.parentElement.currentTime;
						node.track.mode = "disabled";
						return [cue.text, cue.startTime <= current && current <= cue.endTime];
					}),
					[marsFirstCues[language], true],
				);
				const bounds = await video.boundingBox();
				await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height - 24);
				const { nodes } = await cdp.send("DOM.getFlattenedDocument", {
					depth: -1,
					pierce: true,
				});
				const fullscreen = nodes.find((node) =>
					node.attributes?.includes("-webkit-media-controls-fullscreen-button"),
				);
				ok(fullscreen, "The browser should provide a native fullscreen control");
				const { model } = await cdp.send("DOM.getBoxModel", { nodeId: fullscreen.nodeId });
				const [left, top, , , right, bottom] = model.content;
				const [x, y] = [(left + right) / 2, (top + bottom) / 2];
				if (mobile) await page.touchscreen.tap(x, y);
				else await page.mouse.click(x, y);
				await page.waitForFunction(
					() => document.fullscreenElement?.localName === "video",
					null,
					{ timeout: 5000 },
				);
				await page.evaluate(() => document.exitFullscreen());
			}
		} finally {
			await page.close();
		}
	}
}

async function checkMarsPage(origin, path, options = {}) {
	for (const trigger of ["Play the Mars episode", "Watch"]) {
		for (const first of ["en", "vi"]) {
			for (const keyboard of [false, true]) {
				for (const escape of [false, true]) {
					const page = await browser.newPage(options);
					page.setDefaultTimeout(5000);
					try {
						await checkMarsVisit(page, origin, path, {
							trigger,
							first,
							keyboard,
							escape,
						});
					} catch (error) {
						throw new Error(
							`${path} ${trigger}, ${first}, keyboard=${keyboard}, Escape=${escape}`,
							{ cause: error },
						);
					} finally {
						await page.close();
					}
				}
			}
		}
	}
	const blocked = await browser.newPage(options);
	try {
		await blocked.addInitScript(() => {
			HTMLMediaElement.prototype.play = () =>
				Promise.reject(new DOMException("Blocked", "NotAllowedError"));
		});
		await blocked.goto(origin + path);
		const root = blocked.locator("[data-mars]").first();
		await root.getByRole("button", { name: "VI", exact: true }).click();
		await root.getByRole("button", { name: "Watch", exact: true }).click();
		const video = root.getByRole("dialog").locator("video");
		ok(await video.isVisible());
		eq(await video.evaluate((node) => [node.paused, node.controls, node.src]), [
			true,
			true,
			`${origin}/portfolio/mars-vi.webm`,
		]);
	} finally {
		await blocked.close();
	}
	const noScript = await browser.newPage({ ...options, javaScriptEnabled: false });
	try {
		await noScript.goto(origin + path);
		const root = noScript.locator("[data-mars]").first();
		eq(await root.getByRole("button").count(), 0);
		eq(await root.getByRole("link").allInnerTexts(), ["EN", "VI"]);
		for (const lang of ["en", "vi"]) {
			const href = `/portfolio/mars-${lang}.webm`;
			const link = root.getByRole("link", { name: lang.toUpperCase(), exact: true });
			eq(await link.getAttribute("href"), href);
			const response = await noScript.request.get(origin + href, {
				headers: { Range: "bytes=0-3" },
			});
			eq(
				[
					response.status(),
					response.headers()["content-type"],
					(await response.body()).toString("hex"),
				],
				[206, "video/webm", "1a45dfa3"],
			);
			await link.click();
			await noScript.waitForURL(origin + href);
			await noScript.waitForFunction(() => {
				const video = document.querySelector("video");
				return video?.controls && video.videoWidth === 720 && video.videoHeight === 1280;
			});
			await noScript.goBack();
		}
	} finally {
		await noScript.close();
	}
	await checkMarsFullscreen(origin, path);
}

async function waitForPaint(page) {
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
	);
}

async function checkPlayerViewport(origin, width, height) {
	const page = await browser.newPage({ viewport: { width, height } });
	try {
		await page.goto(origin);
		const watch = page.getByRole("button", { name: "Watch", exact: true });
		const dialog = page.getByRole("dialog");
		await page.evaluate(() => document.fonts.ready);
		await watch.evaluate((node) => node.scrollIntoView({ block: "center" }));
		const before = await page.evaluate(() => scrollY);
		for (const language of ["EN", "VI"]) {
			await watch.click();
			await dialog.getByRole("button", { name: language, exact: true }).click();
			const clipped = await dialog.evaluate((root) => {
				const box = root.getBoundingClientRect();
				const controls = root.querySelectorAll("button, video, [data-mars-title]");
				return [...controls]
					.filter((node) => {
						const rect = node.getBoundingClientRect();
						return (
							rect.left < box.left ||
							rect.right > box.right ||
							rect.top < box.top ||
							rect.bottom > box.bottom ||
							!rect.height
						);
					})
					.map((node) => node.textContent || node.localName);
			});
			eq(clipped, [], `${width}×${height} ${language} dialog overflow`);
			eq(await page.evaluate(() => scrollY), before, "Language change moved the page");
			await page.mouse.move(2, 2);
			await page.mouse.wheel(0, 500);
			await waitForPaint(page);
			eq(await page.evaluate(() => scrollY), before, "Backdrop scroll moved the page");
			if (language === "EN") await dialog.getByRole("button", { name: "Close" }).click();
			else await page.keyboard.press("Escape");
			eq(await watch.evaluate((el) => [scrollY, document.activeElement === el]), [
				before,
				true,
			]);
		}
	} finally {
		await page.close();
	}
}

async function player() {
	await withBuiltSite(async (origin) => {
		for (const [width, height] of [
			[568, 320],
			[844, 390],
			[390, 844],
		]) {
			await checkPlayerViewport(origin, width, height);
		}
		await checkMarsPage(origin, "/");
	});
}

const budgetGuard = fileURLToPath(new URL("./check-homepage-budget.mjs", import.meta.url));
const playerURL = "/piirax-player.js";
const playerTag = `<script src="${playerURL}"></script>`;

async function runBudget(body, assets) {
	const root = await mkdtemp(join(process.env.PORTFOLIO_TEST_ROOT, "budget-"));
	const dist = join(root, "dist");
	const html = `<!doctype html><html><head><title>Budget</title></head><body>${body}</body></html>`;
	for (const [file, contents] of Object.entries({ ...assets, "index.html": html })) {
		const path = join(dist, file);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, contents);
	}
	const { error, status, stdout, stderr } = spawnSync(process.execPath, [budgetGuard], {
		cwd: root,
		encoding: "utf8",
	});
	if (error) throw error;
	return { html, status, stdout, stderr };
}

async function budget() {
	const js = "/* Player fixture */";
	const assets = { "piirax-player.js": js };
	for (const tag of [
		playerTag,
		`<script src='${playerURL}'></script>`,
		`<script src=${playerURL}></script>`,
	]) {
		const { html, status, stdout, stderr } = await runBudget(tag, assets);
		eq(status, 0, `${tag}\n${stderr}`);
		const playerRows = [...stdout.matchAll(/^\s*(\d+) {2}\/piirax-player\.js$/gm)].map((row) =>
			Number(row[1]),
		);
		const total = Number(stdout.match(/^\s*(\d+) {2}TOTAL \(limit 262144\)$/m)?.[1]);
		eq(playerRows, [gzipSync(js).length]);
		eq(total, gzipSync(html).length + gzipSync(js).length);
		match(stdout, /check:budget ok/);
	}

	const contract = /exactly one empty <script> with src="\/piirax-player\.js"/;
	const failures = [];
	for (const [name, markup, files, diagnostic] of [
		["absent tag", "", assets, contract],
		["script in template only", `<template>${playerTag}</template>`, assets, contract],
		["script in noscript only", `<noscript>${playerTag}</noscript>`, assets, contract],
		["missing script", playerTag, {}, /referenced but missing from dist: \/piirax-player\.js/],
		["duplicate tag", playerTag.repeat(2), assets, contract],
		["inline alone", "<script>void 0</script>", assets, contract],
		["inline beside player", `${playerTag}<script>void 0</script>`, assets, contract],
		["body inside src tag", `<script src=${playerURL}>void 0</script>`, assets, contract],
		[
			"alternate local script",
			"<script src='/alternate.js'></script>",
			{ ...assets, "alternate.js": js },
			contract,
		],
		["query suffix", `<script src=${playerURL}?v=1></script>`, assets, contract],
		[
			"remote script",
			`<script src='https://example.com${playerURL}'></script>`,
			assets,
			/external automatically fetched resources are forbidden: https:\/\/example\.com\/piirax-player\.js/,
		],
		[
			"external image",
			`${playerTag}<img src='https://example.com/image.png'>`,
			assets,
			/external automatically fetched resources are forbidden: https:\/\/example\.com\/image\.png/,
		],
		[
			"external fallback image",
			`${playerTag}<noscript><img src="https://example.com/image.png"></noscript>`,
			assets,
			/external automatically fetched resources are forbidden: https:\/\/example\.com\/image\.png/,
		],
		[
			"missing fallback image",
			`${playerTag}<noscript><img src=/fallback-missing.png></noscript>`,
			assets,
			/referenced but missing from dist: \/fallback-missing\.png/,
		],
		[
			"external document base",
			`<base href="https://example.com/">${playerTag}`,
			assets,
			/external document base.*https:\/\/example\.com\//,
		],
		[
			"missing image",
			`${playerTag}<img src=/image.png>`,
			assets,
			/referenced but missing from dist: \/image\.png/,
		],
		[
			"event handler",
			`${playerTag}<button onClick='void 0'>Click</button>`,
			assets,
			/inline event handler.*onclick/,
		],
		[
			"modulepreload",
			`${playerTag}<link href=/alternate.js rel='modulepreload'>`,
			{ ...assets, "alternate.js": js },
			/additional script load.*modulepreload/,
		],
		[
			"script preload",
			`${playerTag}<link rel=preload as=script href=/alternate.js>`,
			{ ...assets, "alternate.js": js },
			/additional script load.*preload/,
		],
	]) {
		const { status, stderr } = await runBudget(markup, files);
		if (status !== 1 || !diagnostic.test(stderr)) failures.push({ name, status, stderr });
	}
	eq(failures, []);

	const retainedAssets = {
		...assets,
		"base.css": '@import "css/nested.css";',
		"css/nested.css": '.example { background: url("../background.png"); }',
		"background.png": "Background",
		"inline.png": "Inline background",
		"fallback.png": "Fallback",
		"fallback/portrait.png": "No-script portrait",
		"small.png": "Small",
		"large.png": randomBytes(1024),
		"poster.png": "Poster",
		"font.woff2": "Font",
		"favicon.ico": "Default icon",
		"icon.png": "Linked icon",
		"unused.webm": "Media fetched only on demand",
	};
	const retainedMarkup = `<base href="/fallback/">${playerTag}
		<link href='/base.css' rel=stylesheet>
		<link rel=preload href=/font.woff2 as=font>
		<link rel=icon href=/icon.png>
		<img src=/fallback.png srcset='/small.png 1x, /large.png 2x'>
		<noscript><img src="portrait.png"></noscript>
		<div style='background: url(/inline.png)'></div>
		<video preload=none poster=/poster.png src=/unused.webm></video>`;
	const retained = await runBudget(retainedMarkup, retainedAssets);
	eq(retained.status, 0, retained.stderr);
	const expectedRows = Object.entries({ ...retainedAssets, "index.html": retained.html })
		.filter(([file]) => !["small.png", "unused.webm"].includes(file))
		.map(([file, contents]) => [`/${file}`, gzipSync(contents).length]);
	const retainedRows = [...retained.stdout.matchAll(/^\s*(\d+) {2}(\/\S+)$/gm)].map(
		([, size, file]) => [file, Number(size)],
	);
	eq(retainedRows.sort(), expectedRows.sort());

	const largeJs = `/* ${randomBytes(32_000).toString("base64")} */`;
	const filler = `<!-- ${randomBytes(248_000).toString("base64")} -->`;
	const { html, status, stderr } = await runBudget(playerTag + filler, {
		"piirax-player.js": largeJs,
	});
	const htmlGzip = gzipSync(html).length;
	const total = htmlGzip + gzipSync(largeJs).length;
	ok(htmlGzip <= 262_144 && total > 262_144, `html=${htmlGzip}, total=${total}`);
	eq(status, 1);
	match(stderr, new RegExp(`${total} > 262144 bytes gzip`));

	await withBuiltSite(async (origin, dist) => {
		const script = await readFile(join(dist, playerURL), "utf8");
		ok(!/\bimport\s*(?:[({*.'"]|[\w$])/.test(script), "The player imports another module");
		ok(
			!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\b/.test(script),
			"Unexpected network API in the player",
		);
		match(script, /document\.querySelectorAll\("\[data-mars\]"\)\.forEach\(initPlayer\)/);
		const page = await browser.newPage();
		try {
			const scriptRequests = [];
			page.on("request", (request) => {
				if (request.resourceType() === "script")
					scriptRequests.push(request.url().replace(origin, ""));
			});
			await page.goto(`${origin}/`, { waitUntil: "networkidle" });
			eq(scriptRequests, [playerURL]);
			const sessions = page.getByRole("radiogroup", { name: "Choose a session" });
			const session = sessions.getByRole("radio").nth(1);
			await sessions.locator("label").nth(1).click();
			ok(await session.isChecked());
			const mars = page.locator("[data-mars]");
			await mars.getByRole("button", { name: "Watch", exact: true }).click();
			await checkMarsPlayback(mars.getByRole("dialog"), origin, "en");
			await page.keyboard.press("Escape");
			await page.waitForLoadState("networkidle");
			eq(scriptRequests, [playerURL]);
		} finally {
			await page.close();
		}
	});
}

const canonicalSite = "https://ai-creed.dev";

async function checkPublication(built, expected, hidden = []) {
	return withBrowserSite(built, async (origin, dist) => {
		const files = await distFiles(dist);
		const diskRoutes = files
			.map(([path]) => path)
			.filter((path) => path.startsWith("writing/") && path.endsWith("/index.html"))
			.map((path) => `/${path.slice(0, -"index.html".length)}`)
			.sort();
		const sitemapRoutes = files
			.filter(([path]) => /^sitemap.*\.xml$/.test(path))
			.flatMap(([, bytes]) => Array.from(bytes.toString().matchAll(/<loc>([^<]+)<\/loc>/g)))
			.map(([, href]) => new URL(href).pathname)
			.filter((path) => path.startsWith("/writing"))
			.sort();
		for (const [path, bytes] of files) {
			for (const marker of [...hidden, "55 hours without steering"]) {
				ok(!path.includes(marker) && !bytes.includes(marker), `${marker} in ${path}`);
			}
		}
		const ordered = expected.map(writingHref);
		const routes = [...ordered].sort();
		const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
		try {
			await page.goto(origin);
			const writing = page.locator("#writing");
			const hrefs = await writing
				.locator("a")
				.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
			eq([diskRoutes, sitemapRoutes, hrefs], [routes, routes, ordered]);
			eq(
				await page.locator('link[rel="canonical"]').getAttribute("href"),
				`${canonicalSite}/`,
			);
			const order = await page
				.locator("body > header, main > div > section, body > footer")
				.evaluateAll((elements) =>
					elements.map((element) =>
						element.localName === "section" ? element.id || "intro" : element.localName,
					),
				);
			eq(order, [
				"header",
				"intro",
				"work",
				...(expected.length ? ["writing"] : []),
				"about",
				"footer",
			]);
			const nav = page.getByRole("navigation", { name: "Main" });
			eq(
				[
					await writing.count(),
					await nav.getByRole("link", { name: "Writing", exact: true }).count(),
				],
				expected.length ? [1, 1] : [0, 0],
			);
			if (expected.length) {
				const [latest, ...older] = expected;
				eq(
					await nav
						.locator('a[href^="/#"]')
						.evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
					["/#work", "/#writing", "/#about"],
				);
				eq(
					await writing
						.getByRole("link", { name: /Read the article/ })
						.evaluateAll((links) =>
							links.map((link) => [
								link.getAttribute("href"),
								link.querySelector("h3").textContent,
								link.querySelector("p").textContent,
								link.querySelector("span").firstChild.textContent.trim(),
							]),
						),
					[
						[
							writingHref(latest),
							latest.title,
							journalExcerpt(latest),
							"Read the article",
						],
					],
				);
				eq(await writing.locator("ul").count(), Number(Boolean(older.length)));
				eq(
					await writing
						.locator("li")
						.evaluateAll((rows) =>
							rows.map((row) => [
								row.querySelector("a").getAttribute("href"),
								row.innerText.replace(/\s+/g, " ").trim(),
								row.querySelector("time").textContent,
							]),
						),
					older.map((post) => [
						writingHref(post),
						`${post.title} ${post.date}`.replace(/\s+/g, " ").trim(),
						post.date,
					]),
				);
				eq(await writing.locator("img").count(), 0);
				for (const viewport of [1440, 390]) {
					await page.setViewportSize({ width: viewport, height: 900 });
					const edges = await page
						.locator("#writing, #about")
						.evaluateAll((sections) =>
							sections.map((section) =>
								Array.from(
									section.children,
									(child) => child.getBoundingClientRect().left,
								),
							),
						);
					eq(edges[0], edges[1]);
				}
				for (const [name, id] of [
					["Work", "work"],
					["Writing", "writing"],
					["About", "about"],
				]) {
					await jump(page, nav.getByRole("link", { name, exact: true }), id);
				}
				for (const post of expected) {
					const route = writingHref(post);
					await page.goto(origin + route);
					eq(
						await page.locator('link[rel="canonical"]').getAttribute("href"),
						canonicalSite + route,
					);
					eq(await page.locator("h1").textContent(), post.title.replace(/\r\n/g, "\n"));
				}
			}
		} finally {
			await page.close();
		}
	});
}

async function publication() {
	await checkPublication(await buildCase({}, instant), []);
	await checkPublication(await buildCase(privateFiles, instant), [], privateMarkers);
	await checkPublication(await buildCase(futureFiles, instant), [], futureMarkers);
	const assetName = "journal-demotion-asset";
	const assetPath = `src/content/writing/${assetName}.png`;
	const asset = await sharp({
		create: { width: 192, height: 96, channels: 3, background: "#37acde" },
	})
		.png()
		.toBuffer();
	const body = `import { Image } from "astro:assets";\nimport image from "./${assetName}.png";\n\n<Image src={image} alt="Publication asset fixture" width={144} />\n\n${journalBody(journal.boundary)}`;
	const single = await buildCase(
		{
			...journalDocument(journal.boundary, instant, "single.mdx", body),
			[assetPath]: asset,
		},
		instant,
	);
	await checkPublication(single, [journal.boundary]);
	const optimized = (await distFiles(single.dist)).filter(
		([path]) => path.includes(assetName) && path.endsWith(".webp"),
	);
	eq(optimized.length, 1);
	const demoted = await buildCase(
		document({
			...source(journal.boundary.slug, { published: false }, "single.mdx"),
			body,
		}),
		instant,
		single.root,
	);
	await checkPublication(
		demoted,
		[],
		[assetName, "Publication asset fixture", journalBody(journal.boundary)],
	);
	for (const [path, bytes] of await distFiles(demoted.dist)) {
		ok(
			!optimized.some(
				([publicPath, publicBytes]) => path === publicPath || bytes.includes(publicBytes),
			),
			path,
		);
	}
	await checkPublication(await buildCase(journalMany, instant), journalOrder);
	const mixed = await buildCase({ ...journalMany, ...privateFiles, ...futureFiles }, instant);
	await checkPublication(mixed, journalOrder, [...privateMarkers, ...futureMarkers]);
	const eligible = await buildCase({}, later, mixed.root);
	await checkPublication(eligible, [journal.scheduled, ...journalOrder], privateMarkers);
	const renamed = { ...journal.boundary, title: "New fixture title" };
	await checkPublication(
		await buildCase(journalDocument(renamed, instant), later, mixed.root),
		[journal.scheduled, renamed, ...journalOrder.slice(1)],
		privateMarkers,
	);
}

async function checkReplyInteraction(page, reply) {
	const context = page.context();
	const requests = [];
	const intercept = async (route) => {
		const request = route.request();
		requests.push([request.method(), new URL(request.url()).pathname]);
		await route.abort();
	};
	await reply.scrollIntoViewIfNeeded();
	await page.waitForLoadState("networkidle");
	await context.route("**/*", intercept);
	try {
		await reply.click();
		await page.waitForTimeout(500);
		eq(requests, [], "Reply by email triggered a network request");
		eq(
			await page.evaluate(() => document.documentElement.dataset.replyTestSubmissions),
			undefined,
			"Reply by email submitted a form",
		);
		eq(
			await page.evaluate(() => document.documentElement.dataset.replyTestPrevented),
			"true",
			"The test must prevent the mail link's default action",
		);
	} finally {
		await context.unroute("**/*", intercept);
	}
}

async function article() {
	await withBrowserSite(
		await buildCase({ ...journalMany, ...futureFiles }, later),
		async (origin) => {
			const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
			await page.addInitScript(() => {
				window.addEventListener(
					"click",
					(event) => {
						if (event.target.closest?.('a[href^="mailto:"]')) {
							event.preventDefault();
							document.documentElement.dataset.replyTestPrevented = "true";
						}
					},
					{ capture: true },
				);
				window.addEventListener(
					"submit",
					(event) => {
						event.preventDefault();
						document.documentElement.dataset.replyTestSubmissions = "true";
					},
					{ capture: true },
				);
			});
			try {
				for (const post of [journal.scheduled, ...journalOrder]) {
					const href = writingHref(post);
					eq((await page.goto(origin + href)).status(), 200, href);
					const title = post.title.replace(/\r\n/g, "\n");
					eq(await page.title(), `${title.replace("\n", " ")} · Vu Phan`);
					for (const [selector, value] of [
						['meta[name="description"]', journalExcerpt(post)],
						['meta[property="og:description"]', journalExcerpt(post)],
						['meta[property="og:url"]', canonicalSite + href],
						['meta[property="og:image"]', canonicalSite + "/og-home.png"],
						['meta[name="twitter:image"]', canonicalSite + "/og-home.png"],
					]) {
						eq(await page.locator(selector).getAttribute("content"), value);
					}
					eq(
						await page.locator('link[rel="canonical"]').getAttribute("href"),
						canonicalSite + href,
					);
					eq(await page.locator("header#top, main, footer.portfolio-footer").count(), 3);
					eq(await page.locator("main").count(), 1);
					const heading = page.getByRole("heading", { level: 1 });
					eq(await heading.textContent(), title);
					eq(
						await heading.locator("span").allTextContents(),
						post === journal.boundary ? ["One"] : [],
					);
					if (post === journal.boundary) {
						eq(
							await heading.locator("span").evaluate((span) => {
								const style = getComputedStyle(span);
								return [style.textDecorationLine, style.textDecorationColor];
							}),
							["underline", "rgb(118, 25, 25)"],
						);
					}
					eq(await page.locator("main time").textContent(), post.date);
					ok(
						await page
							.locator('main img[src="/portfolio/vu-small.webp"]')
							.evaluate(visible),
					);
					ok(await page.getByText("Vu Phan", { exact: true }).evaluate(visible));
					ok(await page.getByText(journalBody(post), { exact: true }).evaluate(visible));
					const links = page.getByRole("link", { name: "Back to Writing", exact: true });
					eq(await links.count(), 2);
					const reply = page.getByRole("link", { name: "Reply by email", exact: true });
					eq(await page.locator('main a[href^="mailto:"]').count(), 1);
					eq(await reply.count(), 1);
					checkMail(
						await reply.getAttribute("href"),
						post.subject ?? `Re: ${post.title}`,
					);
					const [back, replyBox] = await Promise.all([
						links.last().boundingBox(),
						reply.boundingBox(),
					]);
					ok(replyBox.x > back.x + back.width && Math.abs(replyBox.y - back.y) <= 2);
					const edges = await Promise.all(
						[
							links.first(),
							heading,
							page.locator("main time").locator(".."),
							page.getByText(journalBody(post), { exact: true }),
						].map((locator) => locator.boundingBox()),
					);
					ok(edges.every(({ x }) => x === edges[0].x));
					eq(await heading.evaluate((element) => element.clientWidth), 824);
					eq(await page.locator("form, [data-reaction], [data-comment]").count(), 0);
					await checkReplyInteraction(page, reply);
					eq(await reply.getAttribute("onclick"), null);
					const toTop = page.getByRole("link", { name: "Back to top" });
					await jump(page, toTop, "top");
					eq(new URL(page.url()).pathname, href);
					for (const position of [0, 1]) {
						await page.goto(origin + href);
						await jump(page, links.nth(position), "writing");
						eq(new URL(page.url()).pathname, "/");
					}
				}
			} finally {
				await page.close();
			}
		},
	);
	const { replyHref, titleParts } = await import("../src/lib/article.ts");
	for (const newline of ["\r", "\n", "\r\n"]) {
		checkMail(replyHref(`First${newline}Second`), "Re: First Second");
	}
	checkMail(replyHref("Việt Nam & C++: 50%?"), "Re: Việt Nam & C++: 50%?");
	eq(titleParts("One One", "One"), ["", "One", " One"]);
	for (const emphasis of [undefined, "", "one"]) {
		eq(titleParts("One One", emphasis), ["One One", "", ""]);
	}
}

function checkMail(href, subject) {
	const url = new URL(href);
	eq([url.protocol, url.pathname], ["mailto:", "vu.phan@ai-creed.dev"]);
	eq([...url.searchParams], [["subject", subject]]);
	eq(url.search, "?subject=" + encodeURIComponent(subject));
}

const sectionLabels = [
	"Repeat heading",
	"Repeat heading",
	"A long section heading with enough words to wrap within the desktop rail and the mobile contents panel",
	"Inline code & emphasis",
	"Việt Nam Đà Nẵng",
	"Main",
	"Top",
];

async function sectionTarget(page, id) {
	await page.waitForURL((url) => decodeURIComponent(url.hash) === `#${id}`);
	await page.waitForFunction((id) => {
		const { top, bottom } = document.getElementById(id).getBoundingClientRect();
		return bottom > 0 && top < innerHeight;
	}, id);
}

async function sections() {
	const post = { slug: "sections", title: "Section navigation fixture" };
	const short = { slug: "short", title: "Short" };
	const shortBody = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"]
		.map((label) => `## ${label}\n\nText.`)
		.join("\n\n");
	const paragraphs = Array.from(
		{ length: 16 },
		(_, index) =>
			`Paragraph ${index} for measuring the reading position beside the section index.`,
	).join("\n\n");
	const writing = [
		`[Original heading](#repeat-heading) · [Original encoded heading](#vi%E1%BB%87t-nam-%C4%91%C3%A0-n%E1%BA%B5ng) · [Other anchor](#section-repeat-heading)`,
		'<div id="section-repeat-heading" role="region" aria-labelledby="repeat-heading main" aria-describedby="việt-nam-đà-nẵng">Other anchor</div>',
		paragraphs,
		"## Repeat heading",
		paragraphs,
		"### This is not indexed",
		"## Repeat heading",
		paragraphs,
		`## ${sectionLabels[2]}`,
		paragraphs,
		"## Inline `code` & *emphasis*",
		paragraphs,
		'<h2 id="việt-nam-đà-nẵng">Việt Nam <em>Đà Nẵng</em></h2>',
		paragraphs,
		"## Main",
		paragraphs,
		"## Top",
		"Short final section.",
	].join("\n\n");
	await withBrowserSite(
		await buildCase(
			{
				...journalDocument(journal.boundary, instant),
				...journalDocument(post, instant, "sections.mdx", writing),
				...journalDocument(short, instant, "short.md", shortBody),
			},
			instant,
		),
		async (origin) => {
			const url = origin + writingHref(post);
			const fallback = await browser.newPage({
				...articleViewport(390),
				javaScriptEnabled: false,
			});
			try {
				await fallback.goto(origin + writingHref(short));
				await fallback.locator("summary").click();
				await fallback.getByRole("link", { name: "First" }).click();
				await sectionTarget(fallback, "section-first");
				ok(
					await fallback.locator("#section-first").evaluate((node) => {
						const { left, top, width, height } = node.getBoundingClientRect();
						return node.contains(
							document.elementFromPoint(left + width / 2, top + height / 2),
						);
					}),
					"First heading obscured after Contents jump",
				);
			} finally {
				await fallback.close();
			}
			for (const [width, javaScriptEnabled] of [
				[360, true],
				[1279, true],
				[1280, true],
				[1440, true],
				[390, false],
				[1440, false],
			]) {
				const page = await browser.newPage({
					viewport: { width, height: width === 390 ? 844 : 900 },
					javaScriptEnabled,
				});
				try {
					const desktop = width >= 1280;
					const index = page.getByRole("navigation", { name: "Article sections" });
					const summary = page.locator("summary").filter({ hasText: "Contents" });
					const links = index.getByRole("link");
					const menuOpen = () =>
						summary.evaluate((element) => element.parentElement.open);
					await page.goto(origin + writingHref(journal.boundary));
					eq(await page.locator('[aria-label="Article sections"]').count(), 0);
					await page.goto(url);
					eq(await index.isVisible(), desktop);
					eq(await summary.isVisible(), !desktop);
					const reference = {
						390: { title: ["40px", 146], section: "28px", lead: "20.4px" },
						1440: { title: ["72px", 208], section: "37.44px", lead: "25.6px" },
					}[width];
					if (reference) {
						const typography = await page
							.locator("article.reader")
							.evaluate(async (article) => {
								await document.fonts.ready;
								const h1 = article.querySelector("h1");
								return {
									title: [
										getComputedStyle(h1).fontSize,
										Math.round(h1.getBoundingClientRect().top),
									],
									section: getComputedStyle(article.querySelector("h2")).fontSize,
									lead: getComputedStyle(article.querySelector(".prose > p"))
										.fontSize,
								};
							});
						eq(typography, reference, `Article typography at ${width}px`);
					}
					if (width === 390) {
						for (const control of [
							summary,
							page.getByRole("link", { name: "Back to Writing" }).first(),
						]) {
							const { width, height } = await control.boundingBox();
							ok(
								width >= 44 && height >= 44,
								"Article navigation has full phone targets",
							);
						}
					}
					const [column, ...edges] = await Promise.all(
						[
							"article",
							"article h1",
							".byline",
							".prose",
							".article-actions",
							"article a.return-writing",
						].map((selector) => page.locator(selector).first().boundingBox()),
					);
					if (width >= 1060) eq(column.width, 824);
					else ok(Math.abs(column.width - width * 0.88) < 1);
					ok(Math.abs(column.x + column.width / 2 - width / 2) < 1);
					ok(edges.every(({ x }) => x === column.x));
					if (!desktop) {
						const box = await summary.boundingBox();
						ok(box.x > edges.at(-1).x + edges.at(-1).width && box.y === edges.at(-1).y);
						await summary.click();
						eq(await menuOpen(), true);
					}
					const headings = page.locator("article h2");
					eq(await headings.allTextContents(), sectionLabels);
					eq(await links.allTextContents(), sectionLabels);
					ok(
						await links.nth(2).evaluate((link) => {
							const range = document.createRange();
							range.selectNodeContents(link);
							const lines = [...range.getClientRects()];
							const { top, bottom } = link.getBoundingClientRect();
							return (
								lines.length > 1 &&
								link.scrollWidth <= link.clientWidth &&
								lines.every((line) => line.top >= top && line.bottom <= bottom)
							);
						}),
						"Long label wraps within the index",
					);
					const ids = await headings.evaluateAll((nodes) => nodes.map(({ id }) => id));
					eq(ids.slice(0, 2), ["section-repeat-heading-2", "section-repeat-heading-3"]);
					eq(ids.slice(4), ["section-việt-nam-đà-nẵng", "section-main", "section-top"]);
					const region = page.getByRole("region", { name: "Repeat heading Main" });
					eq(await region.count(), 1);
					eq(await region.getAttribute("aria-describedby"), ids[4]);
					const allIds = await page
						.locator("[id]")
						.evaluateAll((nodes) => nodes.map(({ id }) => id));
					eq(new Set(allIds).size, allIds.length);
					for (const [i, id] of ids.entries()) {
						const href = await links.nth(i).getAttribute("href");
						eq(decodeURIComponent(href), `#${id}`);
						if (!javaScriptEnabled) {
							await links.nth(i).click();
							await sectionTarget(page, id);
						}
					}
					eq(
						await page
							.getByText("Original heading", { exact: true })
							.getAttribute("href"),
						"#section-repeat-heading-2",
					);
					eq(
						decodeURIComponent(
							await page.getByText("Original encoded heading").getAttribute("href"),
						),
						"#section-việt-nam-đà-nẵng",
					);
					eq(
						await page.getByRole("link", { name: "Other anchor" }).getAttribute("href"),
						"#section-repeat-heading",
					);
					if (!javaScriptEnabled) continue;
					await page.goto(`${url}#${ids[1]}`);
					await sectionTarget(page, ids[1]);
					await page.reload();
					await sectionTarget(page, ids[1]);
					eq(await headings.evaluateAll((nodes) => nodes.map(({ id }) => id)), ids);
					if (!desktop) {
						await page.goto(url);
						await summary.click();
						await links.first().focus();
						await page.keyboard.press("Escape");
						eq(await menuOpen(), false);
						ok(await summary.evaluate((element) => element === document.activeElement));
						await summary.click();
						await links.first().focus();
						await page.locator("h1").click({ position: { x: 1, y: 1 } });
						eq(await menuOpen(), false);
						ok(await summary.evaluate((element) => element === document.activeElement));
						await summary.press("Enter");
						eq(await menuOpen(), true);
						await links.last().focus();
						await page.keyboard.press("Tab");
						ok(
							await page
								.getByRole("link", { name: "Original heading", exact: true })
								.evaluate((element) => element === document.activeElement),
						);
						eq(await menuOpen(), false, "Tabbing out closes Contents");
					}
					for (const i of [2, 3]) {
						if (!desktop) await summary.click();
						await links.nth(i).click();
						await sectionTarget(page, ids[i]);
						if (!desktop) {
							eq(await menuOpen(), false);
							ok(
								await headings
									.nth(i)
									.evaluate((element) => element === document.activeElement),
							);
						}
					}
					await page.goBack();
					await sectionTarget(page, ids[2]);
					await page.goForward();
					await sectionTarget(page, ids[3]);
					if (desktop) {
						const rail = await index.boundingBox();
						ok(rail.x > column.x + column.width && rail.x + rail.width <= width);
						eq(rail.y, 44);
					}
					const historyBeforeScroll = await page.evaluate(() => [
						location.href,
						history.length,
					]);
					const current = () =>
						page.waitForFunction(() => {
							const body = document.querySelector(".prose");
							const headings = [...body.querySelectorAll("h2")];
							const expected =
								body.getBoundingClientRect().bottom <= innerHeight
									? headings.at(-1)
									: headings
											.filter(
												(h) =>
													h.getBoundingClientRect().top <
													0.36 * innerHeight,
											)
											.at(-1);
							const expectedHref = expected ? `#${expected.id}` : null;
							return [
								...document.querySelectorAll('[aria-label="Article sections"]'),
							].every((index) => {
								const active = [...index.querySelectorAll("[aria-current]")];
								return expectedHref
									? active.length === 1 &&
											decodeURIComponent(active[0].getAttribute("href")) ===
												expectedHref
									: active.length === 0;
							});
						});
					await page.evaluate(() => window.scrollTo(0, 0));
					await current();
					for (const heading of await headings.all()) {
						for (const offset of [2, -2]) {
							await heading.evaluate((h, offset) => {
								const y =
									scrollY +
									h.getBoundingClientRect().top -
									0.36 * innerHeight +
									offset;
								window.scrollTo(0, y);
							}, offset);
							await current();
						}
					}
					await page.evaluate(() =>
						window.scrollTo(0, document.documentElement.scrollHeight),
					);
					await current();
					ok(
						await headings
							.last()
							.evaluate(
								(heading) =>
									heading.getBoundingClientRect().top >= 0.36 * innerHeight,
							),
						"Last section is current at the end, even below the reading threshold",
					);
					await page.setViewportSize({ width: desktop ? 1279 : 1280, height: 950 });
					await current();
					eq(
						await page.evaluate(() => [location.href, history.length]),
						historyBeforeScroll,
					);
				} finally {
					await page.close();
				}
			}
		},
	);
}

const articleViewport = (width) => ({ viewport: { width, height: width <= 400 ? 844 : 900 } });
const articlePlayerScript = 'script[src="/piirax-player.js"]';

async function checkFigureStacking(origin) {
	const page = await browser.newPage();
	try {
		await page.goto(origin + figurePaths.mixed);
		for (const [boundary, earlier, later] of [
			[720, ".article-timeline time", ".article-timeline li p"],
			[680, ".figure-introduction", 'figure[data-kind="video"]'],
			[800, '[data-kind="diagram"] li:first-child', '[data-kind="diagram"] li:nth-child(2)'],
		]) {
			for (const width of [boundary, boundary + 1]) {
				await page.setViewportSize({ width, height: 900 });
				const [start, end] = await Promise.all(
					[earlier, later].map((selector) =>
						page.locator(selector).first().boundingBox(),
					),
				);
				eq(
					end.y >= start.y + start.height - 1,
					width <= boundary,
					`${earlier} at ${width}px`,
				);
			}
		}
	} finally {
		await page.close();
	}
}

async function checkStillFigure(page, { kind, label, caption, alternative }) {
	const figure = page.locator(`figure[data-kind="${kind}"]`);
	const still = figure.locator("[data-figure-still]");
	const trigger = figure.getByRole("button", { name: `Zoom ${label}`, exact: true });
	const dialog = figure.getByRole("dialog", { name: label, exact: true });
	eq(await figure.locator("figcaption").innerText(), caption);
	if (kind === "diagram") ok(await still.getByText(alternative, { exact: true }).isVisible());
	else ok(await still.getByRole("img", { name: alternative, exact: true }).isVisible());
	const original = await still.elementHandle();
	const diagramSize = () =>
		still
			.locator("li")
			.first()
			.evaluate((node) => {
				const bounds = node.getBoundingClientRect();
				return {
					text: Number.parseFloat(getComputedStyle(node).fontSize),
					title: Number.parseFloat(
						getComputedStyle(node.querySelector("strong")).fontSize,
					),
					width: bounds.width,
					height: bounds.height,
				};
			});
	const originalSize = kind === "diagram" ? await diagramSize() : null;
	const overlapsIndex = (target) =>
		target.evaluate((node) => {
			const rail = document.querySelector(".rail nav");
			if (!rail.getClientRects().length) return false;
			const a = node.getBoundingClientRect();
			const b = rail.getBoundingClientRect();
			return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
		});
	for (const escape of [false, true]) {
		await trigger.scrollIntoViewIfNeeded();
		const priorY = await page.evaluate(() => scrollY);
		eq(await overlapsIndex(still), false);
		if (escape) {
			await trigger.focus();
			await page.keyboard.press("Enter");
		} else await trigger.click();
		await dialog.waitFor({ state: "visible" });
		ok(await original.evaluate((node) => node.closest("dialog").open));
		if (originalSize) {
			const enlarged = await diagramSize();
			ok(enlarged.text > originalSize.text, "Diagram zoom enlarges body text");
			ok(enlarged.title > originalSize.title, "Diagram zoom enlarges node titles");
			const axis = page.viewportSize().width <= 800 ? "height" : "width";
			ok(enlarged[axis] > originalSize[axis], `Diagram zoom increases node ${axis}`);
		}
		eq(await overlapsIndex(dialog), false);
		ok(
			await dialog.evaluate((node) => {
				const box = node.getBoundingClientRect();
				return (
					box.left >= 0 &&
					box.right <= innerWidth &&
					box.top >= 0 &&
					box.bottom <= innerHeight
				);
			}),
		);
		if (kind === "diagram" && page.viewportSize().width > 800) {
			const scrollArea = dialog.locator("[data-figure-zoom-content]");
			ok(await scrollArea.evaluate((node) => node.scrollWidth > node.clientWidth));
			await scrollArea.hover();
			await page.mouse.wheel(200, 0);
			await page.waitForFunction(
				(node) => node.scrollLeft > 0,
				await scrollArea.elementHandle(),
			);
		} else {
			const scrollArea = dialog.locator("[data-figure-zoom-content]");
			ok(await scrollArea.evaluate((node) => node.scrollHeight > node.clientHeight));
			await scrollArea.hover();
			await page.mouse.wheel(0, 200);
			await page.waitForFunction(
				(node) => node.scrollTop > 0,
				await scrollArea.elementHandle(),
			);
			eq(await page.evaluate(() => scrollY), priorY);
		}
		if (escape) await page.keyboard.press("Escape");
		else await dialog.getByRole("button", { name: "Close", exact: true }).click();
		await page.waitForFunction((node) => !node.closest("dialog"), original);
		eq(
			[
				await dialog.isVisible(),
				await trigger.evaluate((node) => document.activeElement === node),
				await page.evaluate(() => scrollY),
			],
			[false, true, priorY],
		);
	}
}

async function checkFigureArticle(origin, width) {
	const page = await browser.newPage(articleViewport(width));
	try {
		await page.goto(origin + figurePaths.text);
		eq(
			await Promise.all(
				["figure", ".rail", articlePlayerScript].map((selector) =>
					page.locator(selector).count(),
				),
			),
			[0, 0, 0],
		);
		const prose = page.locator(".prose");
		const [first, second] = await Promise.all(
			(await prose.locator("p").all()).map((p) => p.boundingBox()),
		);
		ok(second.y - first.y - first.height < 32);
		await page.goto(origin + figurePaths.mixed);
		eq(await page.locator(articlePlayerScript).count(), 1);
		await page.locator('[data-kind="video"] [data-mars-open]').first().waitFor();
		ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
			),
		);
		eq(await prose.locator("p code").first().innerText(), "inline code");
		const pre = prose.locator("pre");
		eq(
			await pre.locator("code").evaluate((node) => {
				const range = document.createRange();
				range.selectNodeContents(node);
				const selection = getSelection();
				selection.removeAllRanges();
				selection.addRange(range);
				const text = selection.toString();
				selection.removeAllRanges();
				return text;
			}),
			figureCode.trimEnd(),
		);
		ok(
			await pre.evaluate((node) => {
				node.scrollLeft = node.scrollWidth;
				return (
					node.scrollLeft > 0 && node.scrollLeft + node.clientWidth === node.scrollWidth
				);
			}),
		);
		const region = prose.getByRole("region", { name: "Scrollable table" });
		const table = region.getByRole("table");
		eq(
			await table.getByRole("cell").allInnerTexts(),
			Array.from({ length: 16 }, (_, i) => `Result ${i + 1}`),
		);
		await region.focus();
		await page.keyboard.press("ArrowRight");
		await page.waitForFunction((node) => node.scrollLeft > 0, await region.elementHandle());
		ok(
			await region.evaluate((node) => {
				node.scrollLeft = node.scrollWidth;
				const cell = node.querySelector("tbody td:last-child").getBoundingClientRect();
				return (
					node === document.activeElement &&
					node.scrollLeft > 0 &&
					cell.right <= node.getBoundingClientRect().right + 1
				);
			}),
		);
		eq(await page.locator("ol.article-timeline > li").count(), 2);
		eq(
			await page
				.locator("ol.article-timeline > li > time")
				.evaluateAll((nodes) => nodes.map((node) => [node.dateTime, node.textContent])),
			figureEvents.map(({ iso, label }) => [iso, label]),
		);
		eq(
			await page.locator('figure[data-kind="video"] figcaption').innerText(),
			"The Mars episode in English and Vietnamese",
		);
		for (const figure of stillFigures) await checkStillFigure(page, figure);
	} finally {
		await page.close();
	}
}

async function checkFiguresWithoutScript(origin, width) {
	const page = await browser.newPage({ ...articleViewport(width), javaScriptEnabled: false });
	try {
		await page.goto(origin + figurePaths.mixed);
		const prose = page.locator(".prose");
		ok(await prose.getByText("inline code", { exact: true }).isVisible());
		eq(await prose.locator("pre code").textContent(), figureCode.trimEnd());
		eq(
			await prose.getByRole("link", { name: "source notes" }).getAttribute("href"),
			"/#writing",
		);
		for (const { kind, alternative, caption } of stillFigures) {
			const figure = prose.locator(`figure[data-kind="${kind}"]`);
			eq(await figure.locator("figcaption").innerText(), caption);
			ok(
				await (
					kind === "diagram"
						? figure.getByText(alternative, { exact: true })
						: figure.getByRole("img", { name: alternative })
				).isVisible(),
			);
		}
		eq(await prose.getByRole("button").count(), 0);
		if (width < 1280) await page.getByText("Contents", { exact: true }).click();
		await jump(
			page,
			page
				.getByRole("navigation", { name: "Article sections" })
				.getByRole("link", { name: "Field notes" }),
			"section-field-notes",
		);
	} finally {
		await page.close();
	}
}

async function checkTwoPlayers(origin) {
	const page = await browser.newPage();
	page.setDefaultTimeout(8000);
	const pending = Promise.withResolvers();
	try {
		await page.route("**/mars-vi.webm", async (route) => {
			await pending.promise;
			const headers = await route.request().allHeaders();
			const openRange = /^bytes=(\d+)-$/.exec(headers.range);
			if (openRange) {
				const start = Number(openRange[1]);
				// A paused decoder can stop consuming an open-ended response indefinitely.
				headers.range = `bytes=${start}-${start + 65535}`;
			}
			await route.continue({ headers });
		});
		await page.goto(origin + figurePaths.twoPlayers);
		const players = page.locator("[data-mars]");
		const first = players.first().locator("video");
		await players.first().getByRole("button", { name: "Watch" }).click();
		const dialog = players.first().getByRole("dialog");
		await checkMarsPlayback(dialog, origin, "en");
		const [request] = await Promise.all([
			page.waitForRequest(`${origin}/portfolio/mars-vi.webm`),
			dialog.getByRole("button", { name: "VI", exact: true }).click(),
		]);
		await Promise.all([
			Promise.race(
				["requestfinished", "requestfailed"].map((event) =>
					page.waitForEvent(event, { predicate: (candidate) => candidate === request }),
				),
			),
			(async () => {
				await dialog.getByRole("button", { name: "Close", exact: true }).click();
				await first.evaluate((video) => {
					video.closedPlaybackEvents = [];
					for (const name of ["canplay", "error"]) {
						video.addEventListener(name, () => (video.closedMediaSettled = true), {
							once: true,
						});
					}
					for (const name of ["play", "playing"]) {
						video.addEventListener(name, () => video.closedPlaybackEvents.push(name));
					}
				});
				await players.last().getByRole("button", { name: "Watch" }).click();
				pending.resolve();
			})(),
		]);
		if (!request.failure()) {
			await page.waitForFunction(
				(video) => video.closedMediaSettled,
				await first.elementHandle(),
			);
		}
		await checkMarsPlayback(players.last().getByRole("dialog"), origin, "en");
		// Let queued media events run after the first request and decoder settle.
		await waitForPaint(page);
		eq(
			[
				await first.evaluate((node) => [node.paused, node.closedPlaybackEvents]),
				await players.last().locator("dialog").getAttribute("lang"),
				await page.locator(articlePlayerScript).count(),
			],
			[[true, []], "en", 1],
			"The closed player stays paused after its pending media settles",
		);
	} finally {
		pending.resolve();
		await page.close();
	}
}

async function figures() {
	const wide = { slug: "wide", title: "Ordinary Markdown image" };
	const mixed = await buildCase(
		{
			...figureFiles,
			...journalDocument(wide, instant, "wide.md", "![wide](./wide.svg)"),
			"src/content/writing/wide.svg":
				'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"></svg>',
		},
		instant,
	);
	await withBrowserSite(mixed, async (origin) => {
		for (const width of [320, 390, 1440]) {
			const page = await browser.newPage(articleViewport(width));
			try {
				await page.goto(origin + writingHref(wide));
				const image = await page.getByRole("img", { name: "wide" }).boundingBox();
				const column = await page.locator(".prose").boundingBox();
				eq(image.width, column.width);
				ok(Math.abs(image.height - (image.width * 9) / 16) < 1);
				eq(await page.evaluate(() => document.documentElement.scrollWidth), width);
			} finally {
				await page.close();
			}
		}
		await checkFigureStacking(origin);
		for (const width of [390, 1440]) {
			await checkFigureArticle(origin, width);
			await checkFiguresWithoutScript(origin, width);
		}
		await checkTwoPlayers(origin);
		for (const width of [390, 1440]) {
			await checkMarsPage(origin, figurePaths.mixed, articleViewport(width));
		}
		const media = spawnSync("pnpm", ["run", "check:media"], {
			cwd: mixed.root,
			encoding: "utf8",
		});
		if (media.error) throw media.error;
		eq(media.status, 0, media.stdout + media.stderr);
	});
}

const productionDist = fileURLToPath(new URL("../dist", import.meta.url));
let guardFixtures;

async function guardBuilds() {
	if (guardFixtures) return guardFixtures;
	const single = await buildCase(journalDocument(journal.scheduled, instant), instant);
	const article = "src/content/writing/mixed-figures.mdx";
	const longLink = "AnUnbrokenReferenceLabel".repeat(10);
	const multiple = await buildCase(
		{
			...figureFiles,
			[article]: figureFiles[article]
				.replace("## Results", "## Kết quả")
				.replace("[source notes]", `[${longLink}]`),
		},
		instant,
	);
	guardFixtures = [single, multiple];
	for (const built of guardFixtures) eq(built.status, 0, built.log);
	return guardFixtures;
}

async function mutateHtml(path, change, run) {
	const html = await readFile(path, "utf8");
	const changed = change(html);
	ok(changed !== html, "Mutation must change the built document");
	try {
		await writeFile(path, changed);
		await run();
	} finally {
		await writeFile(path, html);
	}
}

const layoutWidths = [320, 390, 680, 720, 721, 800, 1279, 1280, 1440];
const geometrySelectors = [".portfolio-intro", ".products", "#writing", "#about"];

async function homeGeometry(page, width, hasWriting) {
	const geometry = await page.evaluate((selectors) => {
		const box = (el) => el.getBoundingClientRect().toJSON();
		return {
			sections: selectors.map((selector) => {
				const el = document.querySelector(selector);
				return el ? [...el.children].slice(0, 2).map(box) : null;
			}),
			wrappers: [...document.querySelectorAll(".portfolio-wrap")].map(box),
			baselines: ["h3", "summary"].map((tag) =>
				[...document.querySelectorAll(".products article " + tag)].map(box),
			),
		};
	}, geometrySelectors);
	const [header, content, footer] = geometry.wrappers;
	for (const wrapper of geometry.wrappers) {
		ok(wrapper.width <= 1220, `Wrapper at ${width}px`);
		eq([wrapper.left, wrapper.right], [content.left, content.right]);
	}
	for (const [key, pair] of geometry.sections.entries()) {
		const selector = geometrySelectors[key];
		if (selector === "#writing" && !hasWriting) {
			eq(pair, null);
			continue;
		}
		ok(pair?.length === 2, selector);
		const [first, second] = pair;
		const stacked = first.bottom <= second.top && first.right > second.left;
		eq(stacked, width <= 720, `${selector} at ${width}px`);
		ok(first.left >= content.left && second.right <= content.right, selector);
		if (!stacked) ok(first.right <= second.left, selector);
	}
	if (width > 720) {
		for (const [first, second] of geometry.baselines) ok(Math.abs(first.top - second.top) < 1);
		if (hasWriting) eq(geometry.sections[2][1].left, geometry.sections[3][1].left);
	}
	const nav = page.getByRole("navigation", { name: "Main" });
	for (const label of ["Work", ...(hasWriting ? ["Writing"] : []), "About"]) {
		const link = nav.getByRole("link", { name: label, exact: true });
		ok(await link.evaluate(visible), `${label} at ${width}px`);
		const bounds = await link.boundingBox();
		ok(bounds.x >= header.left && bounds.x + bounds.width <= footer.right);
	}
}

async function checkHomeExtents(page, width) {
	const problems = await page.evaluate(() => {
		const issues = [];
		window.scrollTo({ left: innerWidth, behavior: "instant" });
		if (document.scrollingElement.scrollWidth !== innerWidth || scrollX !== 0) {
			issues.push(
				`page scroll width ${document.scrollingElement.scrollWidth}, scrollX ${scrollX}`,
			);
		}
		const drawn = (el) =>
			el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) &&
			!el.closest(".skip-link, .visually-hidden, .sr-only");
		const controls = [
			...document.querySelectorAll("a[href], button, summary, .sessions label"),
		].filter(drawn);
		const boxes = controls.map((el) => el.getBoundingClientRect());
		for (const [i, el] of controls.entries()) {
			const box = boxes[i];
			if (box.left < -1 || box.right > innerWidth + 1)
				issues.push(`off-page control ${el.textContent.trim()}`);
			for (let j = i + 1; j < boxes.length; j++) {
				const other = boxes[j];
				if (
					Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
					Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
				) {
					issues.push(
						`overlapping controls ${el.textContent.trim()} and ${controls[j].textContent.trim()}`,
					);
				}
			}
		}
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		while (walker.nextNode()) {
			const node = walker.currentNode;
			const el = node.parentElement;
			if (!node.textContent.trim() || !drawn(el)) continue;
			range.selectNodeContents(node);
			for (const box of range.getClientRects()) {
				let left = 0;
				let right = innerWidth;
				let top = -Infinity;
				let bottom = Infinity;
				for (let parent = el; parent; parent = parent.parentElement) {
					const style = getComputedStyle(parent);
					const bounds = parent.getBoundingClientRect();
					if (["hidden", "clip"].includes(style.overflowX)) {
						left = Math.max(left, bounds.left);
						right = Math.min(right, bounds.right);
					}
					if (["hidden", "clip"].includes(style.overflowY)) {
						top = Math.max(top, bounds.top);
						bottom = Math.min(bottom, bounds.bottom);
					}
				}
				if (
					box.left < left - 1 ||
					box.right > right + 1 ||
					box.top < top - 1 ||
					box.bottom > bottom + 1
				) {
					issues.push(`clipped text ${node.textContent.trim()}`);
				}
			}
		}
		return issues;
	});
	eq(problems, [], `Clipping, overflow or intersecting controls at ${width}px`);
}

async function checkPalette(page) {
	const graphite = "rgb(16, 16, 18)";
	const primary = "rgb(247, 246, 246)";
	const secondary = "rgb(183, 183, 191)";
	const divider = "rgb(48, 48, 52)";
	const accent = "rgb(118, 25, 25)";
	const white = "rgb(255, 255, 255)";
	const result = await page.evaluate(async () => {
		await document.fonts.ready;
		const style = (selector, pseudo) =>
			getComputedStyle(document.querySelector(selector), pseudo);
		return {
			palette: [
				style("body").backgroundColor,
				style("main h1").color,
				style(".portfolio-lede").color,
				style("#about").borderTopColor,
				style(".portfolio-mark").backgroundColor,
				style(".portfolio-label", "::before").backgroundColor,
				style(".portfolio-photo", "::after").borderBottomColor,
				style(".portfolio-primary").backgroundColor,
				style(".portfolio-primary").color,
			],
			font: style("main h1").fontFamily,
			loaded: [...document.fonts].some(
				(font) => font.family === "Geist Variable" && font.status === "loaded",
			),
			mono: [
				style(".portfolio-footer small").fontFamily,
				style(".portfolio-work-heading span").fontFamily,
			],
		};
	});
	eq(result.palette, [
		graphite,
		primary,
		secondary,
		divider,
		accent,
		accent,
		accent,
		accent,
		white,
	]);
	match(result.font, /Geist Variable/);
	ok(result.loaded, "Geist must be loaded");
	for (const font of result.mono) match(font, /monospace/);
	for (const link of await page
		.locator("a[href]:not(.skip-link, .portfolio-primary, .work-media a)")
		.all()) {
		if (!(await link.evaluate(visible))) continue;
		const color = await link.evaluate((el) => getComputedStyle(el).color);
		ok(
			[primary, secondary, white].includes(color),
			`Light link: ${await link.innerText()} uses ${color}`,
		);
		await link.hover();
		const hover = await link.evaluate((el) => getComputedStyle(el).color);
		ok(
			[primary, secondary, white].includes(hover),
			`Light hover link: ${await link.innerText()} uses ${hover}`,
		);
	}
	const coral = await page.locator("body *").evaluateAll((els) =>
		els
			.filter((el) => {
				if (el.closest(".work-media")) return false;
				return [null, "::before", "::after"].some((pseudo) => {
					const style = getComputedStyle(el, pseudo);
					return [
						style.color,
						style.backgroundColor,
						style.backgroundImage,
						style.borderTopColor,
						style.textDecorationColor,
					].some((color) => color.includes("rgb(255, 129, 99)"));
				});
			})
			.map((el) => el.localName),
	);
	eq(coral, [], "No coral outside work demos");
}

async function layout() {
	const { checkCopy } = await import("./check-homepage-copy.mjs");
	const [single, multiple] = await guardBuilds();
	const multiSlugs = Object.values(figurePaths).map((path) => path.split("/")[2]);
	const realSlugs = await writingSlugs(productionDist);
	await checkCopy(productionDist, realSlugs);
	await checkCopy(single.dist, [journal.scheduled.slug]);
	await checkCopy(multiple.dist, multiSlugs);
	for (const [name, change, diagnostic] of [
		[
			"transparent ancestor",
			(html) =>
				html.replace(
					'<section class="portfolio-intro"',
					'<section style="opacity:0" class="portfolio-intro"',
				),
			/visible/,
		],
		[
			"wrong copy",
			(html) => html.replace("Founder of ai-creed", "CEO of ai-creed"),
			/copy|text/i,
		],
		[
			"broken target",
			(html) => html.replace('href="/#work"', 'href="/#missing"'),
			/target|nav|fragment/i,
		],
		[
			"deleted section",
			(html) => html.replace(/<section id="about"[\s\S]*?<\/section>/, ""),
			/about/i,
		],
	]) {
		await mutateHtml(join(single.dist, "index.html"), change, () =>
			rejects(() => checkCopy(single.dist, [journal.scheduled.slug]), diagnostic, name),
		);
	}
	for (const [dist, hasWriting] of [
		[productionDist, realSlugs.length > 0],
		[single.dist, true],
	]) {
		await withBrowserSite({ dist, status: 0 }, async (origin) => {
			const page = await browser.newPage({ reducedMotion: "reduce" });
			try {
				await page.goto(origin);
				await page.evaluate(() => document.fonts.ready);
				for (const width of layoutWidths) {
					await page.setViewportSize({ width, height: width <= 400 ? 844 : 900 });
					await homeGeometry(page, width, hasWriting);
					await checkHomeExtents(page, width);
					if (width === 390 || width === 1440) await checkPalette(page);
				}
				await page.locator(".products details").evaluateAll((els) =>
					els.forEach((el) => {
						el.open = true;
					}),
				);
				for (let width = 320; width <= 1440; width += 10) {
					await page.setViewportSize({ width, height: width <= 400 ? 844 : 900 });
					await checkHomeExtents(page, width);
				}
			} finally {
				await page.close();
			}
		});
	}
	await withBrowserSite(multiple, async (origin) => {
		const page = await browser.newPage({ viewport: { width: 320, height: 844 } });
		try {
			await page.goto(origin + figurePaths.mixed);
			const link = page.locator(".prose p a").first();
			const bounds = await link.boundingBox();
			ok(bounds.width >= 44 && bounds.height >= 44 && bounds.x + bounds.width <= 320);
			eq(
				await link.evaluate((el) => [
					el.scrollWidth,
					document.scrollingElement.scrollWidth,
				]),
				[await link.evaluate((el) => el.clientWidth), 320],
				"Long article link wraps within its reading area",
			);
			const elements = await page.locator(".article-timeline time, code").all();
			ok(elements.length > 2, "Fixture has timestamps and code");
			for (const element of elements) {
				match(await element.evaluate((el) => getComputedStyle(el).fontFamily), /monospace/);
			}
		} finally {
			await page.close();
		}
	});
}

async function access() {
	const { checkA11y } = await import("./check-a11y.mjs");
	const [single, multiple] = await guardBuilds();
	const nativeMutations = [
		[
			figurePaths.text,
			"<noscript><style>.prose p { opacity: 0 }</style></noscript>",
			/disabled-script text and links/,
		],
		[
			figurePaths.mixed,
			"<noscript><style>[data-mars-links] a[hreflang=vi] { height: 24px !important; min-height: 0 !important; padding-block: 0 !important }</style></noscript>",
			/disabled-script.*under 44×44.*VI/,
		],
		[
			"/",
			"<style>.sessions input:focus-visible + label { outline-color: transparent !important }</style>",
			/visible keyboard focus/,
		],
	];
	for (const [route, injected, diagnostic] of nativeMutations) {
		await mutateHtml(
			join(multiple.dist, route, "index.html"),
			(html) => html.replace("</head>", injected + "</head>"),
			() => rejects(() => checkA11y(multiple.dist, [route]), diagnostic),
		);
	}
	await checkA11y(productionDist, [
		"/",
		"/projects/phingoo/",
		"/projects/ai-xavier/",
		"/projects/ai-samantha/",
		...(await writingSlugs(productionDist)).map((slug) => writingHref({ slug })),
	]);
	await checkA11y(single.dist, ["/", writingHref(journal.scheduled)]);
	await checkA11y(multiple.dist, ["/", ...Object.values(figurePaths)]);
	for (const [name, injected, diagnostic] of [
		["small target", '<button style="width:20px;height:20px;padding:0;">Go</button>', /44×44/],
		["unnamed button", '<button style="width:44px;height:44px;"></button>', /button-name|name/],
		[
			"early media",
			'<video preload="auto" src="/portfolio/mars-en.webm"></video>',
			/pre-interaction media/,
		],
	]) {
		await mutateHtml(
			join(single.dist, "index.html"),
			(html) => html.replace("</main>", injected + "</main>"),
			() => rejects(() => checkA11y(single.dist, ["/"]), diagnostic, name),
		);
	}
	const clean = spawnSync("pnpm", ["run", "check:downloads"], {
		cwd: single.root,
		encoding: "utf8",
	});
	eq(clean.status, 0, clean.stdout + clean.stderr);
	const path = join(single.root, "src/pages/index.astro");
	const html = await readFile(path, "utf8");
	try {
		await writeFile(
			path,
			html.replace(
				"<SelectedWork />",
				'<SelectedWork /><a href="/" data-dl-origin="phingoo-site">Forged origin</a>',
			),
		);
		const forged = spawnSync("pnpm", ["run", "check:downloads"], {
			cwd: single.root,
			encoding: "utf8",
		});
		eq(forged.status, 1);
		match(forged.stderr, /provenance marker outside its owner components: .*index\.astro/);
	} finally {
		await writeFile(path, html);
	}
}

const groups = {
	policy,
	collection,
	assets,
	shell,
	legacy,
	work,
	sessions,
	player,
	budget,
	publication,
	article,
	sections,
	figures,
	layout,
	access,
};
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
	await browser?.close();
});
