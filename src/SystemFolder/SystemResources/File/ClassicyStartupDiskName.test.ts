import { afterEach, describe, expect, it, vi } from "vitest";
import "@classicy/appearance-platinum";
import "@classicy/appearance-system7";
import "@classicy/appearance-windows98";
import { ClassicyStartupDiskNameSchema } from "@/Appearance/ClassicyAppearancePackageSchema";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { classicyMyComputerItems } from "@/SystemFolder/Finder/FinderShellFolders";
import { classicyFindFilesLocalDrives } from "@/SystemFolder/FindFile/ClassicyFindFilesOrFolders";
import { formatClassicyDisplayPath } from "@/SystemFolder/SystemResources/File/ClassicyDisplayPath";
import { renameClassicyFileSystemItem } from "@/SystemFolder/SystemResources/File/ClassicyFileMove";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	type ClassicyFileSystemJournalEntry,
	registerClassicyFileSystemAdapter,
	unregisterClassicyFileSystemAdapter,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import {
	CLASSICY_DEFAULT_STARTUP_DISK_NAME,
	classicyDriveDisplayName,
	classicyItemDisplayName,
	classicyStartupDiskEditName,
	classicyStartupDiskNameFrom,
	classicyStartupDiskOwnName,
	setClassicyStartupDiskName,
} from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";
import {
	desktopVolume,
	fileSystemVolume,
} from "@/SystemFolder/SystemResources/FileDialog/ClassicyFileDialogVolume";

let counter = 0;
const makeFs = (disk = "Macintosh HD") =>
	new ClassicyFileSystem(`test-startup-disk-name-${++counter}`, {
		_type: "directory",
		[disk]: {
			_type: ClassicyFileSystemEntryFileType.Drive,
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"Plan.txt": { _type: ClassicyFileSystemEntryFileType.TextFile },
			},
		},
		"Zip 100": { _type: ClassicyFileSystemEntryFileType.Drive },
	});

afterEach(() => {
	useAppManager.setState(DefaultAppManagerState, true);
});

describe("the startup disk's shown name", () => {
	it("is each package's default while the disk has no name", () => {
		const fs = makeFs();
		expect(classicyStartupDiskOwnName(fs)).toBeUndefined();
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "platinum")).toBe(
			"Macintosh HD",
		);
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "system7")).toBe(
			"Macintosh HD",
		);
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "windows98")).toBe(
			"(C:)",
		);
	});

	it("is the core's when a package declares none", () => {
		expect(
			classicyStartupDiskNameFrom(
				{ default: CLASSICY_DEFAULT_STARTUP_DISK_NAME },
				undefined,
			),
		).toBe("Macintosh HD");
		expect(
			classicyStartupDiskNameFrom(
				{ default: CLASSICY_DEFAULT_STARTUP_DISK_NAME },
				"Work",
			),
		).toBe("Work");
	});

	it("is the user's name, labeled under Windows 98", () => {
		const fs = makeFs();
		expect(setClassicyStartupDiskName(fs, "Work", "platinum")).toBe(true);
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "platinum")).toBe(
			"Work",
		);
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "system7")).toBe(
			"Work",
		);
		expect(classicyDriveDisplayName(fs, "Macintosh HD", "windows98")).toBe(
			"Work (C:)",
		);
		expect(classicyStartupDiskEditName(fs, "windows98")).toBe("Work");
	});

	it("leaves other drives their own names, with their letter under Windows 98", () => {
		const fs = makeFs();
		setClassicyStartupDiskName(fs, "Work", "platinum");
		expect(classicyDriveDisplayName(fs, "Zip 100", "platinum")).toBe("Zip 100");
		expect(classicyDriveDisplayName(fs, "Zip 100", "windows98")).toBe(
			"Zip 100 (D:)",
		);
	});

	it("shows paths and items by the shown name, keeping the key", () => {
		const fs = makeFs();
		expect(
			formatClassicyDisplayPath(
				fs,
				"Macintosh HD:Documents:Plan.txt",
				"windows98",
			),
		).toBe("C:\\Documents\\Plan.txt");
		expect(classicyItemDisplayName(fs, "Macintosh HD", "windows98")).toBe(
			"(C:)",
		);
		expect(
			classicyItemDisplayName(fs, "Macintosh HD:Documents", "windows98"),
		).toBe("Documents");
		expect(fs.resolve("Macintosh HD:Documents:Plan.txt")).toBeDefined();
	});

	it("starts a rename from nothing under Windows 98 while unnamed", () => {
		const fs = makeFs();
		expect(classicyStartupDiskEditName(fs, "windows98")).toBe("");
		expect(classicyStartupDiskEditName(fs, "platinum")).toBe("Macintosh HD");
	});
});

