import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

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
