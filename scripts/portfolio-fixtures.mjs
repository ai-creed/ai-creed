import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const checkout = fileURLToPath(new URL("../", import.meta.url));
const writing = "src/content/writing";
const registration = "writingLoader(() => new Date().toISOString())";
let caseNumber = 0;

export const instant = "2026-12-20T12:00:00Z";
export const later = "2026-12-20T12:00:01Z";
export const published = {
	title: "A post",
	excerpt: "An excerpt",
	published: true,
	publishedAt: instant,
};

export function source(slug, data = {}, file = `${slug}.md`) {
	return { file, data: { slug, ...data }, body: "Fixture text" };
}

export function document({ file, data, body }) {
	const yaml = Object.entries(data)
		.filter(([, value]) => value !== undefined)
		.map(([key, value]) => `${key}: ${key === "publishedAt" ? value : JSON.stringify(value)}`)
		.join("\n");
	return { [`src/content/writing/${file}`]: `---\n${yaml}\n---\n${body}\n` };
}

export const journal = {
	boundary: { slug: "boundary", title: "One One", emphasis: "One", date: "December 2026" },
	tieA: { slug: "a-offset", title: "Việt Nam & C++: 50%?", date: "November 2026" },
	tieB: { slug: "b-offset", title: "One One", emphasis: "", date: "November 2026" },
	older: {
		slug: "older",
		title: "First\r\nSecond",
		emphasis: "first",
		date: "October 2026",
		subject: "Re: First Second",
	},
	scheduled: {
		slug: "future-fixture-slug",
		title: "Future fixture title",
		date: "December 2026",
	},
};
export const journalOrder = [journal.boundary, journal.tieA, journal.tieB, journal.older];
export const writingHref = ({ slug }) => `/writing/${slug}/`;
export const journalExcerpt = ({ slug }) => `Fixture excerpt for ${slug}.`;
export const journalBody = ({ slug }) => `Fixture body for ${slug}.`;

export function journalDocument(
	post,
	publishedAt,
	file = `${post.slug}.md`,
	body = journalBody(post),
) {
	return document({
		...source(
			post.slug,
			{
				title: post.title,
				excerpt: journalExcerpt(post),
				emphasis: post.emphasis,
				published: true,
				publishedAt,
			},
			file,
		),
		body,
	});
}

export const journalMany = {
	...journalDocument(journal.boundary, instant),
	...journalDocument(
		journal.tieA,
		"2026-11-30T23:30:00Z",
		"late-file.mdx",
		`<strong>${journalBody(journal.tieA)}</strong>`,
	),
	...journalDocument(journal.tieB, "2026-12-01T00:30:00+01:00", "early-file.md"),
	...journalDocument(journal.older, "2026-10-04T00:00:00Z"),
};

export const figureCode = `const ${"reallyLongIdentifier".repeat(18)} = "end of line";\nreturn "second line";\n`;
export const figureEvents = [
	{ iso: "2026-11-20", label: "November 20", description: "Record the first run." },
	{ iso: "2026-12-20", label: "December 20", description: "Publish the results." },
];
export const stillFigures = [
	{
		kind: "image",
		label: "Field image",
		caption: "A field image",
		alternative: "A ring over a dark field",
	},
	{
		kind: "screenshot",
		label: "Application screenshot",
		caption: "The application view",
		alternative: "The application showing a ring",
	},
	{
		kind: "diagram",
		label: "Review workflow",
		caption: "Steps in the review workflow",
		alternative: "Publish the result",
	},
];
const playerImport = 'import MarsPlayer from "../../components/MarsPlayer.astro";';
const stills = stillFigures
	.map(({ kind, caption, label, alternative }) => {
		const content =
			kind === "diagram"
				? "<ol>" +
					[
						"Collect the source material",
						"Prepare the initial draft",
						"Read the draft",
						"Check the examples",
						"Review the findings",
						alternative,
					]
						.map(
							(step) =>
								`<li><strong>${step}</strong><p>Keep the notes with the result for the next person.</p></li>`,
						)
						.join("") +
					"</ol>"
				: `<img src="/fixture-field.svg" width="1000" height="1360" alt="${alternative}" />`;
		return `<ArticleFigure kind="${kind}" caption="${caption}" label="${label}">\n  ${content}\n</ArticleFigure>`;
	})
	.join("\n\n");

export const figurePaths = {
	text: "/writing/text-figures/",
	mixed: "/writing/mixed-figures/",
	twoPlayers: "/writing/two-players/",
};
export const figureFiles = {
	...journalDocument(
		{ slug: "text-figures", title: "Text only" },
		instant,
		"text-figures.md",
		"First paragraph.\n\nSecond paragraph.",
	),
	...journalDocument(
		{ slug: "mixed-figures", title: "Mixed article" },
		instant,
		"mixed-figures.mdx",
		`import ArticleFigure from "../../components/ArticleFigure.astro";
import Timeline from "../../components/Timeline.astro";
${playerImport}

The first paragraph includes \x60inline code\x60 and an identifier ${"unbrokenIdentifier".repeat(23)}.

Read the [source notes](/#writing).

## Results

\x60\x60\x60js
${figureCode}\x60\x60\x60

<table>
  <thead><tr>${Array.from({ length: 16 }, (_, i) => `<th scope="col">Column ${i + 1}</th>`).join("")}</tr></thead>
  <tbody><tr>${Array.from({ length: 16 }, (_, i) => `<td>Result ${i + 1}</td>`).join("")}</tr></tbody>
</table>

<Timeline events={${JSON.stringify(figureEvents)}} />

## Field notes

<ArticleFigure kind="video" label="Mars episode" caption="The Mars episode in English and Vietnamese">
  <p slot="introduction">The next clip explains why the sunset on Mars looks blue.</p>
  <MarsPlayer />
</ArticleFigure>

${stills}
`,
	),
	...journalDocument(
		{ slug: "two-players", title: "Two players" },
		instant,
		"two-players.mdx",
		`${playerImport}\n\n<MarsPlayer />\n\n<MarsPlayer />`,
	),
	"public/fixture-field.svg":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1360"><rect width="1000" height="1360" fill="#24242e"/><circle cx="500" cy="650" r="200" fill="none" stroke="#fadddc" stroke-width="38"/></svg>',
};

