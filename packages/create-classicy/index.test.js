import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	APPEARANCES,
	isValidPackageName,
	ownVersion,
	packageManagerFrom,
	parseAppearances,
	parseCommandLine,
	scaffold,
	shellWord,
	TEMPLATES,
	templatesDir,
	toValidPackageName,
} from "./index.js";

const cli = join(import.meta.dirname, "index.js");
const dirs = [];
afterEach(() => {
	for (const dir of dirs.splice(0))
		rmSync(dir, { recursive: true, force: true });
});
const scratch = () => {
	const dir = mkdtempSync(join(tmpdir(), "create-classicy-"));
	dirs.push(dir);
	return dir;
};
const read = (dir, file) => readFileSync(join(dir, file), "utf8");

describe("the templates", () => {
	it("reads the repository's templates/ from a checkout", () => {
		expect(templatesDir()).toBe(
			join(import.meta.dirname, "..", "..", "templates"),
		);
	});

	it("has a directory for every template offered, and offers every directory", () => {
		expect(readdirSync(templatesDir()).sort()).toEqual(
			TEMPLATES.map((t) => t.name).sort(),
		);
	});

	it("ships its .gitignore as _gitignore, which npm keeps in a tarball", () => {
		for (const { name } of TEMPLATES) {
			expect(existsSync(join(templatesDir(), name, "_gitignore"))).toBe(true);
			expect(existsSync(join(templatesDir(), name, ".gitignore"))).toBe(false);
		}
	});
});

describe("scaffold", () => {
	it("writes a Platinum app named after the directory, at this version", () => {
		const target = join(scratch(), "my-app");
		const files = scaffold({
			targetDir: target,
			packageName: "my-app",
			appearances: ["platinum"],
			version: "9.1.0",
		});
		expect(files).toContain(".gitignore");
		expect(files).not.toContain("_gitignore");
		expect(files).toContain("src/main.tsx");
		const manifest = JSON.parse(read(target, "package.json"));
		expect(manifest.name).toBe("my-app");
		expect(
			Object.entries(manifest.dependencies).filter(([n]) =>
				n.startsWith("@classicy/"),
			),
		).toEqual([
			["@classicy/appearance-platinum", "^9.1.0"],
			["@classicy/classicy", "^9.1.0"],
		]);
		const main = read(target, "src/main.tsx");
		expect(main).toContain('import "@classicy/appearance-platinum";\n');
		expect(main).toContain("<Classicy>");
		expect(read(target, "vite.config.ts")).toContain(
			'exclude: ["@classicy/classicy", "@classicy/appearance-platinum"],',
		);
	});

	it("installs, imports and excludes each appearance chosen, seeding the first when it is not Platinum", () => {
		const target = join(scratch(), "app");
		scaffold({
			targetDir: target,
			packageName: "app",
			appearances: ["windows98", "system7"],
			version: "9.1.0",
		});
		const deps = JSON.parse(read(target, "package.json")).dependencies;
		expect(deps["@classicy/appearance-windows98"]).toBe("^9.1.0");
		expect(deps["@classicy/appearance-system7"]).toBe("^9.1.0");
		expect(deps["@classicy/appearance-platinum"]).toBeUndefined();
		expect(Object.keys(deps)).toEqual([...Object.keys(deps)].sort());
		const main = read(target, "src/main.tsx");
		expect(main).toContain(
			'import "@classicy/appearance-windows98";\nimport "@classicy/appearance-system7";\n',
		);
		expect(main).not.toContain('import "@classicy/appearance-platinum"');
		expect(main).toContain('packageId: "windows98"');
		expect(read(target, "vite.config.ts")).toContain(
			'exclude: ["@classicy/classicy", "@classicy/appearance-windows98", "@classicy/appearance-system7"],',
		);
	});

	it("refuses a directory that is not empty, unless told to overwrite it", () => {
		const target = scratch();
		writeFileSync(join(target, "notes.txt"), "keep?");
		mkdirSync(join(target, ".git"));
		const options = {
			targetDir: target,
			packageName: "app",
			appearances: ["platinum"],
		};
		expect(() => scaffold(options)).toThrow(/not empty/);
		scaffold({ ...options, overwrite: true });
		expect(existsSync(join(target, "notes.txt"))).toBe(false);
		expect(existsSync(join(target, ".git"))).toBe(true);
		expect(existsSync(join(target, "package.json"))).toBe(true);
	});

	it("takes a directory holding only .git as empty", () => {
		const target = scratch();
		mkdirSync(join(target, ".git"));
		scaffold({
			targetDir: target,
			packageName: "app",
			appearances: ["platinum"],
		});
		expect(existsSync(join(target, "package.json"))).toBe(true);
	});

	it("refuses an unknown template, a bad package name or no appearance", () => {
		const targetDir = join(scratch(), "x");
		expect(() =>
			scaffold({
				targetDir,
				packageName: "x",
				appearances: ["platinum"],
				template: "vue",
			}),
		).toThrow(/Unknown template/);
		expect(() =>
			scaffold({
				targetDir,
				packageName: "Bad Name",
				appearances: ["platinum"],
			}),
		).toThrow(/not a valid npm package name/);
		expect(() =>
			scaffold({ targetDir, packageName: "x", appearances: [] }),
		).toThrow(/at least one/);
	});
});

