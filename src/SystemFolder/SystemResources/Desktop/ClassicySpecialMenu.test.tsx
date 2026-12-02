import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import {
	ClassicyEmptyTrashAlert,
	classicyEmptyTrashAlertText,
	classicySpecialMenuItems,
} from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	classicyFinderDiskSpace,
	classicyTrashItemCount,
	classicyTrashSize,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";

vi.mock("@/SystemFolder/SystemResources/Alert/ClassicyAlert", () => ({
	ClassicyAlert: ({
		label,
		message,
		buttons,
		position,
		onClose,
	}: {
		label: string;
		message?: string;
		buttons: { id: string; label: string; onClick?: () => void }[];
		position?: string;
		onClose: () => void;
	}) => (
		<div data-testid="alert" data-position={position}>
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
	it("offers Empty Trash… then Reset PRAM…, each opening its alert", () => {
		const dispatch = vi.fn();
		const items = classicySpecialMenuItems(dispatch, "x", {
			trashEmpty: false,
		});
		expect(items.map((i) => i.title)).toEqual([
			"Empty Trash…",
			undefined,
			"Reset PRAM…",
		]);
		expect(items[0].disabled).toBe(false);
		items[0].onClickFunc?.();
		items[2].onClickFunc?.();
		expect(dispatch.mock.calls.map(([a]) => a)).toEqual([
			{ type: "ClassicyDesktopShowSystemDialog", dialog: "emptyTrash" },
			{ type: "ClassicyDesktopShowSystemDialog", dialog: "resetPram" },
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
