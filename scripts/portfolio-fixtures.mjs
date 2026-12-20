import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const checkout = fileURLToPath(new URL("../", import.meta.url));
const writing = "src/content/writing";
const registration = "writingLoader(() => new Date().toISOString())";
let caseNumber = 0;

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
