import { deepEqual as eq, ok } from "node:assert/strict";
import {
	isCli,
	loadPage,
	normalizeText,
	viewports,
	visible,
	visibleLinks,
	withGuardBrowser,
	writingSlugs,
} from "./portfolio-browser.mjs";

const intro =
	"I’m Vu, a software engineer in Vietnam. After more than 12 years of writing code, I’m still happiest making someone’s work a little easier.";
const copy = [
	[".portfolio-label", "Vu Phan / Founder of ai-creed"],
	["main h1", "I build tools for people who work with AI."],
	[".portfolio-lede", intro],
	["#work h2", "Selected work"],
	["#phingoo-heading", "Phingoo"],
	["#piirax-heading", "piirax"],
	[
		".products article:first-child > p",
		"Run coding agents in parallel across projects. See who needs you and jump straight into that session.",
	],
	[
		".products article:last-child > p",
		"Turn a question into a short animated video in English and Vietnamese.",
	],
	[
		".products article:first-child details p",
		"I often work on several projects at once. I built Phingoo so I could manage all my coding agents in one window.",
	],
	[
		".products article:last-child details p",
		"I wanted to build a library of videos my sons could come back to as they grew up. I had a list of questions like “Why does the Moon look different every night?” and wanted to explain each one in a way they could understand.",
	],
	[".developer-tools h3", "Developer tools"],
	["#about h2", "About me"],
	["#about .portfolio-identity", "Vu Phan Software engineer and founder of ai-creed, Vietnam."],
	[
		"#about p:nth-of-type(1)",
		"I wanted to build something cool, so I started with a few tools I could use in my day job at Favro.",
	],
	[
		"#about p:nth-of-type(2)",
		"Then I figured if they made my work easier, they’d probably help other developers too.",
	],
	[
		"#about p:nth-of-type(3)",
		"The name ai-creed was inspired by my favorite game, Assassin’s Creed. I guess helping people do their work better with AI is a creed of my own, too.",
	],
];

async function fragments(page, target, origin, route, found) {
	const hrefs = await page
		.locator('a[href*="#"]')
		.evaluateAll((links) => links.map((a) => a.href));
	for (const { origin: host, pathname, hash } of hrefs.map((href) => new URL(href))) {
		if (host !== origin || !hash) continue;
		if (!found.has(pathname)) {
			const source = pathname === route ? page : target;
			if (source === target) await loadPage(target, origin + pathname);
			found.set(
				pathname,
				await source.locator("[id]").evaluateAll((els) => els.map((el) => el.id)),
			);
		}
		ok(
			found.get(pathname).includes(decodeURIComponent(hash.slice(1))),
			`${route}: missing fragment target ${pathname}${hash}`,
		);
	}
}

async function homeCopy(page, viewport, slugs) {
	eq(await page.title(), "Vu Phan · ai-creed");
	eq(await page.locator('meta[name="description"]').getAttribute("content"), intro);
	await page.locator(".products details").evaluateAll((els) =>
		els.forEach((el) => {
			el.open = true;
		}),
	);
	for (const [selector, expectedText] of copy) {
		const item = page.locator(selector);
		eq(await item.count(), 1, `Copy selector ${selector}`);
		ok(await item.evaluate(visible), `${selector} must be visible at ${viewport.width}px`);
		eq(normalizeText(await item.innerText()), expectedText, `Rendered copy ${selector}`);
	}
	const hasWriting = slugs.length > 0;
	const expected = [
		["Work", "/#work"],
		...(hasWriting ? [["Writing", "/#writing"]] : []),
		["About", "/#about"],
		...(viewport.width > 720 ? [["Say hello", "mailto:hello@ai-creed.dev"]] : []),
	];
	eq(await visibleLinks(page.locator("header nav")), expected, "Visible navigation");
	const brand = page.locator("header .portfolio-brand");
	ok(await brand.evaluate(visible), "Home brand must be visible");
	eq(
		[normalizeText(await brand.innerText()), await brand.getAttribute("href")],
		["ai-creed", "/"],
	);
	eq(await visibleLinks(page.locator(".portfolio-actions")), [
		["See my work", "#work"],
		["About me", "#about"],
	]);
	eq(await visibleLinks(page.locator(".developer-tools")), [
		[
			"ai-cortex Give your agents the decisions you made in earlier sessions.",
			"https://github.com/ai-creed/ai-cortex",
		],
		[
			"ai-whisper Have one agent implement a change and another review it.",
			"https://github.com/ai-creed/ai-whisper",
		],
	]);
	eq(await visibleLinks(page.locator("#about")), [
		["GitHub", "https://github.com/vuphanse"],
		["Email me", "mailto:vu.phan@ai-creed.dev"],
	]);
	eq(await visibleLinks(page.locator("footer")), [
		["hello@ai-creed.dev", "mailto:hello@ai-creed.dev"],
		["Back to top", "#top"],
	]);
	const phingoo = (await visibleLinks(page.locator("#phingoo-heading"))).map(([name, href]) => [
		name,
		new URL(href).href,
	]);
	eq(phingoo, [["Phingoo", "https://phingoo.app/"]]);
	eq(
		await page.locator("main > div > section").evaluateAll((els) => els.map((el) => el.id)),
		["", "work", ...(hasWriting ? ["writing"] : []), "about"],
		"Home section order, including About",
	);
	eq(await page.locator("#work #products").count(), 1, "Legacy fragment target");
	const writing = page.locator("#writing");
	eq(await writing.count(), Number(hasWriting));
	const cards = await visibleLinks(writing);
	eq(cards.map(([, href]) => href).sort(), slugs.map((slug) => `/writing/${slug}/`).sort());
	ok(
		cards.every(([label]) => label),
		"Writing card names",
	);
	if (hasWriting) {
		const feature = writing.locator(".writing-feature");
		ok(await feature.evaluate(visible), "Featured article must be visible");
		ok(normalizeText(await feature.innerText()).endsWith("Read the article"));
	}
}

export async function checkCopy(dist, expectedSlugs) {
	await withGuardBrowser(dist, async (browser, origin) => {
		const target = await browser.newPage();
		const paths = expectedSlugs.map((slug) => `/writing/${slug}/`);
		for (const viewport of viewports) {
			const page = await browser.newPage({ viewport });
			try {
				const ids = new Map();
				await loadPage(page, origin + "/");
				await homeCopy(page, viewport, expectedSlugs);
				await fragments(page, target, origin, "/", ids);
				for (const path of paths) {
					await loadPage(page, origin + path);
					await fragments(page, target, origin, path, ids);
				}
			} finally {
				await page.close();
			}
		}
	});
}

if (isCli(import.meta.url)) {
	await checkCopy("dist", await writingSlugs("dist"));
	console.log("check:copy ok — portfolio copy, navigation, writing cards and fragment targets");
}
