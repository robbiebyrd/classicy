import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import { activateTestWindowsKeysPackage } from "@/__tests__/testWindowsKeysPackage";
import {
	ClassicyEmptyTrashAlert,
	classicyEmptyTrashAlertText,
	classicyEmptyTrashConfirmation,
	classicySpecialMenuItems,
} from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import {
	ensureClassicyTrash,
	trashClassicyFileSystemItems,
} from "@/SystemFolder/SystemResources/File/ClassicyTrash";
import {
	classicyFinderDiskSpace,
	classicyTrashItemCount,
	classicyTrashSize,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";

// The file system the alert reads a lone item's name from.
const trashFs = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock(
	"@/SystemFolder/SystemResources/File/ClassicyFileSystemContext",
	async (importOriginal) => ({
		...(await importOriginal<Record<string, unknown>>()),
		useClassicyFileSystemAccessor: () => () => trashFs.current,
	}),
);

let fsCounter = 0;
/** A tree whose Trash holds `names` (files, or folders where marked). */
const fsWithTrash = (names: { name: string; folder?: boolean }[]) => {
	const documents: Record<string, unknown> = {
		_type: ClassicyFileSystemEntryFileType.Directory,
	};
	for (const { name, folder } of names)
		documents[name] = {
			_type: folder
				? ClassicyFileSystemEntryFileType.Directory
				: ClassicyFileSystemEntryFileType.TextFile,
		};
	const fs = new ClassicyFileSystem(`test-empty-trash-${++fsCounter}`, {
		_type: "directory",
		"Macintosh HD": {
			_type: ClassicyFileSystemEntryFileType.Drive,
			Documents: documents,
		},
	} as never);
	ensureClassicyTrash(fs);
	trashClassicyFileSystemItems(
		fs,
		names.map(({ name }) => `Macintosh HD:Documents:${name}`),
	);
	trashFs.current = fs;
	return fs;
};

/** The Windows 98 package's names and commands, as far as the alert reads them. */
const RECYCLE_BIN = {
	desktopIcons: { trash: { name: "Recycle Bin" } },
} as const;

vi.mock("@/SystemFolder/SystemResources/Alert/ClassicyAlert", () => ({
	ClassicyAlert: ({
		title,
		label,
		message,
		buttons,
		position,
		onClose,
	}: {
		title?: string;
		label: string;
		message?: string;
		buttons: { id: string; label: string; onClick?: () => void }[];
		position?: string;
		onClose: () => void;
	}) => (
		<div data-testid="alert" data-position={position}>
			{title ? <h1>{title}</h1> : null}
			<p>{label}</p>
			{message ? <p>{message}</p> : null}
			{buttons.map((b) => (
				<button
					key={b.id}
					type="button"
					onClick={() => {
						b.onClick?.();
						onClose();
					}}
				>
					{b.label}
				</button>
			))}
		</div>
	),
}));

describe("classicySpecialMenuItems", () => {
	// Each only asks first (`confirms`): the menu writes "Empty Trash…" and
	// "Reset PRAM…" under Mac OS, and no ellipsis under Windows 98
	// (`layout.menu.confirmEllipsis`; ClassicyMenu.test.tsx).
	it("offers Empty Trash then Reset PRAM, each confirming, each opening its alert", () => {
		const dispatch = vi.fn();
		const items = classicySpecialMenuItems(dispatch, "x");
		expect(items.map((i) => [i.title, i.confirms])).toEqual([
			["Empty Trash", true],
			[undefined, undefined],
			["Reset PRAM", true],
		]);
		expect(items[0].disabled).toBe(false);
		items[0].onClickFunc?.();
		items[2].onClickFunc?.();
		expect(dispatch.mock.calls.map(([a]) => a)).toEqual([
			{ type: "ClassicyDesktopShowSystemDialog", dialog: "emptyTrash" },
			{ type: "ClassicyDesktopShowSystemDialog", dialog: "resetPram" },
		]);
	});

	// #373: under the Mac packages the Special menu ends with Restart then
	// Shut Down, after a divider, neither with an ellipsis or a shortcut.
	// Windows 98 leaves them out (its Start menu's Shut Down… does this), so
	// they appear only when the caller passes `shutdown`.
	it("omits Restart and Shut Down unless asked", () => {
		const titles = classicySpecialMenuItems(vi.fn(), "x").map((i) => i.title);
		expect(titles).not.toContain("Restart");
		expect(titles).not.toContain("Shut Down");
	});

	it("adds Restart then Shut Down after a divider when shutdown is set", () => {
		const dispatch = vi.fn();
		const items = classicySpecialMenuItems(dispatch, "x", { shutdown: true });
		expect(items.map((i) => i.title ?? "divider")).toEqual([
			"Empty Trash",
			"divider",
			"Reset PRAM",
			"divider",
			"Restart",
			"Shut Down",
		]);
		const restart = items.find((i) => i.title === "Restart");
		const shutDown = items.find((i) => i.title === "Shut Down");
		// No ellipsis (no confirm alert) and no keyboard shortcut, as Mac OS drew
		// them.
		expect(restart?.confirms).toBeUndefined();
		expect(restart?.keyboardShortcut).toBeUndefined();
		expect(shutDown?.confirms).toBeUndefined();
		expect(shutDown?.keyboardShortcut).toBeUndefined();
		restart?.onClickFunc?.();
		shutDown?.onClickFunc?.();
		expect(dispatch.mock.calls.map(([a]) => a)).toEqual([
			{ type: "ClassicyDesktopEndSession", end: "restart" },
			{ type: "ClassicyDesktopEndSession", end: "shutDown" },
		]);
	});

	// Review of round 3, findings 10 and 17: Mac OS 8.1 dims Special ▸ Empty
	// Trash… while the Trash is empty (Infinite Mac, before anything was
	// trashed and again after it was emptied); Classicy kept it live and
	// answered with a note 8.1 never shows.
	it("dims Empty Trash… while the Trash holds nothing", () => {
		const items = classicySpecialMenuItems(vi.fn(), "x", { trashEmpty: true });
		expect(items[0].disabled).toBe(true);
		expect(items[2].disabled).toBeUndefined();
	});

	// Fix round 5, finding 2: 3.7 and earlier exported it as
	// `(dispatch, idPrefix)`. A host calling it so must still type-check (this
	// file is under the root tsconfig) and get the live menu it got then.
	it("takes its released two arguments, Empty Trash… then live", () => {
		const dispatch = vi.fn();
		const items = classicySpecialMenuItems(dispatch, "myBar");
		expect(items.map((i) => i.id)).toEqual([
			"myBar_special_empty_trash",
			"spacer",
			"myBar_special_reset_pram",
		]);
		expect(items[0].disabled).toBe(false);
		expect(classicySpecialMenuItems(dispatch, "myBar", {})[0].disabled).toBe(
			false,
		);
	});
});

describe("the Finder's disk space", () => {
	it("is zero K for none, whole K to a megabyte, then megabytes and gigabytes", () => {
		expect(classicyFinderDiskSpace(0)).toBe("zero K");
		expect(classicyFinderDiskSpace(-1)).toBe("zero K");
		expect(classicyFinderDiskSpace(1)).toBe("1K");
		expect(classicyFinderDiskSpace(1024)).toBe("1K");
		expect(classicyFinderDiskSpace(1025)).toBe("2K");
		expect(classicyFinderDiskSpace(1024 * 1024 - 1)).toBe("1024K");
		expect(classicyFinderDiskSpace(1.5 * 1024 * 1024)).toBe("1.5 MB");
		expect(classicyFinderDiskSpace(2.25 * 1024 ** 3)).toBe("2.3 GB");
	});
});

describe("ClassicyEmptyTrashAlert", () => {
	// Mac OS 8.1 (Infinite Mac): "The Trash contains 1 item. It uses zero K
	// of disk space. Are you sure you want to remove it permanently?" and
	// "The Trash contains 3 items, which use zero K of disk space. Are you
	// sure you want to remove these items permanently?", with Cancel and OK
	// and no second line.
	it("asks as Mac OS 8.1 does, with the disk space, and empties on OK", () => {
		const onEmpty = vi.fn();
		const onClose = vi.fn();
		render(
			<ClassicyEmptyTrashAlert
				itemCount={3}
				size={0}
				onEmpty={onEmpty}
				onClose={onClose}
			/>,
		);
		expect(
			screen.getByText(
				"The Trash contains 3 items, which use zero K of disk space. Are you sure you want to remove these items permanently?",
			),
		).toBeInTheDocument();
		expect(screen.queryByText("You can’t undo this action.")).toBeNull();
		expect(screen.getByTestId("alert").querySelectorAll("p")).toHaveLength(1);
		fireEvent.click(screen.getByText("Cancel"));
		expect(onEmpty).not.toHaveBeenCalled();
		fireEvent.click(screen.getByText("OK"));
		expect(onEmpty).toHaveBeenCalledOnce();
		expect(onClose).toHaveBeenCalledTimes(2);
	});

	it("speaks of one item in the singular", () => {
		render(
			<ClassicyEmptyTrashAlert
				itemCount={1}
				size={5000}
				onEmpty={vi.fn()}
				onClose={vi.fn()}
			/>,
		);
		expect(
			screen.getByText(
				"The Trash contains 1 item. It uses 5K of disk space. Are you sure you want to remove it permanently?",
			),
		).toBeInTheDocument();
		expect(classicyEmptyTrashAlertText(1, 0)).toBe(
			"The Trash contains 1 item. It uses zero K of disk space. Are you sure you want to remove it permanently?",
		);
	});

	it("draws nothing for an empty Trash, and closes at once", () => {
		const onClose = vi.fn();
		const { container } = render(
			<ClassicyEmptyTrashAlert
				itemCount={0}
				size={0}
				onEmpty={vi.fn()}
				onClose={onClose}
			/>,
		);
		expect(container.querySelector('[data-testid="alert"]')).toBeNull();
		// A caller showing the alert for an empty Trash is not left waiting
		// for an OK that is never drawn.
		expect(onClose).toHaveBeenCalledOnce();
	});

	// Fix round 5, finding 2: 3.7 and earlier had no `size` prop. A host
	// passing the released props must type-check (this file is under the
	// root tsconfig) and get a true sentence: the disk space it did not give
	// is left out, never drawn as "zero K".
	it("takes its released props, naming no disk space without a size", () => {
		const onEmpty = vi.fn();
		const onClose = vi.fn();
		render(
			<ClassicyEmptyTrashAlert
				itemCount={2}
				onEmpty={onEmpty}
				onClose={onClose}
			/>,
		);
		expect(
			screen.getByText(
				"The Trash contains 2 items. Are you sure you want to remove these items permanently?",
			),
		).toBeInTheDocument();
		expect(onClose).not.toHaveBeenCalled();
		fireEvent.click(screen.getByText("OK"));
		expect(onEmpty).toHaveBeenCalledOnce();
		expect(classicyEmptyTrashAlertText(1)).toBe(
			"The Trash contains 1 item. Are you sure you want to remove it permanently?",
		);
	});

	// The Mac OS 8.1 Finder opens its alerts at its own place (87, 123 and
	// 159 for its 104 px box on 640×480, 832×624 and 1024×768), not at the
	// alert position.
	it("opens at the Finder's alert place", () => {
		render(
			<ClassicyEmptyTrashAlert
				itemCount={2}
				size={0}
				onEmpty={vi.fn()}
				onClose={vi.fn()}
			/>,
		);
		expect(screen.getByTestId("alert")).toHaveAttribute(
			"data-position",
			"finderAlert",
		);
	});
});

// Mac OS 8.1 counts every item in the Trash, those in its folders too: a
// trashed folder of 723 items is "The Trash contains 724 items, which use
// 60.1 MB of disk space"; an empty folder is "1 item" (Infinite Mac).
describe("what the Empty Trash alert counts", () => {
	it("counts each file and folder in the Trash, inside its folders too, and adds up their bytes", async () => {
		const fs = new ClassicyFileSystem();
		fs.writeFile("Trash:Plan.txt", "12345");
		fs.mkDir("Trash:Old");
		fs.writeFile("Trash:Old:Notes.txt", "abc");
		fs.mkDir("Trash:Old:Empty");
		// Plan.txt, Old, Old:Notes.txt and Old:Empty.
		expect(classicyTrashItemCount(fs)).toBe(4);
		expect(await classicyTrashSize(fs)).toBe(8);
		expect(classicyFinderDiskSpace(504 * 1024)).toBe("504K");
		expect(classicyFinderDiskSpace(60.1 * 1024 * 1024)).toBe("60.1 MB");
	});
});

// The audit's 1.15: the Trash is named as the package shows it
// (`desktopIcons.trash.name`), and under Explorer's commands the Empty
// alert is Windows 98 SE's own confirmation (shell32.dll's strings).
describe("the Trash's name and Windows 98's Empty confirmation", () => {
	let restore: (() => void) | undefined;
	afterEach(() => {
		restore?.();
		restore = undefined;
		trashFs.current = undefined;
	});

	it("names Empty after the package's Trash", () => {
		restore = activateTestWindowsKeysPackage({}, RECYCLE_BIN);
		expect(classicySpecialMenuItems(vi.fn(), "x")[0].title).toBe(
			"Empty Recycle Bin",
		);
		expect(classicySpecialMenuItems(vi.fn(), "x", "Bin")[0].title).toBe(
			"Empty Bin",
		);
	});

	it("keeps Empty Trash without a name of the package's", () => {
		restore = activateTestWindowsKeysPackage();
		expect(classicySpecialMenuItems(vi.fn(), "x")[0].title).toBe("Empty Trash");
	});

	it("asks to delete the items, Yes and No, under Explorer's commands", () => {
		restore = activateTestWindowsKeysPackage({}, RECYCLE_BIN);
		fsWithTrash([{ name: "a.txt" }, { name: "b.txt" }, { name: "c.txt" }]);
		const onEmpty = vi.fn();
		render(
			<ClassicyEmptyTrashAlert
				itemCount={3}
				onEmpty={onEmpty}
				onClose={vi.fn()}
			/>,
		);
		expect(
			screen.getByText("Confirm Multiple File Delete"),
		).toBeInTheDocument();
		expect(
			screen.getByText("Are you sure you want to delete these 3 items?"),
		).toBeInTheDocument();
		fireEvent.click(screen.getByText("No"));
		expect(onEmpty).not.toHaveBeenCalled();
		fireEvent.click(screen.getByText("Yes"));
		expect(onEmpty).toHaveBeenCalledOnce();
	});

	it("names the one file it deletes, by its own name", () => {
		restore = activateTestWindowsKeysPackage({}, RECYCLE_BIN);
		fsWithTrash([{ name: "Plan.txt" }]);
		render(
			<ClassicyEmptyTrashAlert
				itemCount={1}
				onEmpty={vi.fn()}
				onClose={vi.fn()}
			/>,
		);
		expect(screen.getByText("Confirm File Delete")).toBeInTheDocument();
		expect(
			screen.getByText("Are you sure you want to delete 'Plan.txt'?"),
		).toBeInTheDocument();
	});

	it("words a lone folder as Confirm Folder Delete", () => {
		expect(
			classicyEmptyTrashConfirmation(1, { name: "Old", folder: true }),
		).toEqual({
			title: "Confirm Folder Delete",
			message:
				"Are you sure you want to remove the folder 'Old' and all its contents?",
		});
		expect(classicyEmptyTrashConfirmation(1)).toEqual({
			title: "Confirm Multiple File Delete",
			message: "Are you sure you want to delete these 1 items?",
		});
	});

	// The command is dimmed while the Recycle Bin is empty, as Mac OS 8.1
	// dims Empty Trash; a dialog dispatched anyway closes at once.
	it("draws nothing for an empty Recycle Bin, and closes", () => {
		restore = activateTestWindowsKeysPackage({}, RECYCLE_BIN);
		const onClose = vi.fn();
		const { container } = render(
			<ClassicyEmptyTrashAlert
				itemCount={0}
				onEmpty={vi.fn()}
				onClose={onClose}
			/>,
		);
		expect(container).toBeEmptyDOMElement();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("keeps Mac OS 8's wording, renamed, without Explorer's commands", () => {
		restore = activateTestWindowsKeysPackage(
			{ finder: undefined },
			RECYCLE_BIN,
		);
		render(
			<ClassicyEmptyTrashAlert
				itemCount={2}
				onEmpty={vi.fn()}
				onClose={vi.fn()}
			/>,
		);
		expect(
			screen.getByText(
				"The Recycle Bin contains 2 items. Are you sure you want to remove these items permanently?",
			),
		).toBeInTheDocument();
		expect(screen.queryByText("Yes")).not.toBeInTheDocument();
	});
});
