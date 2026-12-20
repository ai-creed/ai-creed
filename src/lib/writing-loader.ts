import type { Loader } from "astro/loaders";
import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";
import { selectPosts, type Source } from "./publication";

async function readSource(root: string, path: string): Promise<Source> {
	const file = relative(root, path).split(sep).join("/");
	const contents = await readFile(path, "utf8");
	const frontmatter = contents.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m);
	if (frontmatter?.index !== 0) return { file, data: {}, body: contents };
	try {
		const data: unknown = parse(frontmatter[1], { schema: "core" }) ?? {};
		if (typeof data !== "object" || data === null || Array.isArray(data)) {
			throw new Error("frontmatter must be a YAML mapping");
		}
		return {
			file,
			data: data as Record<string, unknown>,
			body: contents.slice(frontmatter[0].length),
		};
	} catch (error) {
		throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`, {
			cause: error,
		});
	}
}

export function writingLoader(clock: () => string): Loader {
	return {
		name: "writing",
		async load({ config, store, parseData, renderMarkdown }) {
			const now = clock();
			const root = fileURLToPath(config.root);
			const directory = join(root, "src/content/writing");
			const files = await readdir(directory, { withFileTypes: true, recursive: true }).catch(
				(error: NodeJS.ErrnoException) => {
					if (error.code === "ENOENT") return [];
					throw error;
				},
			);
			const sources = await Promise.all(
				files
					.filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
					.map((entry) => readSource(root, join(entry.parentPath, entry.name))),
			);

			const selected = selectPosts(sources, now);
			store.clear();
			for (const { source, post } of selected) {
				const { file: filePath, body } = source;
				const id = post.slug;
				const data = await parseData({ id, data: post, filePath });
				if (filePath.endsWith(".mdx")) {
					store.set({ id, data, body, filePath, deferredRender: true });
				} else {
					const rendered = await renderMarkdown(body, {
						fileURL: pathToFileURL(join(root, filePath)),
					});
					store.set({
						id,
						data,
						body,
						filePath,
						rendered,
						assetImports: rendered.metadata?.imagePaths,
					});
				}
			}
		},
	};
}