describe("renaming the startup disk", () => {
	it("stores the name as metadata, journaled, and moves nothing", () => {
		const fs = makeFs();
		const entries: ClassicyFileSystemJournalEntry[] = [];
		registerClassicyFileSystemAdapter({
			id: "startup-disk-name",
			onChange: (entry) => {
				entries.push(entry);
			},
		});
		try {
			const sent = vi.fn();
			expect(
				renameClassicyFileSystemItem(fs, "Macintosh HD", "Work", sent),
			).toBe("Macintosh HD");
			expect(sent).not.toHaveBeenCalled();
			expect(Object.keys(fs.fs)).toContain("Macintosh HD");
			expect(fs.resolve("Macintosh HD")?._volumeName).toBe("Work");
			expect(fs.resolve("Macintosh HD:Documents:Plan.txt")).toBeDefined();
			expect(entries.map((e) => e.op)).toEqual(["meta"]);
			expect(entries[0]?.metadata).toEqual({ _volumeName: "Work" });
		} finally {
			unregisterClassicyFileSystemAdapter("startup-disk-name");
		}
	});

	it("clears the name on empty or the package's default, journaling the removal", () => {
		const fs = makeFs();
		const entries: ClassicyFileSystemJournalEntry[] = [];
		registerClassicyFileSystemAdapter({
			id: "startup-disk-clear",
			onChange: (entry) => {
				entries.push(entry);
			},
		});
		try {
			renameClassicyFileSystemItem(fs, "Macintosh HD", "Work", vi.fn());
			renameClassicyFileSystemItem(fs, "Macintosh HD", "", vi.fn());
			expect("_volumeName" in fs.resolve("Macintosh HD")).toBe(false);
			expect(entries.at(-1)?.unsetMetadata).toEqual(["_volumeName"]);
			renameClassicyFileSystemItem(fs, "Macintosh HD", "Work", vi.fn());
			expect(setClassicyStartupDiskName(fs, "Macintosh HD", "platinum")).toBe(
				true,
			);
			expect(classicyStartupDiskOwnName(fs)).toBeUndefined();
			expect(
				JSON.stringify(fs.resolve("Macintosh HD")).includes("_volumeName"),
			).toBe(false);
		} finally {
			unregisterClassicyFileSystemAdapter("startup-disk-clear");
		}
	});

	it("refuses the separator and the metadata prefix", () => {
		const fs = makeFs();
		const sent = vi.fn();
		expect(
			renameClassicyFileSystemItem(fs, "Macintosh HD", "A:B", sent),
		).toBeUndefined();
		expect(
			renameClassicyFileSystemItem(fs, "Macintosh HD", "_x", sent),
		).toBeUndefined();
		expect(sent).toHaveBeenCalledTimes(2);
		expect(sent.mock.calls[0]?.[0].type).toBe("ClassicyDesktopShowErrorDialog");
		expect(classicyStartupDiskOwnName(fs)).toBeUndefined();
	});

	it("still moves any other drive's items by name", () => {
		const fs = makeFs();
		const renamed = renameClassicyFileSystemItem(
			fs,
			"Macintosh HD:Documents",
			"Papers",
			vi.fn(),
		);
		expect(renamed).toBe("Macintosh HD:Papers");
	});
});

