#!/usr/bin/env node
// create-classicy: scaffolds a new Classicy application.
//
//   npm create classicy@latest [directory] [-- options]
//   npx create-classicy [directory] [options]
//
// It copies a template (the repository's templates/<name>, shipped in this
// package's tarball) into the directory, names the package after it, pins
// every @classicy/* dependency to this CLI's own version (the packages are
// released together), and installs the Appearance Packages chosen.

import {
	cpSync,
	existsSync,
	lstatSync,
	readdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));

/** The templates offered, by `--template` name. */
export const TEMPLATES = [
	{ name: "react-ts", label: "Vite + React + TypeScript" },
];

/** The Appearance Packages offered, by `--appearance` id. */
export const APPEARANCES = [
	{ id: "platinum", label: "Platinum (Mac OS 8)" },
	{ id: "system7", label: "System 7 (System 7.5, color and black and white)" },
	{
		id: "windows98",
		label: "Windows 98 (Windows 95 and 98, with the taskbar)",
	},
];

export const DEFAULT_TEMPLATE = "react-ts";
export const DEFAULT_APPEARANCES = ["platinum"];
export const DEFAULT_DIRECTORY = "classicy-app";

/** The npm name of an Appearance Package. */
export const appearancePackageName = (id) => `@classicy/appearance-${id}`;

// The template is a working Platinum app; these are the lines the scaffold
// rewrites for the packages chosen.
const TEMPLATE_APPEARANCE = "platinum";

/** This CLI's version, which every @classicy/* package shares. */
export function ownVersion() {
	return JSON.parse(readFileSync(join(here, "package.json"), "utf8")).version;
}

/**
 * Where the templates are: the repository's templates/ in a checkout (where
 * scripts/, which is not published, sits beside this file), else the copy
 * the published package carries.
 */
export function templatesDir() {
	return existsSync(join(here, "scripts"))
		? join(here, "..", "..", "templates")
		: join(here, "templates");
}

/** Whether `name` is a valid npm package name (create-vite's rule). */
export const isValidPackageName = (name) =>
	/^(?:@[a-z\d\-*~][a-z\d\-*._~]*\/)?[a-z\d\-~][a-z\d\-._~]*$/.test(name);

/**
 * `text` without its leading and trailing hyphens. A loop, not `/^-+|-+$/`:
 * that regex retries `-+$` at every hyphen of a long run, quadratic time.
 */
const trimHyphens = (text) => {
	let start = 0;
	let end = text.length;
	while (start < end && text[start] === "-") start++;
	while (end > start && text[end - 1] === "-") end--;
	return text.slice(start, end);
};

/** A valid npm package name made from a directory name. */
export const toValidPackageName = (name) =>
	trimHyphens(
		name
			.trim()
			.toLowerCase()
			.replace(/\s+/g, "-")
			.replace(/^[._]/, "")
			.replace(/[^a-z\d\-~]+/g, "-"),
	) || DEFAULT_DIRECTORY;

/** Whether a directory is missing or holds nothing but a `.git` folder. */
export function isEmptyDirectory(dir) {
	if (!existsSync(dir)) return true;
	return readdirSync(dir).every((entry) => entry === ".git");
}

/**
 * Parses `--appearance` input ("platinum,windows98", "all") into ids, in the
 * order given, without repeats. Throws on an unknown id.
 */
export function parseAppearances(value) {
	if (value === "all") return APPEARANCES.map((a) => a.id);
	const ids = [];
	for (const raw of value.split(",")) {
		const id = raw.trim().toLowerCase();
		if (!id) continue;
		if (!APPEARANCES.some((a) => a.id === id))
			throw new Error(
				`Unknown appearance "${id}". Choose from ${APPEARANCES.map((a) => a.id).join(", ")}, or "all".`,
			);
		if (!ids.includes(id)) ids.push(id);
	}
	if (ids.length === 0) throw new Error("Choose at least one appearance.");
	return ids;
}

const sortKeys = (object) =>
	Object.fromEntries(
		Object.entries(object).sort(([a], [b]) => a.localeCompare(b)),
	);

/**
 * Writes the template into `targetDir` and adapts it. Returns the files
 * written, relative to `targetDir`.
 *
 * @param {{
 *   targetDir: string,
 *   packageName: string,
 *   appearances: string[],
 *   template?: string,
 *   version?: string,
 *   templates?: string,
 *   overwrite?: boolean,
 * }} options
 */
