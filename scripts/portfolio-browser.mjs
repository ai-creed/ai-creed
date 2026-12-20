import { ok } from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

export const viewports = [
	{ width: 1440, height: 900 },
	{ width: 390, height: 844 },
];

export function isCli(url) {
	return process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === url;
}

export async function writingSlugs(dist) {
	const folders = await readdir(join(dist, "writing"), { withFileTypes: true }).catch((error) => {
		if (error.code !== "ENOENT") throw error;
		return [];
	});
	const slugs = await Promise.all(
		folders
			.filter((entry) => entry.isDirectory())
			.map(async ({ name }) => {
				const index = await stat(join(dist, "writing", name, "index.html")).catch(
					(error) => {
						if (error.code !== "ENOENT") throw error;
						return null;
					},
				);
				return index?.isFile() ? name : null;
			}),
	);
	return slugs.filter(Boolean);
}

export async function withGuardBrowser(dist, run) {
	const site = await serve(dist);
	try {
		const browser = await chromium.launch();
		try {
			await run(browser, site.origin);
		} finally {
			await browser.close();
		}
	} finally {
		await site.close();
	}
}

export async function loadPage(page, url) {
	const response = await page.goto(url, { waitUntil: "networkidle" });
	ok(response?.ok(), `Could not load ${new URL(url).pathname}: ${response?.status()}`);
}

export const normalizeText = (text) => text.replace(/\s+/g, " ").trim();

export async function visibleLinks(scope) {
	const links = [];
	for (const link of await scope.locator("a[href]").all()) {
		if (!(await link.evaluate(visible))) continue;
		const text = normalizeText(await link.innerText());
		links.push([text.replace(/\s*[↗↑↓]$/, ""), await link.getAttribute("href")]);
	}
	return links;
}

const MIME = {
	".html": "text/html",
	".css": "text/css",
	".js": "text/javascript",
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".gif": "image/gif",
	".ico": "image/x-icon",
	".webp": "image/webp",
	".woff2": "font/woff2",
	".mp4": "video/mp4",
	".webm": "video/webm",
	".vtt": "text/vtt",
	".txt": "text/plain",
	".xml": "application/xml",
};

export async function serve(dist) {
	const root = resolve(dist);
	const server = createServer(async (req, res) => {
		try {
			const pathname = new URL(req.url, "http://localhost").pathname;
			let file = resolve(root, "." + decodeURIComponent(pathname));
			if (file !== root && !file.startsWith(root + "/")) throw new Error("Outside build");
			if ((await stat(file)).isDirectory()) file = join(file, "index.html");
			const bytes = await readFile(file);
			const headers = {
				"content-type": MIME[extname(file)] ?? "application/octet-stream",
				"accept-ranges": "bytes",
			};
			const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
			if (!range) {
				res.writeHead(200, { ...headers, "content-length": bytes.length }).end(bytes);
				return;
			}
			const [, first, last] = range;
			const start = first ? Number(first) : Math.max(bytes.length - Number(last), 0);
			const end = first && last ? Math.min(Number(last), bytes.length - 1) : bytes.length - 1;
			if (start > end) {
				res.writeHead(416, { "content-range": `bytes */${bytes.length}` }).end();
				return;
			}
			res.writeHead(206, {
				...headers,
				"content-range": `bytes ${start}-${end}/${bytes.length}`,
				"content-length": end - start + 1,
			}).end(bytes.subarray(start, end + 1));
		} catch {
			res.writeHead(404).end();
		}
	});
	await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
	return {
		origin: `http://127.0.0.1:${server.address().port}`,
		close: () =>
			new Promise((done, reject) =>
				server.close((error) => (error ? reject(error) : done())),
			),
	};
}

export function visible(el) {
	const style = getComputedStyle(el);
	const { width, height } = el.getBoundingClientRect();
	if (style.display === "none" || style.visibility !== "visible" || width <= 0 || height <= 0) {
		return false;
	}
	for (let node = el; node; node = node.parentElement) {
		if (Number(getComputedStyle(node).opacity) === 0) return false;
		if (
			node !== el &&
			node.matches("details:not([open])") &&
			!node.querySelector(":scope > summary")?.contains(el)
		)
			return false;
	}
	return true;
}

export function legacySnapshot() {
	const normalize = (text) => text.replace(/\s+/g, " ").trim();
	return {
		title: document.title,
		text: normalize(document.body.innerText).replace(/© \d{4}(?= AI-CREED Ltd)/, "© YEAR"),
		links: [...document.querySelectorAll("a[href]")].map((el) => [
			normalize(el.innerText),
			el.getAttribute("href"),
		]),
		install: [...document.querySelectorAll("pre")].map((el) => el.innerText.trim()),
	};
}
