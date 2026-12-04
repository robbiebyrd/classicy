import { afterEach, describe, expect, it } from "vitest";
import "@classicy/appearance-platinum";
import "@classicy/appearance-system7";
import "@classicy/appearance-windows98";
import { ClassicyPathDisplaySchema } from "@/Appearance/ClassicyAppearancePackageSchema";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { createClassicyFindFilesRows } from "@/SystemFolder/FindFile/FindFilesRows.internal";
import {
	formatClassicyDisplayPath,
	parseClassicyDisplayPath,
} from "@/SystemFolder/SystemResources/File/ClassicyDisplayPath";
import {
	classicyDriveForLetter,
	classicyDriveLetter,
} from "@/SystemFolder/SystemResources/File/ClassicyDriveLetters.internal";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import {
	classicyDriveDisplayName,
	setClassicyStartupDiskName,
} from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import { CLASSICY_TRASH_PATH } from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import { classicyResolveRunCommand } from "@/SystemFolder/SystemResources/Taskbar/ClassicyRunCommand.internal";

let counter = 0;
const makeFs = () =>
	new ClassicyFileSystem(`test-display-path-${++counter}`, {
		_type: "directory",
		"Macintosh HD": {
			_type: ClassicyFileSystemEntryFileType.Drive,
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"Report.txt": { _type: ClassicyFileSystemEntryFileType.TextFile },
			},
		},
		"Zip 100": {
			_type: ClassicyFileSystemEntryFileType.Drive,
			Backups: { _type: ClassicyFileSystemEntryFileType.Directory },
		},
		"Photo CD": { _type: ClassicyFileSystemEntryFileType.Drive },
	});

const REPORT = "Macintosh HD:Documents:Report.txt";

afterEach(() => {
	useAppManager.setState(DefaultAppManagerState, true);
});

describe("formatClassicyDisplayPath", () => {
	it("writes Mac paths with colons and the drive's shown name", () => {
		const fs = makeFs();
		for (const pkg of ["platinum", "system7"]) {
			expect(formatClassicyDisplayPath(fs, REPORT, pkg)).toBe(REPORT);
			expect(formatClassicyDisplayPath(fs, "Macintosh HD", pkg)).toBe(
				"Macintosh HD",
			);
			expect(formatClassicyDisplayPath(fs, "Zip 100:Backups", pkg)).toBe(
				"Zip 100:Backups",
			);
		}
	});

	it("writes Windows 98 paths from C: with backslashes", () => {
		const fs = makeFs();
		expect(formatClassicyDisplayPath(fs, REPORT, "windows98")).toBe(
			"C:\\Documents\\Report.txt",
		);
		expect(
			formatClassicyDisplayPath(fs, "Macintosh HD:Documents", "windows98"),
		).toBe("C:\\Documents");
		expect(formatClassicyDisplayPath(fs, "Macintosh HD", "windows98")).toBe(
			"C:\\",
		);
	});

	it("gives a host's other drives the next letters, in tree order", () => {
		const fs = makeFs();
		expect(classicyDriveLetter(fs, "Macintosh HD")).toBe("C:");
		expect(classicyDriveLetter(fs, "Zip 100")).toBe("D:");
		expect(classicyDriveLetter(fs, "Photo CD")).toBe("E:");
		expect(classicyDriveLetter(fs, "Nowhere")).toBeUndefined();
		expect(classicyDriveForLetter(fs, "e:")).toBe("Photo CD");
		expect(formatClassicyDisplayPath(fs, "Zip 100:Backups", "windows98")).toBe(
			"D:\\Backups",
		);
		expect(classicyDriveDisplayName(fs, "Photo CD", "windows98")).toBe(
			"Photo CD (E:)",
		);
	});

	it("shows a renamed startup disk by name in My Computer and by C: in paths", () => {
		const fs = makeFs();
		setClassicyStartupDiskName(fs, "Work", "windows98");
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "windows98")).toBe(
			"Work (C:)",
		);
		expect(formatClassicyDisplayPath(fs, REPORT, "windows98")).toBe(
			"C:\\Documents\\Report.txt",
		);
		expect(formatClassicyDisplayPath(fs, REPORT, "platinum")).toBe(
			"Work:Documents:Report.txt",
		);
	});

	it("names the Trash's root as the package does", () => {
		const fs = makeFs();
		fs.mkDir(CLASSICY_TRASH_PATH);
		expect(
			formatClassicyDisplayPath(fs, `${CLASSICY_TRASH_PATH}:Old`, "windows98"),
		).toBe("Recycle Bin\\Old");
		expect(
			formatClassicyDisplayPath(fs, `${CLASSICY_TRASH_PATH}:Old`, "platinum"),
		).toBe("Trash:Old");
	});

	it("follows the active package when none is given", () => {
		const fs = makeFs();
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "windows98",
		});
		expect(formatClassicyDisplayPath(fs, REPORT)).toBe(
			"C:\\Documents\\Report.txt",
		);
	});
});