describe("a disk named by its key (a host's seed, or an older build's rename)", () => {
	it("shows its key as its name, labeled under Windows 98", () => {
		const fs = makeFs("My Disk");
		expect(classicyStartupDiskOwnName(fs)).toBe("My Disk");
		expect(classicyDriveDisplayName(fs, "My Disk", "platinum")).toBe("My Disk");
		expect(classicyDriveDisplayName(fs, "My Disk", "windows98")).toBe(
			"My Disk (C:)",
		);
		expect(formatClassicyDisplayPath(fs, "My Disk:Documents", "platinum")).toBe(
			"My Disk:Documents",
		);
	});

	it("is renamed without moving, and cleared to the package's default", () => {
		const fs = makeFs("My Disk");
		renameClassicyFileSystemItem(fs, "My Disk", "Work", vi.fn());
		expect(Object.keys(fs.fs)).toContain("My Disk");
		expect(classicyDriveDisplayName(fs, "My Disk", "platinum")).toBe("Work");
		setClassicyStartupDiskName(fs, "", "platinum");
		expect(fs.resolve("My Disk")?._volumeName).toBe("");
		expect(classicyDriveDisplayName(fs, "My Disk", "platinum")).toBe(
			"Macintosh HD",
		);
		expect(classicyDriveDisplayName(fs, "My Disk", "windows98")).toBe("(C:)");
	});
});

describe("the name across package and theme switches", () => {
	it("follows the active package and keeps the user's name", () => {
		const fs = makeFs();
		setClassicyStartupDiskName(fs, "Work", "platinum");
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "windows98",
		});
		expect(classicyDriveDisplayName(fs, "Macintosh HD")).toBe("Work (C:)");
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "system7",
		});
		expect(classicyDriveDisplayName(fs, "Macintosh HD")).toBe("Work");
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "platinum",
		});
		dispatch({ type: "ClassicyDesktopChangeTheme", activeTheme: "azul" });
		expect(classicyDriveDisplayName(fs, "Macintosh HD")).toBe("Work");
		// A file system read again from storage keeps it.
		fs.flushNow();
		const again = new ClassicyFileSystem(fs.storageKey);
		expect(classicyStartupDiskOwnName(again)).toBe("Work");
	});
});

describe("the surfaces that list drives", () => {
	it("names the startup disk in My Computer and the file dialogs", () => {
		const fs = makeFs();
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: "windows98",
		});
		const names = classicyMyComputerItems(fs, "", () => "").map((i) => i.name);
		expect(names).toEqual(["(C:)", "Zip 100 (D:)", "Control Panel"]);
		return desktopVolume(fs)
			.list([])
			.then((entries) => {
				const disk = entries.find((e) => e.name === "Macintosh HD");
				expect(disk?.label).toBe("(C:)");
				expect(desktopVolume(fs).displayName?.(["Macintosh HD"])).toBe("(C:)");
				expect(fileSystemVolume(fs, "Macintosh HD").label).toBe("(C:)");
			});
	});

	it("gives Find's local drives by their letters", () => {
		expect(classicyFindFilesLocalDrives(["(C:)", "Work (D:)", "Zip"])).toBe(
			"Local hard drives (C:;D:;Zip)",
		);
	});
});

describe("the package field", () => {
	it("allows a colon and requires {name} once in labeled", () => {
		expect(
			ClassicyStartupDiskNameSchema.safeParse({
				default: "(C:)",
				labeled: "{name} (C:)",
			}).success,
		).toBe(true);
		expect(
			ClassicyStartupDiskNameSchema.safeParse({
				default: "(C:)",
				labeled: "(C:)",
			}).success,
		).toBe(false);
		expect(
			ClassicyStartupDiskNameSchema.safeParse({ default: "", labeled: "x" })
				.success,
		).toBe(false);
		expect(
			ClassicyStartupDiskNameSchema.safeParse({ default: "A", other: 1 })
				.success,
		).toBe(false);
	});
});
