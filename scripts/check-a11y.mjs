import { deepEqual as eq, ok } from "node:assert/strict";
import { createRequire } from "node:module";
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

const legacyRoutes = ["/projects/phingoo/", "/projects/ai-xavier/", "/projects/ai-samantha/"];
const narrowPhone = { width: 320, height: 844 };
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const mediaPath = /\.(mp4|webm|m4v|mov|mp3|m4a|ogg|wav|vtt)$/i;
const targetSelector =
	"a[href], button, summary, input, select, textarea, video[controls], audio[controls], [role=button], [role=link], [role=radio], [tabindex]:not([tabindex='-1'])";

async function loadWithoutMedia(page, origin, route) {
	const earlyMedia = [];
	const outsideRequests = [];
	const onRequest = (request) => {
		const url = new URL(request.url());
		if (mediaPath.test(url.pathname) || request.resourceType() === "media")
			earlyMedia.push(url.pathname);
		if (url.origin !== origin) outsideRequests.push(url.href);
	};
	await page.route("**/*", (request) =>
		new URL(request.request().url()).origin === origin ? request.continue() : request.abort(),
	);
	page.on("request", onRequest);
	try {
		await loadPage(page, origin + route);
	} finally {
		page.off("request", onRequest);
	}
	eq(earlyMedia, [], `${route}: pre-interaction media`);
	eq(outsideRequests, [], `${route}: external requests`);
}

async function scan(page, context) {
	const seriousOrCritical = await page.evaluate(async () => {
		const { violations } = await window.axe.run(document, { resultTypes: ["violations"] });
		return violations
			.filter(({ impact }) => impact === "serious" || impact === "critical")
			.map(({ id, impact, nodes }) => ({
				id,
				impact,
				targets: nodes.map(({ target }) => target),
			}));
	});
	eq(seriousOrCritical, [], context);
}

function targetArea(el, radio) {
	return radio ? el.locator("xpath=following-sibling::label[1]") : el;
}

async function targets(scope, context, legacy) {
	for (const el of await scope.locator(targetSelector).all()) {
		const kind = await el.evaluate((node) => {
			if (node.matches("input[type=radio]") && node.labels?.length) return "radio";
			if (node.matches("a") && node.closest("p")) return "paragraph";
			return node.localName;
		});
		if (legacy && kind === "paragraph") continue;
		const hit = targetArea(el, kind === "radio");
		if (!(await hit.count()) || !(await hit.evaluate(visible))) continue;
		const { width, height } = await hit.boundingBox();
		const label = normalizeText(await hit.innerText());
		ok(
			width >= 44 && height >= 44,
			`${context}: interactive target under 44×44 — ${label || kind} (${width}×${height})`,
		);
	}
}

async function visibleFocus(el, context, radio = false) {
	const focus = await el.evaluate(
		(node) => node === document.activeElement && node.matches(":focus-visible"),
	);
	const target = targetArea(el, radio);
	const outline = await target.evaluate((ring) => {
		const style = getComputedStyle(ring);
		if (style.outlineStyle === "none" || parseFloat(style.outlineWidth) <= 0) return false;
		// Canvas resolves alpha for all browser-supported CSS color formats.
		const canvas = document.createElement("canvas");
		canvas.width = canvas.height = 1;
		const pixel = canvas.getContext("2d");
		pixel.fillStyle = style.outlineColor;
		pixel.fillRect(0, 0, 1, 1);
		return pixel.getImageData(0, 0, 1, 1).data[3] > 0;
	});
	ok(focus && outline && (await target.evaluate(visible)), `${context}: visible keyboard focus`);
}