function hiddenDocument(slug, data = {}, svg = slug) {
	return {
		...document({
			...source(slug, data, `${slug}.mdx`),
			body: `import image from "./${svg}.svg?url";\n\n<img src={image} alt="Fixture" />\n\nFixture body for ${slug}.`,
		}),
		[`src/content/writing/${svg}.svg`]: `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><desc>Fixture asset bytes for ${svg}.</desc></svg>`,
	};
}

const privateSlug = "private-fixture-slug";
const unflaggedSlug = "unflagged-fixture-slug";
export const privateFiles = {
	...hiddenDocument(privateSlug, {}, "private-fixture-asset"),
	...hiddenDocument(
		unflaggedSlug,
		{
			title: "Unflagged fixture title",
			excerpt: "Unflagged fixture excerpt",
			publishedAt: instant,
		},
		"unflagged-fixture-asset",
	),
};
export const futureFiles = hiddenDocument(
	journal.scheduled.slug,
	{
		title: journal.scheduled.title,
		excerpt: journalExcerpt(journal.scheduled),
		published: true,
		publishedAt: later,
	},
	"future-fixture-asset",
);
export const privateMarkers = [
	privateSlug,
	unflaggedSlug,
	"Unflagged fixture title",
	"Unflagged fixture excerpt",
	`Fixture body for ${privateSlug}.`,
	`Fixture body for ${unflaggedSlug}.`,
	"private-fixture-asset",
	"unflagged-fixture-asset",
	"Fixture asset bytes for private-fixture-asset.",
	"Fixture asset bytes for unflagged-fixture-asset.",
];
export const futureMarkers = [
	journal.scheduled.slug,
	journal.scheduled.title,
	journalExcerpt(journal.scheduled),
	journalBody(journal.scheduled),
	"future-fixture-asset",
	"Fixture asset bytes for future-fixture-asset.",
];

export async function distFiles(root, directory = "") {
	const entries = await readdir(join(root, directory), { withFileTypes: true });
	return (
		await Promise.all(
			entries.map(async (entry) => {
				const path = join(directory, entry.name);
				return entry.isDirectory()
					? distFiles(root, path)
					: [[path, await readFile(join(root, path))]];
			}),
		)
	).flat();
}

export async function withTestRoot(run, enclosingRoot) {
	const previous = process.env.PORTFOLIO_TEST_ROOT;
	const root = enclosingRoot ?? (await mkdtemp(join(previous ?? "/tmp", "pf-")));
	process.env.PORTFOLIO_TEST_ROOT = root;
	try {
		return await run(root);
	} finally {
		if (previous === undefined) delete process.env.PORTFOLIO_TEST_ROOT;
		else process.env.PORTFOLIO_TEST_ROOT = previous;
		if (!enclosingRoot) await rm(root, { recursive: true, force: true });
	}
}

export async function buildCase(files, instant, reuseRoot) {
	const testRoot = process.env.PORTFOLIO_TEST_ROOT;
	if (!testRoot) throw new Error("buildCase requires a portfolio test root");
	const root = reuseRoot ?? join(testRoot, String(++caseNumber));
	const dist = join(root, "dist");
	if (!reuseRoot) {
		await mkdir(root);
		for (const path of [
			"src",
			"public",
			"scripts",
			"package.json",
			"pnpm-lock.yaml",
			"tsconfig.json",
			"lighthouserc.json",
			"astro.config.mjs",
		]) {
			await cp(join(checkout, path), join(root, path), {
				recursive: true,
				filter: (source) => source !== join(checkout, writing),
			});
		}
		const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
		const bin = join(root, "node_modules/.bin");
		await mkdir(bin, { recursive: true });
		for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
			const installed = join(checkout, "node_modules", name);
			const link = join(root, "node_modules", name);
			await mkdir(dirname(link), { recursive: true });
			await symlink(installed, link, "dir");
			const manifest = JSON.parse(await readFile(join(installed, "package.json"), "utf8"));
			const commands =
				typeof manifest.bin === "string"
					? { [name.split("/").at(-1)]: manifest.bin }
					: manifest.bin;
			for (const [command, executable] of Object.entries(commands ?? {})) {
				await symlink(join(installed, executable), join(bin, command), "file");
			}
		}
		const configPath = join(root, "src/content.config.ts");
		const config = await readFile(configPath, "utf8");
		await writeFile(
			configPath,
			config.replace(
				registration,
				`writingLoader(() => {
	console.log("portfolio fixture clock");
	return process.env.PORTFOLIO_INSTANT;
})`,
			),
		);
	}
	for (const [path, contents] of Object.entries(files)) {
		const destination = join(root, path);
		await mkdir(dirname(destination), { recursive: true });
		await writeFile(destination, contents);
	}
	const result = spawnSync("pnpm", ["run", "build"], {
		cwd: root,
		env: {
			...process.env,
			TMPDIR: testRoot,
			PORTFOLIO_INSTANT: instant,
			ASTRO_TELEMETRY_DISABLED: "1",
		},
		encoding: "utf8",
	});
	if (result.error) throw result.error;
	return { root, dist, status: result.status, log: result.stdout + result.stderr };
}