export function scaffold({
	targetDir,
	packageName,
	appearances,
	template = DEFAULT_TEMPLATE,
	version = ownVersion(),
	templates = templatesDir(),
	overwrite = false,
}) {
	if (!TEMPLATES.some((t) => t.name === template))
		throw new Error(
			`Unknown template "${template}". Choose from ${TEMPLATES.map((t) => t.name).join(", ")}.`,
		);
	if (!isValidPackageName(packageName))
		throw new Error(`"${packageName}" is not a valid npm package name.`);
	if (appearances.length === 0)
		throw new Error("Choose at least one appearance.");
	const source = join(templates, template);
	if (!existsSync(source)) throw new Error(`No template at ${source}.`);

	if (!isEmptyDirectory(targetDir)) {
		// Emptying a link would empty the directory it points to.
		if (lstatSync(targetDir).isSymbolicLink())
			throw new Error(
				`${targetDir} is a symbolic link to a directory that is not empty; choose the directory itself.`,
			);
		if (!overwrite)
			throw new Error(
				`${targetDir} is not empty. Pass --overwrite to empty it first.`,
			);
		for (const entry of readdirSync(targetDir))
			if (entry !== ".git")
				rmSync(join(targetDir, entry), { recursive: true, force: true });
	}

	// Skip a template's own build output, judged by the path inside the
	// template: under npx the template itself sits in a node_modules folder.
	cpSync(source, targetDir, {
		recursive: true,
		filter: (path) =>
			!/(^|[\\/])(node_modules|dist)([\\/]|$)/.test(relative(source, path)),
	});
	// npm drops a .gitignore from a published tarball, so it ships as _gitignore.
	const gitignore = join(targetDir, "_gitignore");
	if (existsSync(gitignore))
		renameSync(gitignore, join(targetDir, ".gitignore"));

	const range = `^${version}`;
	const packages = appearances.map(appearancePackageName);

	// package.json: the name, and every @classicy/* dependency at this version.
	const manifestPath = join(targetDir, "package.json");
	const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
	manifest.name = packageName;
	const dependencies = Object.fromEntries(
		Object.entries(manifest.dependencies ?? {}).filter(
			([name]) => !name.startsWith("@classicy/"),
		),
	);
	dependencies["@classicy/classicy"] = range;
	for (const name of packages) dependencies[name] = range;
	manifest.dependencies = sortKeys(dependencies);
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, "\t")}\n`);

	// The entry: one import per Appearance Package, the first the default.
	replaceInFile(
		join(targetDir, "src", "main.tsx"),
		`import "${appearancePackageName(TEMPLATE_APPEARANCE)}";\n`,
		packages.map((name) => `import "${name}";\n`).join(""),
	);

	// A first visit starts in Platinum whenever it is installed (it is the
	// default package id), so seed the first package chosen when it is another.
	if (appearances[0] !== TEMPLATE_APPEARANCE)
		replaceInFile(
			join(targetDir, "src", "main.tsx"),
			"<Classicy>",
			`<Classicy\n\t\t\tdefaultState={{\n\t\t\t\tSystem: { Manager: { Appearance: { packageId: "${appearances[0]}" } } },\n\t\t\t}}\n\t\t>`,
		);

	// vite.config.ts: no pre-bundling for any Classicy package.
	replaceInFile(
		join(targetDir, "vite.config.ts"),
		`exclude: ["@classicy/classicy", "${appearancePackageName(TEMPLATE_APPEARANCE)}"],`,
		`exclude: [${["@classicy/classicy", ...packages].map((name) => `"${name}"`).join(", ")}],`,
	);

	return listFiles(targetDir).filter((file) => !file.startsWith(".git/"));
}

function replaceInFile(file, from, to) {
	const text = readFileSync(file, "utf8");
	if (!text.includes(from))
		throw new Error(`The template's ${basename(file)} has no ${from.trim()}`);
	writeFileSync(file, text.replace(from, to));
}

function listFiles(dir, prefix = "") {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = prefix ? `${prefix}/${entry.name}` : entry.name;
		return entry.isDirectory()
			? listFiles(join(dir, entry.name), path)
			: [path];
	});
}

/**
 * A path as a POSIX shell word: bare when it holds only safe characters,
 * else single-quoted, so the printed `cd` line runs nothing in a name.
 */
export const shellWord = (path) =>
	/^[\w@%+=:,./-]+$/.test(path) ? path : `'${path.replaceAll("'", "'\\''")}'`;

/** The package manager that ran this, from npm_config_user_agent. */
export function packageManagerFrom(userAgent = "") {
	const name = userAgent.split(" ")[0]?.split("/")[0];
	return ["pnpm", "yarn", "bun", "npm"].includes(name) ? name : "npm";
}