async function exercise(page, validate, context) {
	for (const summary of await page.locator("details > summary").all()) {
		if (!(await summary.evaluate(visible))) continue;
		await summary.click();
		eq(await summary.evaluate((el) => el.parentElement.open), true, context);
		await validate(page, "expanded disclosure");
		await summary.click();
		eq(await summary.evaluate((el) => el.parentElement.open), false, context);
		if (await summary.evaluate((el) => el.closest("details").matches(".contents"))) {
			await page.keyboard.press("Enter");
			await page.keyboard.press("Tab");
			const section = page.locator(".contents a").first();
			await visibleFocus(section, context);
			await page.keyboard.press("Escape");
			await visibleFocus(summary, context);
			eq(await summary.evaluate((el) => el.parentElement.open), false, context);
		}
	}
	for (const trigger of await page.locator("[data-mars-open], [data-figure-open]").all()) {
		if (!(await trigger.evaluate(visible))) continue;
		await trigger.focus();
		await page.keyboard.press("Enter");
		const dialog = page.locator("dialog[open]");
		eq(await dialog.count(), 1, context);
		const close = dialog.getByRole("button", { name: "Close", exact: true });
		ok(await close.evaluate(visible), `${context}: dialog exit`);
		await validate(dialog, "open dialog");
		await page.keyboard.press("Shift+Tab");
		await page.keyboard.press("Tab");
		await visibleFocus(page.locator("dialog[open] :focus"), `${context}: dialog`);
		await page.keyboard.press("Escape");
		await dialog.waitFor({ state: "hidden" });
		// Chromium can restore focus before the queued close handler moves the still back
		// and refocuses this opener, stealing the next trigger's keyboard input.
		if (await trigger.evaluate((node) => node.matches("[data-figure-open]"))) {
			await trigger.locator("..").locator("[data-figure-still]").waitFor({ timeout: 2000 });
		}
		await trigger.and(page.locator(":focus")).waitFor({ timeout: 2000 });
	}
}

async function stableSnapshot(page) {
	const headings = await page.getByRole("heading").allInnerTexts();
	const links = (await visibleLinks(page)).filter(([, href]) => !mediaPath.test(href));
	const paragraphs = [];
	for (const paragraph of await page.locator("main p").all()) {
		if (await paragraph.evaluate(visible))
			paragraphs.push(normalizeText(await paragraph.innerText()));
	}
	return {
		headings: headings.map(normalizeText),
		links,
		paragraphs,
	};
}

async function checkHeadings(page, context) {
	const levels = await page
		.getByRole("heading")
		.evaluateAll((els) =>
			els.map((el) => Number(el.getAttribute("aria-level") ?? el.tagName.slice(1))),
		);
	eq(levels[0], 1, `${context}: first heading must be h1`);
	eq(levels.filter((level) => level === 1).length, 1, `${context}: unique h1`);
	ok(
		levels.every((level, i) => !i || level <= levels[i - 1] + 1),
		`${context}: heading order ${levels}`,
	);
}

async function checkReducedMotion(page, context) {
	const motion = await page.evaluate(() => {
		const found = [];
		for (const el of document.querySelectorAll("*")) {
			for (const pseudo of [null, "::before", "::after"]) {
				const style = getComputedStyle(el, pseudo);
				if (
					style.scrollBehavior === "smooth" ||
					style.animationName !== "none" ||
					style.transitionDuration.split(",").some((duration) => parseFloat(duration) > 0)
				)
					found.push(el.localName + (pseudo ?? ""));
			}
		}
		return found;
	});
	eq(motion, [], `${context}: reduced motion`);
}

async function checkNative(page, route, context, phone) {
	if (phone) await targets(page, context, false);
	const fallback = page.locator("[data-mars-links]");
	for (const group of await fallback.all()) {
		eq(await visibleLinks(group), [
			["EN", "/portfolio/mars-en.webm"],
			["VI", "/portfolio/mars-vi.webm"],
		]);
	}
	const radios = page.locator('input[type="radio"]');
	if (await radios.count()) {
		await radios.first().focus();
		await page.keyboard.press("ArrowDown");
		ok(await radios.nth(1).isChecked(), context);
		await visibleFocus(radios.nth(1), context, true);
	}
	for (const summary of await page.locator("details > summary").all()) {
		if (!(await summary.evaluate(visible))) continue;
		await summary.focus();
		await page.keyboard.press("Enter");
		ok(await summary.evaluate((el) => el.parentElement.open), context);
		if (phone) await targets(summary.locator(".."), context, false);
		if (await summary.evaluate((el) => el.closest("details").matches(".contents"))) {
			const section = page.locator(".contents a").first();
			const href = await section.getAttribute("href");
			await page.keyboard.press("Tab");
			await visibleFocus(section, context);
			await page.keyboard.press("Enter");
			eq(new URL(page.url()).hash, href, context);
			const id = decodeURIComponent(href.slice(1));
			ok(await page.locator(`[id=${JSON.stringify(id)}]`).evaluate(visible), context);
			await summary.focus();
		}
		await page.keyboard.press("Enter");
	}
	const destination = route === "/" ? "#work" : "/#writing";
	const link = page.locator(`main a[href="${destination}"]`).first();
	await link.click();
	eq(new URL(page.url()).hash, destination.split("/").at(-1));
	ok(await page.locator(destination.split("/").at(-1)).evaluate(visible), context);
}

