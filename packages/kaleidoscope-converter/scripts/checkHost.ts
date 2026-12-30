// `pnpm --filter @classicy/kaleidoscope-converter check:host`: a new Vite and
// React app, in a temporary directory outside this repository, that installs
// the packed core, the packed Platinum package and the Reference scheme as the
// built command converts it, and builds. Run `pnpm build:source` first. It
// needs the network (npm installs the rest from the registry), so CI does not
// run it.
//
//   node scripts/checkHost.ts [--keep]    --keep leaves the app in place
//
// Build script, not library code: it reports through stdout/stderr and exit
// codes. Erasable TypeScript syntax only, so Node runs it directly.
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const COMMAND = join(PACKAGE, "bin/classicy-kaleidoscope-converter.js");
const SCHEME = join(
	PACKAGE,
	"test/fixtures/scriptoscope-reference/scheme.rsrc",
);
const CORE = "@classicy/classicy";
const PLATINUM = "@classicy/appearance-platinum";

/** Runs a program with its output shown. Throws unless it exits with 0. */
function run(cwd: string, program: string, args: string[]): void {
	const line = [program, ...args].join(" ");
	process.stdout.write(`\n== ${line}\n`);
	const { status, signal, error } = spawnSync(program, args, {
		cwd,
		stdio: "inherit",
		// npm and pnpm are `.cmd` files on Windows, which only a shell runs.
		shell: program !== process.execPath && process.platform === "win32",
	});
	if (status !== 0)
		throw new Error(`\`${line}\` ended with ${status ?? signal ?? error}.`);
}

/** Packs a workspace package as it is published; the tarball's path. */
function pack(directory: string, out: string): string {
	mkdirSync(out);
	// Without lifecycle scripts: the core's `prepare` sets up git hooks.
	run(directory, "pnpm", [
		"--config.ignore-scripts=true",
		"pack",
		"--pack-destination",
		out,
	]);
	const [tarball] = readdirSync(out);
	if (tarball === undefined)
		throw new Error(`pnpm pack wrote no tarball for ${directory}.`);
	return join(out, tarball);
}

/** The range that this repository installs a package at. */
function rangeOf(name: string): string {
	const { devDependencies } = JSON.parse(
		readFileSync(join(ROOT, "package.json"), "utf8"),
	) as { devDependencies: Record<string, string> };
	const range = devDependencies[name];
	if (range === undefined)
		throw new Error(`The root's devDependencies have no ${name}.`);
	return range;
}

/** Converts the scheme in the host, as a person would; the package's name. */
function convertInto(host: string): string {
	run(host, process.execPath, [COMMAND, SCHEME, "--strict"]);
	const name = readdirSync(host).find((each) =>
		each.startsWith("classicy-appearance-"),
	);
	if (name === undefined)
		throw new Error("The command wrote no package into the host.");
	return name;
}

function writeHost(
	host: string,
	converted: string,
	tarballs: { core: string; platinum: string },
): void {
	const files = {
		"package.json": JSON.stringify(
			{
				name: "kaleidoscope-check-host",
				private: true,
				type: "module",
				scripts: { build: "vite build" },
				dependencies: {
					[CORE]: `file:${tarballs.core}`,
					[PLATINUM]: `file:${tarballs.platinum}`,
					[converted]: `file:./${converted}`,
					react: rangeOf("react"),
					"react-dom": rangeOf("react-dom"),
				},
				devDependencies: {
					"@vitejs/plugin-react": rangeOf("@vitejs/plugin-react"),
					vite: rangeOf("vite"),
				},
			},
			null,
			2,
		),
		// Only what every Classicy host sets, and nothing for the converted package.
		"vite.config.js": `import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react()],
	optimizeDeps: { exclude: ["${CORE}", "${PLATINUM}"] },
});
`,
		"index.html": `<!doctype html>
<html lang="en">
	<head>
		<meta charset="UTF-8" />
		<title>Check host</title>
	</head>
	<body>
		<div id="root"></div>
		<script type="module" src="/main.jsx"></script>
	</body>
</html>
`,
		"main.jsx": `import { Classicy } from "${CORE}";
import { createRoot } from "react-dom/client";
import { appearancePackageId } from "${converted}";

createRoot(document.getElementById("root")).render(
	<Classicy
		defaultState={{
			System: { Manager: { Appearance: { packageId: appearancePackageId } } },
		}}
	/>,
);
`,
	};
	for (const [name, content] of Object.entries(files))
		writeFileSync(join(host, name), content);
}

/** Whether what Vite built holds the converted sheet, by its quoted scope. */
function holdsSheet(host: string, id: string): boolean {
	const scope = `[data-classicy-appearance="${id}"]`;
	// In a script the sheet is a string, whose quotes may be escaped.
	const spellings = [scope, scope.replaceAll('"', '\\"')];
	return readdirSync(join(host, "dist"), { recursive: true, encoding: "utf8" })
		.filter((file) => /\.(?:css|js)$/.test(file))
		.map((file) => readFileSync(join(host, "dist", file), "utf8"))
		.some((text) => spellings.some((each) => text.includes(each)));
}

function check(scratch: string): void {
	const host = join(scratch, "host");
	mkdirSync(host);
	const tarballs = {
		core: pack(ROOT, join(scratch, "core")),
		platinum: pack(
			join(ROOT, "packages/appearance/platinum"),
			join(scratch, "platinum"),
		),
	};
	const converted = convertInto(host);
	writeHost(host, converted, tarballs);
	run(host, "npm", ["install", "--no-audit", "--no-fund"]);
	run(host, "npm", ["run", "build"]);

	const { package: made } = JSON.parse(
		readFileSync(join(host, converted, "report.json"), "utf8"),
	) as { package: { id: string } };
	if (!holdsSheet(host, made.id))
		throw new Error(`The built host does not hold the sheet of "${made.id}".`);
	process.stdout.write(`\nThe host builds, and holds "${made.id}".\n`);
}

const keep = process.argv.includes("--keep");
const scratch = mkdtempSync(join(tmpdir(), "classicy-kaleidoscope-host-"));
try {
	check(scratch);
} catch (error) {
	process.stderr.write(
		`\n${error instanceof Error ? error.message : String(error)}\n`,
	);
	process.exitCode = 1;
} finally {
	if (keep) process.stdout.write(`Kept ${scratch}\n`);
	else rmSync(scratch, { recursive: true, force: true });
}
