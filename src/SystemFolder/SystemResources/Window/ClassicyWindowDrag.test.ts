// How far a window may be dragged, against what Mac OS 8.1 does (measured on
// Infinite Mac: Note Pad's window on the 640 x 480 screen, its menu bar 20
// high; System 7.5.3 gave the same numbers). The pointer's position decides,
// never the window's.
import { describe, expect, it } from "vitest";
import {
	CLASSICY_WINDOW_DRAG_INSET,
	classicyDraggedWindowPosition,
	classicyWindowDragBounds,
	isClassicyPointInWindowDragBounds,
	isClassicyPressReleaseMissed,
	isClassicyWindowWithinDragReach,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowDrag.internal";

const SCREEN = { left: 0, top: 0, width: 640, height: 480 };
const MENU_BAR = 20;
const bounds = classicyWindowDragBounds(SCREEN, MENU_BAR);

describe("the bounds a window drag keeps the pointer's say in", () => {
	it("lie four pixels in from the screen's edges and the menu bar's underside", () => {
		expect(CLASSICY_WINDOW_DRAG_INSET).toBe(4);
		expect(bounds).toEqual({ left: 4, top: 24, right: 636, bottom: 476 });
	});

	it.each([
		// [x, y, moved in 8.1]
		[4, 203, true],
		[3, 203, false],
		[0, 203, false],
		[635, 203, true],
		[636, 203, false],
		[300, 24, true],
		[300, 23, false],
		[300, 10, false],
		[200, 475, true],
		[200, 476, false],
		[200, 479, false],
	])("a release at (%i, %i) moves the window: %s", (x, y, moved) => {
		expect(isClassicyPointInWindowDragBounds([x, y], bounds)).toBe(moved);
	});

	it("start at the desktop's corner, not the viewport's, for an embedded desktop", () => {
		expect(
			classicyWindowDragBounds(
				{ left: 120, top: 90, width: 800, height: 500 },
				30,
			),
		).toEqual({ left: 124, top: 124, right: 916, bottom: 586 });
	});

	it("leave only the four pixels at the top when the menu bar is in the windows", () => {
		expect(classicyWindowDragBounds(SCREEN, 0).top).toBe(4);
	});
});

describe("where a dragged window is", () => {
	// Note Pad's window at (29, 29), pressed at (70, 39): 41 across its
	// frame and 10 down.
	const origin = [29, 29] as const;
	const grab = [41, 10] as const;

	it("goes with the pointer inside the bounds, past the screen's bottom", () => {
		// 8.1: released at (70, 470), the window's top was at 460, its title
		// bar the only part still on the screen.
		expect(
			classicyDraggedWindowPosition([70, 470], grab, origin, bounds),
		).toEqual([29, 460]);
	});

	it("goes past the left and right edges and under the menu bar", () => {
		expect(
			classicyDraggedWindowPosition([4, 203], grab, origin, bounds),
		).toEqual([-37, 193]);
		expect(
			classicyDraggedWindowPosition([635, 203], grab, origin, bounds),
		).toEqual([594, 193]);
		// 8.1: released at y 24 by a point 10 down the title bar, the
		// window's top was at 14, six rows of it under the menu bar.
		expect(
			classicyDraggedWindowPosition([300, 24], grab, origin, bounds),
		).toEqual([259, 14]);
	});

	it("is back where the drag found it while the pointer is outside the bounds", () => {
		for (const pointer of [
			[70, 476],
			[70, 9000],
			[3, 203],
			[-500, 203],
			[636, 203],
			[300, 23],
			[0, -86],
		] as const) {
			expect(
				classicyDraggedWindowPosition(pointer, grab, origin, bounds),
			).toEqual([29, 29]);
		}
	});

	it("counts its position from its containing block's corner (an embedded desktop)", () => {
		// The desktop at (120, 90) of the page: the grab carries that corner.
		const embedded = classicyWindowDragBounds(
			{ left: 120, top: 90, width: 800, height: 500 },
			30,
		);
		expect(
			classicyDraggedWindowPosition(
				[500, 300],
				[41 + 120, 10 + 90],
				[320, 80],
				embedded,
			),
		).toEqual([339, 200]);
	});
});

describe("whether a drag could have left a window where it is", () => {
	const size = [232, 298] as const;

	it("is so for every position a release inside the bounds makes", () => {
		for (const position of [
			[29, 460],
			[-37, 193],
			[594, 193],
			[259, 14],
			// Dragged up by its bottom frame edge: all of it above the screen
			// but that edge (8.1: only rows 20 to 26 of it showed).
			[248, -271],
		] as const) {
			expect(isClassicyWindowWithinDragReach(position, size, bounds)).toBe(
				true,
			);
		}
	});

	it("is not so for a window no point of which lies in the bounds", () => {
		for (const position of [
			[29, 476],
			[636, 100],
			[-232, 100],
			[100, -298 + 24],
			[700, 700],
		] as const) {
			expect(isClassicyWindowWithinDragReach(position, size, bounds)).toBe(
				false,
			);
		}
	});

	it("counts a window with no size yet by its corner", () => {
		expect(isClassicyWindowWithinDragReach([100, 100], [0, 0], bounds)).toBe(
			true,
		);
		expect(isClassicyWindowWithinDragReach([100, 760], [0, 0], bounds)).toBe(
			false,
		);
	});
});

describe("a move that says the press is over", () => {
	it("is a real move with no button down", () => {
		expect(isClassicyPressReleaseMissed({ isTrusted: true, buttons: 0 })).toBe(
			true,
		);
		expect(isClassicyPressReleaseMissed({ isTrusted: true, buttons: 1 })).toBe(
			false,
		);
	});

	it("is never a scripted move, whose buttons say nothing", () => {
		expect(isClassicyPressReleaseMissed({ isTrusted: false, buttons: 0 })).toBe(
			false,
		);
	});
});