describe("options", () => {
	it("parses appearances in order, without repeats, or all", () => {
		expect(parseAppearances("Windows98, platinum,windows98")).toEqual([
			"windows98",
			"platinum",
		]);
		expect(parseAppearances("all")).toEqual(APPEARANCES.map((a) => a.id));
		expect(() => parseAppearances("os2")).toThrow(/Unknown appearance "os2"/);
		expect(() => parseAppearances(" , ")).toThrow(/at least one/);
	});

	it("parses the command line", () => {
		expect(
			parseCommandLine(["site", "-a", "system7", "-y", "--overwrite"]),
		).toMatchObject({
			directory: "site",
			appearances: ["system7"],
			yes: true,
			overwrite: true,
		});
		expect(parseCommandLine([])).toMatchObject({
			directory: undefined,
			appearances: undefined,
		});
		expect(() => parseCommandLine(["a", "b"])).toThrow(/one directory/);
		expect(() => parseCommandLine(["--nope"])).toThrow();
	});

	it("names packages as npm takes them", () => {
		expect(isValidPackageName("my-app")).toBe(true);
		expect(isValidPackageName("@me/app")).toBe(true);
		expect(isValidPackageName("My App")).toBe(false);
		expect(toValidPackageName("My Classic App!")).toBe("my-classic-app");
		expect(toValidPackageName("_x")).toBe("x");
		expect(toValidPackageName("!!!")).toBe("classicy-app");
		expect(toValidPackageName("--a--b--")).toBe("a--b");
	});

	it("trims a long run of hyphens in linear time", () => {
		const name = `a${"-".repeat(100_000)}!b`;
		const started = performance.now();
		expect(toValidPackageName(name)).toBe(`a${"-".repeat(100_001)}b`);
		expect(performance.now() - started).toBeLessThan(1000);
	});

	it("tells the package manager from its user agent", () => {
		expect(
			packageManagerFrom("pnpm/10.12.1 npm/? node/v24.0.0 linux x64"),
		).toBe("pnpm");
		expect(packageManagerFrom("yarn/4.0.0 npm/? node/v24")).toBe("yarn");
		expect(packageManagerFrom("npm/11.0.0 node/v24")).toBe("npm");
		expect(packageManagerFrom(undefined)).toBe("npm");
	});
});

describe("the command", () => {
	const run = (args, cwd) =>
		spawnSync(process.execPath, [cli, ...args], {
			cwd,
			encoding: "utf8",
			env: { ...process.env, npm_config_user_agent: "pnpm/10.0.0 node/v24" },
		});

	it("scaffolds without asking under --yes and says what to run next", () => {
		const cwd = scratch();
		const result = run(["shop", "--appearance", "system7", "--yes"], cwd);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain(
			"Created shop with @classicy/appearance-system7.",
		);
		expect(result.stdout).toContain("cd shop\n  pnpm install\n  pnpm dev");
		expect(JSON.parse(read(join(cwd, "shop"), "package.json")).name).toBe(
			"shop",
		);
	});

	it("fails clearly on a directory that is not empty, with no terminal to ask", () => {
		const cwd = scratch();
		mkdirSync(join(cwd, "taken"));
		writeFileSync(join(cwd, "taken", "a.txt"), "");
		const result = run(["taken", "--yes"], cwd);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain(
			"create-classicy: taken is not empty. Pass --overwrite",
		);
	});

	it("prints its version and help", () => {
		expect(run(["--version"]).stdout.trim()).toBe(ownVersion());
		expect(run(["--help"]).stdout).toContain(
			"Usage: create-classicy [directory] [options]",
		);
	});
});