async function checkPortfolioAccess(browser, page, origin, route, viewport, validate, context) {
	await checkHeadings(page, context);
	const snapshot = await stableSnapshot(page);
	await page.keyboard.press("Tab");
	const skip = page.locator(".skip-link");
	await visibleFocus(skip, context);
	await page.keyboard.press("Enter");
	eq(new URL(page.url()).hash, "#main");
	await exercise(page, validate, context);
	const reduced = await browser.newPage({ viewport, reducedMotion: "reduce" });
	const native = await browser.newPage({ viewport, javaScriptEnabled: false });
	try {
		await loadWithoutMedia(reduced, origin, route);
		await checkReducedMotion(reduced, context);
		const contents = reduced.locator(".contents summary");
		if ((await contents.count()) && (await contents.evaluate(visible))) await contents.click();
		const sectionLinks = await reduced.locator("[data-section-index] a").all();
		let destination = reduced.locator('header a[href="/#work"]');
		for (const link of sectionLinks) {
			if (!(await link.evaluate(visible))) continue;
			destination = link;
			break;
		}
		const hash = new URL(await destination.getAttribute("href"), origin + route).hash;
		await destination.click();
		eq(new URL(reduced.url()).hash, hash, `${context}: reduced-motion jump`);
		await reduced.waitForLoadState("load");
		const scroll = await reduced.evaluate(async () => {
			const frame = () => new Promise((done) => requestAnimationFrame(done));
			await document.fonts.ready;
			await frame();
			await frame();
			const start = scrollY;
			await frame();
			await frame();
			return [start, scrollY];
		});
		eq(scroll[0], scroll[1], `${context}: jump should settle without animation`);
		await loadWithoutMedia(native, origin, route);
		eq(await stableSnapshot(native), snapshot, `${context}: disabled-script text and links`);
		await checkNative(native, route, `${context}: disabled-script`, viewport.width <= 390);
	} finally {
		await reduced.close();
		await native.close();
	}
}

export async function checkA11y(dist, routes) {
	await withGuardBrowser(dist, async (browser, origin) => {
		for (const viewport of [...viewports, narrowPhone]) {
			for (const route of routes) {
				const portfolio = route === "/" || route.startsWith("/writing/");
				if (viewport === narrowPhone && !portfolio) continue;
				const page = await browser.newPage({ viewport });
				const context = `${route} @${viewport.width}px`;
				try {
					if (portfolio) await loadWithoutMedia(page, origin, route);
					else await loadPage(page, origin + route);
					await page.addScriptTag({ path: axePath });
					const validate = async (scope, state) => {
						await scan(page, `${context} ${state}`);
						if (viewport.width <= 390) await targets(scope, context, !portfolio);
					};
					await validate(page, "initial state");
					if (portfolio) {
						await checkPortfolioAccess(
							browser,
							page,
							origin,
							route,
							viewport,
							validate,
							context,
						);
					} else if (viewport.width === 390) {
						await page.locator("details").evaluateAll((els) =>
							els.forEach((el) => {
								el.open = true;
							}),
						);
						await targets(page, context, true);
					}
				} finally {
					await page.close();
				}
			}
		}
	});
}

if (isCli(import.meta.url)) {
	const routes = [
		"/",
		...legacyRoutes,
		...(await writingSlugs("dist")).map((slug) => `/writing/${slug}/`),
	];
	await checkA11y("dist", routes);
	console.log(
		`check:a11y ok — ${routes.length} routes, axe at 1440px and 390px, portfolio interactions including 320px`,
	);
}