const HELP = `Usage: create-classicy [directory] [options]

Creates a new Classicy application in the directory (default: ${DEFAULT_DIRECTORY}).

Options:
  -t, --template <name>      ${TEMPLATES.map((t) => `${t.name} (${t.label})`).join(", ")}
  -a, --appearance <ids>     Appearance Packages, comma separated, the first the
                             default look: ${APPEARANCES.map((a) => a.id).join(", ")}, or all
                             (default: ${DEFAULT_APPEARANCES.join(",")})
      --overwrite            Empty a directory that is not empty first
  -y, --yes                  Ask nothing; take the defaults for what is not given
  -h, --help                 Show this help
  -v, --version              Show the version
`;

/** Parses the command line into options (throws on a bad flag). */
export function parseCommandLine(argv) {
	const { values, positionals } = parseArgs({
		args: argv,
		allowPositionals: true,
		options: {
			template: { type: "string", short: "t" },
			appearance: { type: "string", short: "a" },
			overwrite: { type: "boolean" },
			yes: { type: "boolean", short: "y" },
			help: { type: "boolean", short: "h" },
			version: { type: "boolean", short: "v" },
		},
	});
	if (positionals.length > 1)
		throw new Error(`Give one directory, not ${positionals.length}.`);
	return {
		directory: positionals[0],
		template: values.template,
		appearances:
			values.appearance === undefined
				? undefined
				: parseAppearances(values.appearance),
		overwrite: values.overwrite ?? false,
		yes: values.yes ?? false,
		help: values.help ?? false,
		version: values.version ?? false,
	};
}

async function ask(rl, question, fallback) {
	const answer = (
		await rl.question(fallback ? `${question} (${fallback}) ` : `${question} `)
	).trim();
	return answer || fallback;
}

export async function main(argv = process.argv.slice(2)) {
	const options = parseCommandLine(argv);
	if (options.help) {
		process.stdout.write(HELP);
		return;
	}
	if (options.version) {
		process.stdout.write(`${ownVersion()}\n`);
		return;
	}

	const interactive = !options.yes && process.stdin.isTTY;
	const rl = interactive
		? createInterface({ input: process.stdin, output: process.stdout })
		: undefined;
	try {
		let directory = options.directory;
		if (directory === undefined)
			directory = rl
				? await ask(rl, "Project name:", DEFAULT_DIRECTORY)
				: DEFAULT_DIRECTORY;
		const targetDir = resolve(directory);
		const packageName = isValidPackageName(basename(targetDir))
			? basename(targetDir)
			: toValidPackageName(basename(targetDir));

		const template = options.template ?? DEFAULT_TEMPLATE;

		let appearances = options.appearances;
		if (appearances === undefined && rl) {
			process.stdout.write(
				`Appearance Packages (the first chosen is the default look):\n${APPEARANCES.map((a, i) => `  ${i + 1}. ${a.id}: ${a.label}`).join("\n")}\n`,
			);
			for (;;) {
				const answer = await ask(
					rl,
					"Choose by number or id, comma separated, or all:",
					"1",
				);
				try {
					appearances = parseAppearances(
						answer
							.split(",")
							.map((part) => APPEARANCES[Number(part.trim()) - 1]?.id ?? part)
							.join(","),
					);
					break;
				} catch (error) {
					process.stdout.write(`${error.message}\n`);
				}
			}
		}
		appearances ??= DEFAULT_APPEARANCES;

		let overwrite = options.overwrite;
		if (!overwrite && !isEmptyDirectory(targetDir)) {
			if (!rl)
				throw new Error(
					`${directory} is not empty. Pass --overwrite to empty it first.`,
				);
			const answer = await ask(
				rl,
				`${directory} is not empty. Remove its files and continue? (y/N)`,
			);
			if (!/^y(es)?$/i.test(answer ?? "")) {
				process.stdout.write("Cancelled.\n");
				return;
			}
			overwrite = true;
		}

		scaffold({ targetDir, packageName, appearances, template, overwrite });

		const pm = packageManagerFrom(process.env.npm_config_user_agent);
		const cd = relative(process.cwd(), targetDir);
		process.stdout.write(
			`\nCreated ${packageName} with ${appearances.map(appearancePackageName).join(", ")}.\n\nNext:\n${cd ? `  cd ${shellWord(cd)}\n` : ""}  ${pm} install\n  ${pm === "npm" ? "npm run dev" : `${pm} dev`}\n`,
		);
	} finally {
		rl?.close();
	}
}

const invokedDirectly = (() => {
	try {
		// npm links the bin into node_modules/.bin; compare the real paths.
		return (
			process.argv[1] !== undefined &&
			realpathSync(fileURLToPath(import.meta.url)) ===
				realpathSync(process.argv[1])
		);
	} catch {
		return false;
	}
})();

if (invokedDirectly)
	main().catch((error) => {
		process.stderr.write(`create-classicy: ${error.message}\n`);
		process.exit(1);
	});