describe("parseClassicyDisplayPath", () => {
	it("reads a typed Windows path back to the stored path", () => {
		const fs = makeFs();
		expect(
			parseClassicyDisplayPath(fs, "C:\\Documents\\Report.txt", "windows98"),
		).toBe(REPORT);
		expect(parseClassicyDisplayPath(fs, "c:\\documents\\", "windows98")).toBe(
			"Macintosh HD:documents",
		);
		expect(parseClassicyDisplayPath(fs, "C:/Documents", "windows98")).toBe(
			"Macintosh HD:Documents",
		);
		expect(parseClassicyDisplayPath(fs, "C:", "windows98")).toBe(
			"Macintosh HD",
		);
		expect(parseClassicyDisplayPath(fs, "C:\\", "windows98")).toBe(
			"Macintosh HD",
		);
		expect(parseClassicyDisplayPath(fs, ' "D:\\Backups" ', "windows98")).toBe(
			"Zip 100:Backups",
		);
		expect(parseClassicyDisplayPath(fs, "Q:\\x", "windows98")).toBeUndefined();
	});

	it("round-trips every shown path", () => {
		const fs = makeFs();
		setClassicyStartupDiskName(fs, "Work", "platinum");
		for (const pkg of ["platinum", "system7", "windows98"])
			for (const path of [REPORT, "Macintosh HD", "Zip 100:Backups"])
				expect(
					parseClassicyDisplayPath(
						fs,
						formatClassicyDisplayPath(fs, path, pkg),
						pkg,
					),
				).toBe(path);
	});

	it("reads a Mac path by the disk's shown name or its key", () => {
		const fs = makeFs();
		setClassicyStartupDiskName(fs, "Work", "platinum");
		expect(parseClassicyDisplayPath(fs, "Work:Documents", "platinum")).toBe(
			"Macintosh HD:Documents",
		);
		expect(
			parseClassicyDisplayPath(fs, "macintosh hd:Documents", "platinum"),
		).toBe("Macintosh HD:Documents");
		expect(
			parseClassicyDisplayPath(fs, "Elsewhere:x", "platinum"),
		).toBeUndefined();
	});
});

describe("what stays stored", () => {
	it("leaves the tree, its keys and the journal's paths as they were", () => {
		const fs = makeFs();
		const before = JSON.stringify(fs.fs);
		formatClassicyDisplayPath(fs, REPORT, "windows98");
		parseClassicyDisplayPath(fs, "C:\\Documents\\Report.txt", "windows98");
		expect(JSON.stringify(fs.fs)).toBe(before);
		expect(fs.resolve(REPORT)).toBeDefined();
	});

	it("runs a typed Windows path to the stored path", () => {
		const fs = makeFs();
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "windows98",
		});
		const context = {
			apps: {},
			isMounted: () => false,
			overrides: {},
			fs,
		};
		expect(
			classicyResolveRunCommand("C:\\Documents\\Report.txt", context),
		).toEqual({
			kind: "file",
			path: REPORT,
		});
		expect(classicyResolveRunCommand("c:\\documents", context)).toEqual({
			kind: "folder",
			path: "Macintosh HD:Documents",
		});
		expect(classicyResolveRunCommand("D:\\", context)).toEqual({
			kind: "folder",
			path: "Zip 100",
		});
		expect(
			classicyResolveRunCommand("Macintosh HD:Documents", context),
		).toEqual({
			kind: "folder",
			path: "Macintosh HD:Documents",
		});
		expect(classicyResolveRunCommand("C:\\Nothing", context)).toEqual({
			kind: "missing",
			name: "C:\\Nothing",
		});
	});

	it("shows Find's In Folder in the package's form, keeping each row's path", () => {
		const fs = makeFs();
		const rows = createClassicyFindFilesRows()(
			[{ path: REPORT, name: "Report.txt" } as never],
			{
				fs,
				sizes: {},
				packageId: "windows98",
				offsetHours: 0,
				folderIcon: "",
				fileIcon: "",
				displayPath: (path) => formatClassicyDisplayPath(fs, path, "windows98"),
			},
		);
		expect(rows[0]?.folder).toBe("C:\\Documents");
		expect(rows[0]?.path).toBe(REPORT);
	});
});

describe("the package field", () => {
	it("takes punctuation and the two roots, and refuses the rest", () => {
		expect(
			ClassicyPathDisplaySchema.safeParse({
				separator: "\\",
				root: "driveLetter",
			}).success,
		).toBe(true);
		expect(ClassicyPathDisplaySchema.safeParse({}).success).toBe(true);
		expect(ClassicyPathDisplaySchema.safeParse({ separator: "" }).success).toBe(
			false,
		);
		expect(
			ClassicyPathDisplaySchema.safeParse({ separator: "a" }).success,
		).toBe(false);
		expect(
			ClassicyPathDisplaySchema.safeParse({ separator: " / " }).success,
		).toBe(false);
		expect(
			ClassicyPathDisplaySchema.safeParse({ root: "letter" }).success,
		).toBe(false);
		expect(
			ClassicyPathDisplaySchema.safeParse({ separator: "/", extra: 1 }).success,
		).toBe(false);
	});
});
