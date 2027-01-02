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
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// dump-85-resources.py, run against stand-ins for the two Python libraries it
// needs: they are installed on no machine but the one that reads the disk.

const SCRIPT = path.resolve(import.meta.dirname, "dump-85-resources.py");
const hasPython = spawnSync("python3", ["--version"]).status === 0;

/** A disk whose three files have no resources but the System's. */
const MACHFS = `
class File:
    def __init__(self, rsrc):
        self.rsrc = rsrc

class Volume:
    def read(self, image):
        self.image = image
    def __getitem__(self, path):
        return File(path[1])
`;

/** The System's resources, which macresources gives as bytes with a type. */
const MACRESOURCES = `
class Resource(bytes):
    def __new__(cls, kind, id, data, attribs=0):
        self = super().__new__(cls, data)
        self.type, self.id, self.attribs = kind, id, attribs
        return self

def parse_file(fork):
    if fork != "System":
        return []
    return [
        Resource(b"icl8", 1, b"plain"),
        Resource(b"icl8", 2, b"greggy", 1),
        Resource(b"icl8", 3, b"installer", 1),
        Resource(b"icl8", 4, b"no coding", 1),
        Resource(b"icl8", 5, b"cut short", 1),
        Resource(b"icl8", 6, b"neither", 1),
        Resource(b"icl8", 7, b"no table", 1),
        Resource(b"ICN#", 7, b"after them"),
    ]
`;

/** A decompressor: a wrong header has an error of its own, a ValueError. */
const decompressor = (cases: string) => `
class WrongFormatError(ValueError):
    pass

def unpack(data):
    ${cases}
    raise WrongFormatError
`;

describe.skipIf(!hasPython)("dump-85-resources.py", () => {
	let work = "";
	let run: ReturnType<typeof spawnSync>;
	beforeAll(() => {
		work = mkdtempSync(path.join(tmpdir(), "classicy-dump-85-"));
		const libraries = path.join(work, "libraries");
		mkdirSync(path.join(libraries, "macresources"), { recursive: true });
		for (const [file, text] of [
			["machfs.py", MACHFS],
			["macresources/__init__.py", MACRESOURCES],
			[
				"macresources/greggybits.py",
				decompressor(`if data == b"greggy": return b"expanded 2"`),
			],
			[
				"macresources/instacomp.py",
				decompressor(`if data == b"installer": return b"expanded 3"
    if data == b"no coding": raise ValueError("Anon9 unimplemented")
    if data == b"cut short": raise IndexError("index out of range")
    if data == b"no table": __import__("struct").unpack(">H", b"")`),
			],
		])
			writeFileSync(path.join(libraries, file), text);
		writeFileSync(path.join(work, "disk.img"), "");
		run = spawnSync(
			"python3",
			[
				"-I",
				"-B",
				"-c",
				"import runpy, sys; sys.path.insert(0, sys.argv[1]); del sys.argv[:2]; runpy.run_path(sys.argv[0], run_name='__main__')",
				libraries,
				SCRIPT,
				path.join(work, "disk.img"),
				path.join(work, "out"),
			],
			{ encoding: "utf8" },
		);
	});
	afterAll(() => rmSync(work, { recursive: true, force: true }));

	it("leaves out a resource it cannot expand, and goes on", () => {
		expect(run.stderr).toBe("");
		expect(run.status).toBe(0);
		expect(String(run.stdout).trimEnd().split("\n")).toEqual([
			"System: icl8 4 left out, its compression is unknown",
			"System: icl8 5 left out, its compression is unknown",
			"System: icl8 6 left out, its compression is unknown",
			"System: icl8 7 left out, its compression is unknown",
			"System: 0 icns, 1 ICN#, 3 icl8",
			"System Resources: 0 icns, 0 ICN#, 0 icl8",
			"Finder: 0 icns, 0 ICN#, 0 icl8",
		]);
	});

	it("writes a compressed resource expanded", () => {
		const folder = path.join(work, "out/System/icl8");
		expect(
			readdirSync(folder).map((name) => [
				name,
				readFileSync(path.join(folder, name), "utf8"),
			]),
		).toEqual([
			["1.bin", "plain"],
			["2.bin", "expanded 2"],
			["3.bin", "expanded 3"],
		]);
	});
});
