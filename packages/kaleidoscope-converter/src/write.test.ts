import * as fs from "node:fs/promises";
import { mkdir, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isConverterReport, REPORT_GENERATOR } from "./report.ts";
import { WriteError, writePackage } from "./write.ts";

// The real functions, which a test can make fail once.
vi.mock("node:fs/promises", async (importOriginal) => {
	const real = await importOriginal<typeof import("node:fs/promises")>();
	return { ...real, rename: vi.fn(real.rename), rm: vi.fn(real.rm) };
});

const REPORT = JSON.stringify({ generator: REPORT_GENERATOR });
const FILES = new Map<string, string | Uint8Array>([
	["report.json", REPORT],
	["index.js", "new"],
	["art/deep/a.png", new Uint8Array([1, 2, 255])],
]);

let parent: string;
let target: string;
beforeEach(async () => {
	parent = await mkdtemp(path.join(tmpdir(), "write-package-"));
	target = path.join(parent, "package");
});
afterEach(async () => {
	vi.mocked(fs.rename).mockClear();
	await rm(parent, { recursive: true, force: true });
});

/** Every file under `parent` with its bytes as text, and every directory. */
async function contents(): Promise<Record<string, string>> {
	const found: Record<string, string> = {};
	const list = await readdir(parent, { recursive: true, withFileTypes: true });
	for (const each of list) {
		const full = path.join(each.parentPath, each.name);
		found[path.relative(parent, full)] = each.isDirectory()
			? "<directory>"
			: each.isSymbolicLink()
				? "<link>"
				: await readFile(full, "latin1");
	}
	return found;
}

async function put(files: Record<string, string>): Promise<void> {
	for (const [name, text] of Object.entries(files)) {
		await mkdir(path.dirname(path.join(target, name)), { recursive: true });
		await fs.writeFile(path.join(target, name), text);
	}
}

async function errorOf(run: Promise<void>): Promise<WriteError> {
	const error = await run.then(
		() => new Error("it resolved"),
		(reason: unknown) => reason,
	);
	if (!(error instanceof WriteError)) throw error;
	return error;
}

const WRITTEN = {
	package: "<directory>",
	"package/report.json": REPORT,
	"package/index.js": "new",
	"package/art": "<directory>",
	"package/art/deep": "<directory>",
	"package/art/deep/a.png": "\x01\x02\xff",
};

describe("writePackage", () => {
	it("writes every file, with its directories", async () => {
		await writePackage(FILES, target, { force: false });
		expect(await contents()).toEqual(WRITTEN);
	});

	it("makes the directories above the target", async () => {
		await writePackage(FILES, path.join(parent, "a/b"), { force: false });
		expect((await contents())["a/b/index.js"]).toBe("new");
	});

	it("gives the package the mode of any new directory", async () => {
		await mkdir(path.join(parent, "plain"));
		await writePackage(FILES, target, { force: false });
		const modeOf = async (dir: string) => (await fs.stat(dir)).mode;
		expect(await modeOf(target)).toBe(await modeOf(path.join(parent, "plain")));
	});

	it("refuses a target that exists", async () => {
		await mkdir(target);
		expect(
			(await errorOf(writePackage(FILES, target, { force: false }))).code,
		).toBe("exists");
		expect(await contents()).toEqual({ package: "<directory>" });

		const file = path.join(parent, "file");
		await fs.writeFile(file, "mine");
		expect(
			(await errorOf(writePackage(FILES, file, { force: false }))).code,
		).toBe("exists");
		expect(await contents()).toEqual({ package: "<directory>", file: "mine" });
	});

	it("replaces a converted package under force", async () => {
		await put({ "report.json": REPORT, "index.js": "old", "art/old.png": "o" });
		expect(isConverterReport(JSON.parse(REPORT))).toBe(true);
		await writePackage(FILES, target, { force: true });
		expect(await contents()).toEqual(WRITTEN);
	});

	it("writes a target that does not exist under force", async () => {
		await writePackage(FILES, target, { force: true });
		expect(await contents()).toEqual(WRITTEN);
	});

	it("refuses under force a directory that is not a converted package", async () => {
		const refusal = async () =>
			(await errorOf(writePackage(FILES, target, { force: true }))).code;

		await put({ "notes.txt": "my notes" });
		expect(await refusal()).toBe("not-a-converted-package");
		expect(await contents()).toEqual({
			package: "<directory>",
			"package/notes.txt": "my notes",
		});

		for (const report of ["{}", "not JSON"]) {
			await put({ "report.json": report });
			expect(await refusal()).toBe("not-a-converted-package");
			expect(await contents()).toEqual({
				package: "<directory>",
				"package/notes.txt": "my notes",
				"package/report.json": report,
			});
		}
	});

	it("refuses under force a file, and a link to a converted package", async () => {
		await put({ "report.json": REPORT });
		const file = path.join(parent, "file");
		const link = path.join(parent, "link");
		await fs.writeFile(file, "mine");
		await fs.symlink(target, link);
		const before = await contents();
		for (const each of [file, link])
			expect(
				(await errorOf(writePackage(FILES, each, { force: true }))).code,
			).toBe("not-a-converted-package");
		expect(await contents()).toEqual(before);
		expect(await fs.readlink(link)).toBe(target);
	});

	describe("leaves the target as it was when a write fails", () => {
		const OLD = {
			package: "<directory>",
			"package/report.json": REPORT,
			"package/index.js": "old",
		};
		beforeEach(() => put({ "report.json": REPORT, "index.js": "old" }));

		it.each([
			["a path that leaves the package", "../escape.txt"],
			["a path that leaves it further on", "art/../../escape.txt"],
			["a path that leaves it with backslashes", "..\\escape.txt"],
			["an absolute path", path.join(tmpdir(), "write-package-escape.txt")],
			["a Windows path", "C:\\escape.txt"],
			["a file under another file", "index.js/a.txt"],
		])("%s", async (_, key) => {
			const files = new Map([...FILES, [key, "escaped"] as const]);
			const { code } = await errorOf(
				writePackage(files, target, { force: true }),
			);
			expect(code).toBe("failed");
			expect(await contents()).toEqual(OLD);
			await expect(
				fs.stat(path.join(tmpdir(), "write-package-escape.txt")),
			).rejects.toThrow("ENOENT");
		});

		it("the new package cannot be renamed into place", async () => {
			const { rename: real } =
				await vi.importActual<typeof import("node:fs/promises")>(
					"node:fs/promises",
				);
			vi.mocked(fs.rename)
				.mockImplementationOnce(real)
				.mockRejectedValueOnce(new Error("EPERM"));
			const { code } = await errorOf(
				writePackage(FILES, target, { force: true }),
			);
			expect(code).toBe("failed");
			expect(fs.rename).toHaveBeenCalledTimes(3);
			expect(await contents()).toEqual(OLD);
		});
	});

	it("keeps the new package, and says where the old one is, when that cannot be removed", async () => {
		await put({ "report.json": REPORT, "index.js": "old" });
		vi.mocked(fs.rm).mockRejectedValueOnce(new Error("EBUSY"));
		const { code, message } = await errorOf(
			writePackage(FILES, target, { force: true }),
		);
		expect(code).toBe("failed");
		const found = await contents();
		const old = Object.keys(found).find((each) =>
			/^\.package-[^/]+$/.test(each),
		);
		expect(old).toBeDefined();
		expect(message).toContain(path.join(parent, old as string));
		expect(found).toMatchObject({
			"package/index.js": "new",
			[`${old}/index.js`]: "old",
		});
	});
});
