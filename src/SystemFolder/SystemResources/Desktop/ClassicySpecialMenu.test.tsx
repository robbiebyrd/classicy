import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import {
	ClassicyEmptyTrashAlert,
	classicyEmptyTrashAlertText,
	classicySpecialMenuItems,
} from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { classicyFinderDiskSpace } from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";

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

	it("draws nothing for an empty Trash", () => {
		const { container } = render(
			<ClassicyEmptyTrashAlert
				itemCount={0}
				size={0}
				onEmpty={vi.fn()}
				onClose={vi.fn()}
			/>,
		);
		expect(container.querySelector('[data-testid="alert"]')).toBeNull();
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