describe("the package", () => {
	const manifest = JSON.parse(read(import.meta.dirname, "package.json"));
	const root = JSON.parse(
		read(join(import.meta.dirname, "..", ".."), "package.json"),
	);

	it("is released at the core's version", () => {
		expect(manifest.version).toBe(root.version);
	});

	it("runs as create-classicy, so `npm create classicy` finds it", () => {
		expect(manifest.name).toBe("create-classicy");
		expect(manifest.bin).toEqual({ "create-classicy": "index.js" });
		expect(
			read(import.meta.dirname, "index.js").startsWith("#!/usr/bin/env node\n"),
		).toBe(true);
	});

	it("ships the templates it copies in at pack time", () => {
		expect(manifest.files).toEqual(["index.js", "templates", "LICENSE"]);
		expect(manifest.scripts.prepack).toBe("node scripts/copyTemplates.js");
	});
});

describe("a template inside node_modules (as npx installs it)", () => {
	it("is copied whole, skipping only the template's own node_modules and dist", async () => {
		const { cpSync } = await import("node:fs");
		const templates = join(
			scratch(),
			"node_modules",
			"create-classicy",
			"templates",
		);
		cpSync(templatesDir(), templates, { recursive: true });
		mkdirSync(join(templates, "react-ts", "node_modules", "x"), {
			recursive: true,
		});
		mkdirSync(join(templates, "react-ts", "dist"), { recursive: true });
		const target = join(scratch(), "app");
		scaffold({
			targetDir: target,
			packageName: "app",
			appearances: ["platinum"],
			templates,
		});
		expect(existsSync(join(target, "package.json"))).toBe(true);
		expect(existsSync(join(target, "src", "HelloApp", "hello.png"))).toBe(true);
		expect(existsSync(join(target, "node_modules"))).toBe(false);
		expect(existsSync(join(target, "dist"))).toBe(false);
	});
});

describe("an installed package (as npm lays it out)", () => {
	it("finds its own templates when run from node_modules, with none passed in", async () => {
		const { cpSync } = await import("node:fs");
		const installed = join(scratch(), "node_modules", "create-classicy");
		mkdirSync(installed, { recursive: true });
		for (const file of ["index.js", "package.json"])
			cpSync(join(import.meta.dirname, file), join(installed, file));
		cpSync(templatesDir(), join(installed, "templates"), { recursive: true });
		const cwd = scratch();
		const result = spawnSync(
			process.execPath,
			[join(installed, "index.js"), "app", "--yes"],
			{ cwd, encoding: "utf8" },
		);
		expect(result.status, result.stderr).toBe(0);
		expect(JSON.parse(read(join(cwd, "app"), "package.json")).name).toBe("app");
		expect(existsSync(join(cwd, "app", "src", "HelloApp", "hello.png"))).toBe(
			true,
		);
	});
});

describe("safety", () => {
	it("quotes the printed directory as one shell word", () => {
		expect(shellWord("my-app")).toBe("my-app");
		expect(shellWord("../sites/my_app.v2")).toBe("../sites/my_app.v2");
		expect(shellWord("My App")).toBe("'My App'");
		expect(shellWord("a;rm -rf ~")).toBe("'a;rm -rf ~'");
		expect(shellWord("$(id)")).toBe("'$(id)'");
		expect(shellWord("it's")).toBe("'it'\\''s'");
	});

	it("refuses to empty a symbolic link's directory, even with --overwrite", async () => {
		const { symlinkSync } = await import("node:fs");
		const real = scratch();
		writeFileSync(join(real, "keep.txt"), "mine");
		const link = join(scratch(), "link");
		symlinkSync(real, link, "dir");
		expect(() =>
			scaffold({
				targetDir: link,
				packageName: "app",
				appearances: ["platinum"],
				overwrite: true,
			}),
		).toThrow(/symbolic link/);
		expect(read(real, "keep.txt")).toBe("mine");
	});

	it("asks for the Node versions the template's Vite runs on", () => {
		const vite = "^20.19.0 || >=22.12.0";
		expect(
			JSON.parse(read(import.meta.dirname, "package.json")).engines.node,
		).toBe(vite);
		for (const { name } of TEMPLATES)
			expect(
				JSON.parse(read(join(templatesDir(), name), "package.json")).engines
					.node,
			).toBe(vite);
	});
});
