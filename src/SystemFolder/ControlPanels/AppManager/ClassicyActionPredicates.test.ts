import { describe, expect, it } from "vitest";
// Registers Platinum's sound pack, which the Platinum themes used here name
// (`sound.pack` must name a registered pack).
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
// Platinum's wallpapers: the schema accepts a filename once it is registered.
import "../../../../packages/appearance/platinum/src/assets/platinumAssets";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	hasActiveTheme,
	hasAlertVolume,
	hasApp,
	hasAppAndFileType,
	hasAppAndFileTypes,
	hasAppAndPath,
	hasAppAndWindow,
	hasAvailableThemes,
	hasBackgroundImage,
	hasBackgroundPosition,
	hasBackgroundRepeat,
	hasBackgroundSize,
	hasDateTime,
	hasDesktopAppRef,
	hasDisableBalloonHelp,
	hasDoubleClickTitleToCollapse,
	hasDrive,
	hasErrorDialogMessage,
	hasFinderFile,
	hasFont,
	hasFontSize,
	hasIconAddFields,
	hasIconId,
	hasIconIds,
	hasIconLocation,
	hasImportableTheme,
	hasMenuBar,
	hasMouseEvent,
	hasPath,
	hasPaths,
	hasScrollArrows,
	hasSmartScrolling,
	hasSortBy,
	hasThemeColorChange,
	hasTzOffset,
	hasUiScale,
	hasWindow,
	hasWindowDragging,
	hasWindowMove,
	hasWindowPosition,
	hasWindowResizing,
	hasWindowZoomed,
	isClassicyWindowRestoreRect,
} from "./ClassicyActionPredicates";

type Msg = Record<string, unknown> & { type: string };

// ─── hasApp ──────────────────────────────────────────────────────────────────

describe("hasApp", () => {
	it("returns true when action.app has a string id", () => {
		const m: Msg = { type: "X", app: { id: "Finder.app" } };
		expect(hasApp(m)).toBe(true);
	});

	it("returns false when action.app is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasApp(m)).toBe(false);
	});

	it("returns false when action.app.id is not a string", () => {
		const m: Msg = { type: "X", app: { id: 42 } };
		expect(hasApp(m)).toBe(false);
	});

	it("returns false when action.app is not an object", () => {
		const m: Msg = { type: "X", app: "Finder.app" };
		expect(hasApp(m)).toBe(false);
	});
});

// ─── hasAppAndFileTypes ───────────────────────────────────────────────────────

describe("hasAppAndFileTypes", () => {
	it("returns true when app.id is a string and fileTypes is an array", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			fileTypes: ["text_file"],
		};
		expect(hasAppAndFileTypes(m)).toBe(true);
	});

	it("returns false when fileTypes is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" } };
		expect(hasAppAndFileTypes(m)).toBe(false);
	});

	it("returns false when fileTypes is not an array", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, fileTypes: "text_file" };
		expect(hasAppAndFileTypes(m)).toBe(false);
	});

	it("returns false when app is missing", () => {
		const m: Msg = { type: "X", fileTypes: ["text_file"] };
		expect(hasAppAndFileTypes(m)).toBe(false);
	});
});

// ─── hasAppAndPath ────────────────────────────────────────────────────────────

describe("hasAppAndPath", () => {
	it("returns true when app.id and path are both strings", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, path: "Mac HD:file.txt" };
		expect(hasAppAndPath(m)).toBe(true);
	});

	it("returns false when path is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" } };
		expect(hasAppAndPath(m)).toBe(false);
	});

	it("returns false when path is not a string", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, path: 123 };
		expect(hasAppAndPath(m)).toBe(false);
	});

	it("returns false when app is missing", () => {
		const m: Msg = { type: "X", path: "Mac HD:file.txt" };
		expect(hasAppAndPath(m)).toBe(false);
	});
});

// ─── hasAppAndFileType ────────────────────────────────────────────────────────

describe("hasAppAndFileType", () => {
	it("returns true when app.id and fileType are both strings", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, fileType: "text_file" };
		expect(hasAppAndFileType(m)).toBe(true);
	});

	it("returns false when fileType is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" } };
		expect(hasAppAndFileType(m)).toBe(false);
	});

	it("returns false when fileType is not a string", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, fileType: 42 };
		expect(hasAppAndFileType(m)).toBe(false);
	});
});

// ─── hasWindow ────────────────────────────────────────────────────────────────

describe("hasWindow", () => {
	it("returns true when action.window has a string id", () => {
		const m: Msg = { type: "X", window: { id: "w1" } };
		expect(hasWindow(m)).toBe(true);
	});

	it("returns false when window is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasWindow(m)).toBe(false);
	});

	it("returns false when window.id is not a string", () => {
		const m: Msg = { type: "X", window: { id: 1 } };
		expect(hasWindow(m)).toBe(false);
	});
});

// ─── hasAppAndWindow ──────────────────────────────────────────────────────────

describe("hasAppAndWindow", () => {
	it("returns true when both app.id and window.id are strings", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, window: { id: "w1" } };
		expect(hasAppAndWindow(m)).toBe(true);
	});

	it("returns false when app is missing", () => {
		const m: Msg = { type: "X", window: { id: "w1" } };
		expect(hasAppAndWindow(m)).toBe(false);
	});

	it("returns false when window is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" } };
		expect(hasAppAndWindow(m)).toBe(false);
	});
});

// ─── hasWindowDragging ────────────────────────────────────────────────────────

describe("hasWindowDragging", () => {
	it("returns true when app, window, and boolean dragging are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			dragging: false,
		};
		expect(hasWindowDragging(m)).toBe(true);
	});

	it("returns false when dragging is not a boolean", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			dragging: 1,
		};
		expect(hasWindowDragging(m)).toBe(false);
	});

	it("returns false when dragging is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, window: { id: "w1" } };
		expect(hasWindowDragging(m)).toBe(false);
	});
});

// ─── hasWindowZoomed ─────────────────────────────────────────────────────────

describe("hasWindowZoomed", () => {
	it("returns true when app, window, and boolean zoomed are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			zoomed: true,
		};
		expect(hasWindowZoomed(m)).toBe(true);
	});

	it("returns false when zoomed is not a boolean", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			zoomed: "yes",
		};
		expect(hasWindowZoomed(m)).toBe(false);
	});

	// Plan 0020-w98 §5: a window maximized under `window.zoom: "maximize"`
	// sends the rect it returns to; every other zoom sends none.
	it("returns true with a valid restore rect", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			zoomed: true,
			restore: { position: [50, -4], size: [400, 0] },
		};
		expect(hasWindowZoomed(m)).toBe(true);
	});

	it.each([
		["a string", "rect"],
		["null", null],
		[
			"an array",
			[
				[1, 2],
				[3, 4],
			],
		],
		["no size", { position: [1, 2] }],
		["no position", { size: [1, 2] }],
		["a NaN", { position: [Number.NaN, 2], size: [1, 2] }],
		["an Infinity", { position: [1, 2], size: [Number.POSITIVE_INFINITY, 2] }],
		["a string pair member", { position: ["1", 2], size: [1, 2] }],
		["a three-member pair", { position: [1, 2, 3], size: [1, 2] }],
	])("returns false with a restore rect that is %s", (_, restore) => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			zoomed: true,
			restore,
		};
		expect(hasWindowZoomed(m)).toBe(false);
	});
});

describe("isClassicyWindowRestoreRect", () => {
	it("accepts two pairs of finite numbers", () => {
		expect(
			isClassicyWindowRestoreRect({ position: [0, 0], size: [0, 0] }),
		).toBe(true);
		expect(
			isClassicyWindowRestoreRect({ position: [-4.5, 26], size: [1024, 714] }),
		).toBe(true);
	});

	it("refuses anything else", () => {
		for (const v of [
			undefined,
			null,
			{},
			{ position: [1, 2] },
			{ position: [1, 2], size: [Number.NaN, 2] },
			{ position: [1], size: [1, 2] },
		])
			expect(isClassicyWindowRestoreRect(v)).toBe(false);
	});
});

// ─── hasWindowResizing ────────────────────────────────────────────────────────

describe("hasWindowResizing", () => {
	it("returns true when app, window, boolean resizing, and size tuple are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			resizing: false,
			size: [800, 600],
		};
		expect(hasWindowResizing(m)).toBe(true);
	});

	it("returns false when size is missing", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			resizing: false,
		};
		expect(hasWindowResizing(m)).toBe(false);
	});

	it("returns false when size is not a 2-element array", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			resizing: false,
			size: [800],
		};
		expect(hasWindowResizing(m)).toBe(false);
	});

	it("returns false when resizing is not a boolean", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			resizing: 1,
			size: [800, 600],
		};
		expect(hasWindowResizing(m)).toBe(false);
	});
});

// ─── hasWindowMove ────────────────────────────────────────────────────────────

describe("hasWindowMove", () => {
	it("returns true when app, window, position tuple, and boolean moving are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			position: [10, 20],
			moving: true,
		};
		expect(hasWindowMove(m)).toBe(true);
	});

	it("returns false when position is missing", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			moving: true,
		};
		expect(hasWindowMove(m)).toBe(false);
	});

	it("returns false when moving is not a boolean", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			position: [10, 20],
			moving: "yes",
		};
		expect(hasWindowMove(m)).toBe(false);
	});
});

// ─── hasWindowPosition ───────────────────────────────────────────────────────

describe("hasWindowPosition", () => {
	it("returns true when app, window, and position tuple are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			position: [10, 20],
		};
		expect(hasWindowPosition(m)).toBe(true);
	});

	it("returns false when position is not a 2-element array of numbers", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app" },
			window: { id: "w1" },
			position: ["a", "b"],
		};
		expect(hasWindowPosition(m)).toBe(false);
	});

	it("returns false when position is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, window: { id: "w1" } };
		expect(hasWindowPosition(m)).toBe(false);
	});
});

// ─── hasMenuBar ───────────────────────────────────────────────────────────────

describe("hasMenuBar", () => {
	it("returns true when action.menuBar is an array", () => {
		const m: Msg = { type: "X", menuBar: [{ id: "file", title: "File" }] };
		expect(hasMenuBar(m)).toBe(true);
	});

	it("returns true for an empty array", () => {
		const m: Msg = { type: "X", menuBar: [] };
		expect(hasMenuBar(m)).toBe(true);
	});

	it("returns false when menuBar is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasMenuBar(m)).toBe(false);
	});

	it("returns false when menuBar is not an array", () => {
		const m: Msg = { type: "X", menuBar: "menu" };
		expect(hasMenuBar(m)).toBe(false);
	});
});

// ─── hasDesktopAppRef ─────────────────────────────────────────────────────────

describe("hasDesktopAppRef", () => {
	it("returns true when app has id, name, and icon as strings", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app", name: "App", icon: "icon.png" },
		};
		expect(hasDesktopAppRef(m)).toBe(true);
	});

	it("returns false when app.name is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app", icon: "icon.png" } };
		expect(hasDesktopAppRef(m)).toBe(false);
	});

	it("returns false when app.icon is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app", name: "App" } };
		expect(hasDesktopAppRef(m)).toBe(false);
	});
});

// ─── hasMouseEvent ────────────────────────────────────────────────────────────

describe("hasMouseEvent", () => {
	it("returns true when action.e has clientX and clientY as numbers", () => {
		const m: Msg = {
			type: "X",
			e: { clientX: 100, clientY: 200, target: { id: "classicyDesktop" } },
		};
		expect(hasMouseEvent(m)).toBe(true);
	});

	it("returns false when e is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasMouseEvent(m)).toBe(false);
	});

	it("returns false when clientX is not a number", () => {
		const m: Msg = {
			type: "X",
			e: { clientX: "100", clientY: 200, target: {} },
		};
		expect(hasMouseEvent(m)).toBe(false);
	});
});

// ─── hasActiveTheme ───────────────────────────────────────────────────────────

describe("hasActiveTheme", () => {
	it("returns true when activeTheme is a string", () => {
		const m: Msg = { type: "X", activeTheme: "default" };
		expect(hasActiveTheme(m)).toBe(true);
	});

	it("returns false when activeTheme is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasActiveTheme(m)).toBe(false);
	});

	it("returns false when activeTheme is not a string", () => {
		const m: Msg = { type: "X", activeTheme: 42 };
		expect(hasActiveTheme(m)).toBe(false);
	});
});

// ─── hasBackgroundImage ───────────────────────────────────────────────────────

describe("hasBackgroundImage", () => {
	it("returns true when backgroundImage is a string", () => {
		const m: Msg = { type: "X", backgroundImage: "bg.png" };
		expect(hasBackgroundImage(m)).toBe(true);
	});

	it("returns false when backgroundImage is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasBackgroundImage(m)).toBe(false);
	});
});

// ─── hasBackgroundPosition ────────────────────────────────────────────────────

describe("hasBackgroundPosition", () => {
	it("returns true when backgroundPosition is a string", () => {
		const m: Msg = { type: "X", backgroundPosition: "center" };
		expect(hasBackgroundPosition(m)).toBe(true);
	});

	it("returns false when backgroundPosition is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasBackgroundPosition(m)).toBe(false);
	});
});

// ─── hasBackgroundRepeat ──────────────────────────────────────────────────────

describe("hasBackgroundRepeat", () => {
	it("returns true when backgroundRepeat is a string", () => {
		const m: Msg = { type: "X", backgroundRepeat: "no-repeat" };
		expect(hasBackgroundRepeat(m)).toBe(true);
	});

	it("returns false when backgroundRepeat is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasBackgroundRepeat(m)).toBe(false);
	});
});

// ─── hasBackgroundSize ────────────────────────────────────────────────────────

describe("hasBackgroundSize", () => {
	it("returns true when backgroundSize is a string", () => {
		const m: Msg = { type: "X", backgroundSize: "cover" };
		expect(hasBackgroundSize(m)).toBe(true);
	});

	it("returns false when backgroundSize is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasBackgroundSize(m)).toBe(false);
	});
});

// ─── hasFont ──────────────────────────────────────────────────────────────────

describe("hasFont", () => {
	it("returns true when fontType and font are both strings", () => {
		const m: Msg = { type: "X", fontType: "body", font: "Arial" };
		expect(hasFont(m)).toBe(true);
	});

	it("returns false when fontType is missing", () => {
		const m: Msg = { type: "X", font: "Arial" };
		expect(hasFont(m)).toBe(false);
	});

	it("returns false when font is missing", () => {
		const m: Msg = { type: "X", fontType: "body" };
		expect(hasFont(m)).toBe(false);
	});
});

// ─── hasFontSize ──────────────────────────────────────────────────────────────

describe("hasFontSize", () => {
	it.each([
		"uiSize",
		"bodySize",
		"headerSize",
		"monoSize",
		"digitalSize",
	])("returns true for %s with a size within 8–72", (fontType) => {
		for (const fontSize of [8, 14, 72])
			expect(hasFontSize({ type: "X", fontType, fontSize })).toBe(true);
	});

	it.each([
		-1,
		0,
		7,
		73,
		1e6,
		Number.NaN,
		Number.POSITIVE_INFINITY,
		"14",
		undefined,
	])("returns false for fontSize %s", (fontSize) => {
		expect(hasFontSize({ type: "X", fontType: "uiSize", fontSize })).toBe(
			false,
		);
	});

	it("returns false for a fontType that is not a size key", () => {
		expect(hasFontSize({ type: "X", fontType: "ui", fontSize: 14 })).toBe(
			false,
		);
		expect(hasFontSize({ type: "X", fontSize: 14 })).toBe(false);
	});
});

// ─── hasAlertVolume ───────────────────────────────────────────────────────────

describe("hasAlertVolume", () => {
	it("returns true for a finite number, including 0", () => {
		expect(hasAlertVolume({ type: "X", alertVolume: 0 })).toBe(true);
		expect(hasAlertVolume({ type: "X", alertVolume: 55.5 })).toBe(true);
	});

	it("returns false when alertVolume is missing or not a finite number", () => {
		expect(hasAlertVolume({ type: "X" })).toBe(false);
		expect(hasAlertVolume({ type: "X", alertVolume: "50" })).toBe(false);
		expect(hasAlertVolume({ type: "X", alertVolume: Number.NaN })).toBe(false);
		expect(hasAlertVolume({ type: "X", alertVolume: Infinity })).toBe(false);
	});
});

// ─── hasAvailableThemes ───────────────────────────────────────────────────────

describe("hasThemeColorChange", () => {
	const msg = (fields: Record<string, unknown>): Msg => ({
		type: "ClassicyDesktopChangeColor",
		...fields,
	});

	it("accepts a scalar key with an in-range integer color", () => {
		expect(hasThemeColorChange(msg({ colorKey: "outline", color: 0 }))).toBe(
			true,
		);
		expect(
			hasThemeColorChange(
				msg({ colorKey: "desktopBackground", color: 0xffffff }),
			),
		).toBe(true);
	});

	it("accepts a palette key with an index 0-6", () => {
		expect(
			hasThemeColorChange(msg({ colorKey: "system", index: 0, color: 1 })),
		).toBe(true);
		expect(
			hasThemeColorChange(msg({ colorKey: "theme", index: 6, color: 1 })),
		).toBe(true);
	});

	it("rejects bad keys, indices and colors", () => {
		for (const fields of [
			{ colorKey: "nope", color: 0 },
			{ colorKey: "system", color: 0 },
			{ colorKey: "system", index: 7, color: 0 },
			{ colorKey: "outline", index: 0, color: 0 },
			{ colorKey: "outline", color: -1 },
			{ colorKey: "outline", color: 0x1000000 },
			{ colorKey: "outline", color: 2.5 },
			{ colorKey: "outline", color: "0" },
		]) {
			expect(hasThemeColorChange(msg(fields))).toBe(false);
		}
	});
});

describe("hasAvailableThemes", () => {
	it("returns true when availableThemes is an array", () => {
		const m: Msg = { type: "X", availableThemes: [] };
		expect(hasAvailableThemes(m)).toBe(true);
	});

	it("returns false when availableThemes is not an array", () => {
		const m: Msg = { type: "X", availableThemes: "themes" };
		expect(hasAvailableThemes(m)).toBe(false);
	});

	it("returns false when availableThemes is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasAvailableThemes(m)).toBe(false);
	});
});

// ─── hasDisableBalloonHelp ────────────────────────────────────────────────────

describe("hasDisableBalloonHelp", () => {
	it("returns true when disableBalloonHelp is a boolean", () => {
		const m: Msg = { type: "X", disableBalloonHelp: true };
		expect(hasDisableBalloonHelp(m)).toBe(true);
	});

	it("returns false when disableBalloonHelp is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasDisableBalloonHelp(m)).toBe(false);
	});

	it("returns false when disableBalloonHelp is not a boolean", () => {
		const m: Msg = { type: "X", disableBalloonHelp: 1 };
		expect(hasDisableBalloonHelp(m)).toBe(false);
	});
});

// ─── hasDrive ─────────────────────────────────────────────────────────────────

describe("hasDrive", () => {
	it("returns true when drive is a string", () => {
		expect(hasDrive({ type: "X", drive: "Macintosh HD" })).toBe(true);
	});
	it("returns false when drive is missing or non-string", () => {
		expect(hasDrive({ type: "X" })).toBe(false);
		expect(hasDrive({ type: "X", drive: 1 })).toBe(false);
	});
});

// ─── hasErrorDialogMessage ────────────────────────────────────────────────────

describe("hasErrorDialogMessage", () => {
	it("returns true when message is a string", () => {
		const m: Msg = { type: "X", message: "Something went wrong" };
		expect(hasErrorDialogMessage(m)).toBe(true);
	});

	it("returns false when message is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasErrorDialogMessage(m)).toBe(false);
	});

	it("returns false when message is not a string", () => {
		const m: Msg = { type: "X", message: 42 };
		expect(hasErrorDialogMessage(m)).toBe(false);
	});
});

// ─── hasSortBy ────────────────────────────────────────────────────────────────

describe("hasSortBy", () => {
	it("returns true when sortBy is a string", () => {
		const m: Msg = { type: "X", sortBy: "name" };
		expect(hasSortBy(m)).toBe(true);
	});

	it("returns false when sortBy is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasSortBy(m)).toBe(false);
	});

	it("returns false when sortBy is not a string", () => {
		const m: Msg = { type: "X", sortBy: 1 };
		expect(hasSortBy(m)).toBe(false);
	});
});

// ─── hasIconId ────────────────────────────────────────────────────────────────

describe("hasIconId", () => {
	it("returns true when iconId is a string", () => {
		const m: Msg = { type: "X", iconId: "HardDrive" };
		expect(hasIconId(m)).toBe(true);
	});

	it("returns false when iconId is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasIconId(m)).toBe(false);
	});

	it("returns false when iconId is not a string", () => {
		const m: Msg = { type: "X", iconId: 1 };
		expect(hasIconId(m)).toBe(false);
	});
});

// ─── hasIconIds ───────────────────────────────────────────────────────────────

describe("hasIconIds", () => {
	it("returns true when iconIds is an array", () => {
		const m: Msg = { type: "X", iconIds: ["HardDrive", "Trash"] };
		expect(hasIconIds(m)).toBe(true);
	});

	it("returns true for empty array", () => {
		const m: Msg = { type: "X", iconIds: [] };
		expect(hasIconIds(m)).toBe(true);
	});

	it("returns false when iconIds is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasIconIds(m)).toBe(false);
	});

	it("returns false when iconIds is not an array", () => {
		const m: Msg = { type: "X", iconIds: "HardDrive" };
		expect(hasIconIds(m)).toBe(false);
	});
});

// ─── hasIconAddFields ─────────────────────────────────────────────────────────

describe("hasIconAddFields", () => {
	it("returns true when app has id, name, icon and required icon fields are present", () => {
		const m: Msg = {
			type: "X",
			app: { id: "A.app", name: "App", icon: "icon.png" },
		};
		expect(hasIconAddFields(m)).toBe(true);
	});

	it("returns false when app is missing name", () => {
		const m: Msg = { type: "X", app: { id: "A.app", icon: "icon.png" } };
		expect(hasIconAddFields(m)).toBe(false);
	});

	it("returns false when app is missing icon", () => {
		const m: Msg = { type: "X", app: { id: "A.app", name: "App" } };
		expect(hasIconAddFields(m)).toBe(false);
	});
});

// ─── hasIconLocation ──────────────────────────────────────────────────────────

describe("hasIconLocation", () => {
	it("returns true when app.id is a string and location is a 2-number array", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, location: [100, 200] };
		expect(hasIconLocation(m)).toBe(true);
	});

	it("returns false when location is missing", () => {
		const m: Msg = { type: "X", app: { id: "A.app" } };
		expect(hasIconLocation(m)).toBe(false);
	});

	it("returns false when location is not a 2-number array", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, location: ["a", "b"] };
		expect(hasIconLocation(m)).toBe(false);
	});

	it("returns false when location has only 1 element", () => {
		const m: Msg = { type: "X", app: { id: "A.app" }, location: [100] };
		expect(hasIconLocation(m)).toBe(false);
	});
});

// ─── hasDateTime ──────────────────────────────────────────────────────────────

describe("hasDateTime", () => {
	it("returns true when dateTime is a Date instance", () => {
		const m: Msg = { type: "X", dateTime: new Date() };
		expect(hasDateTime(m)).toBe(true);
	});

	it("returns false when dateTime is a string", () => {
		const m: Msg = { type: "X", dateTime: "2024-01-01" };
		expect(hasDateTime(m)).toBe(false);
	});

	it("returns false when dateTime is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasDateTime(m)).toBe(false);
	});
});

// ─── hasTzOffset ──────────────────────────────────────────────────────────────

describe("hasTzOffset", () => {
	it("returns true when tzOffset is a string", () => {
		const m: Msg = { type: "X", tzOffset: "-5" };
		expect(hasTzOffset(m)).toBe(true);
	});

	it("returns false when tzOffset is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasTzOffset(m)).toBe(false);
	});

	it("returns false when tzOffset is a number (not narrowed to string)", () => {
		const m: Msg = { type: "X", tzOffset: -5 };
		expect(hasTzOffset(m)).toBe(false);
	});
});

// ─── hasPath ──────────────────────────────────────────────────────────────────

describe("hasPath", () => {
	it("returns true when path is a string", () => {
		const m: Msg = { type: "X", path: "Mac HD:Documents" };
		expect(hasPath(m)).toBe(true);
	});

	it("returns false when path is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasPath(m)).toBe(false);
	});

	it("returns false when path is not a string", () => {
		const m: Msg = { type: "X", path: 42 };
		expect(hasPath(m)).toBe(false);
	});
});

// ─── hasPaths ─────────────────────────────────────────────────────────────────

describe("hasPaths", () => {
	it("returns true when paths is an array", () => {
		const m: Msg = { type: "X", paths: ["Mac HD:Documents", "Mac HD:Desktop"] };
		expect(hasPaths(m)).toBe(true);
	});

	it("returns false when paths is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasPaths(m)).toBe(false);
	});

	it("returns false when paths is not an array", () => {
		const m: Msg = { type: "X", paths: "Mac HD:Documents" };
		expect(hasPaths(m)).toBe(false);
	});
});

// ─── hasFinderFile ────────────────────────────────────────────────────────────

describe("hasFinderFile", () => {
	it("returns true when file is an object", () => {
		const m: Msg = { type: "X", file: { _creator: "QuickTime", _data: "{}" } };
		expect(hasFinderFile(m)).toBe(true);
	});

	it("returns false when file is missing", () => {
		const m: Msg = { type: "X" };
		expect(hasFinderFile(m)).toBe(false);
	});

	it("returns false when file is not an object", () => {
		const m: Msg = { type: "X", file: "some-string" };
		expect(hasFinderFile(m)).toBe(false);
	});

	it("returns false when file is null", () => {
		const m: Msg = { type: "X", file: null };
		expect(hasFinderFile(m)).toBe(false);
	});
});

// ─── hasSmartScrolling ────────────────────────────────────────────────────────

describe("hasSmartScrolling", () => {
	it("returns true when smartScrolling is a boolean", () => {
		expect(hasSmartScrolling({ type: "X", smartScrolling: true })).toBe(true);
		expect(hasSmartScrolling({ type: "X", smartScrolling: false })).toBe(true);
	});

	it("returns false when smartScrolling is missing", () => {
		expect(hasSmartScrolling({ type: "X" })).toBe(false);
	});

	it("returns false when smartScrolling is not a boolean", () => {
		expect(hasSmartScrolling({ type: "X", smartScrolling: "yes" })).toBe(false);
	});
});

// ─── hasScrollArrows ──────────────────────────────────────────────────────────

describe("hasScrollArrows", () => {
	it("returns true for each of the three layouts", () => {
		expect(hasScrollArrows({ type: "X", arrows: "single" })).toBe(true);
		expect(hasScrollArrows({ type: "X", arrows: "together" })).toBe(true);
		expect(hasScrollArrows({ type: "X", arrows: "double" })).toBe(true);
	});

	it("returns false when arrows is missing", () => {
		expect(hasScrollArrows({ type: "X" })).toBe(false);
	});

	it("returns false when arrows is not one of the three", () => {
		expect(hasScrollArrows({ type: "X", arrows: "both" })).toBe(false);
		expect(hasScrollArrows({ type: "X", arrows: 1 })).toBe(false);
	});
});

// ─── hasDoubleClickTitleToCollapse ───────────────────────────────────────────

describe("hasDoubleClickTitleToCollapse", () => {
	it("returns true when doubleClickTitleToCollapse is a boolean", () => {
		expect(
			hasDoubleClickTitleToCollapse({
				type: "X",
				doubleClickTitleToCollapse: true,
			}),
		).toBe(true);
		expect(
			hasDoubleClickTitleToCollapse({
				type: "X",
				doubleClickTitleToCollapse: false,
			}),
		).toBe(true);
	});

	it("returns false when doubleClickTitleToCollapse is missing", () => {
		expect(hasDoubleClickTitleToCollapse({ type: "X" })).toBe(false);
	});

	it("returns false when doubleClickTitleToCollapse is not a boolean", () => {
		expect(
			hasDoubleClickTitleToCollapse({
				type: "X",
				doubleClickTitleToCollapse: 1,
			}),
		).toBe(false);
	});
});

describe("hasImportableTheme", () => {
	const msg = (theme: unknown): Msg => ({
		type: "ClassicyDesktopImportTheme",
		theme,
	});

	it("accepts a theme that passes ClassicyThemeSchema", () => {
		expect(hasImportableTheme(msg(getTheme("azul")))).toBe(true);
	});

	it("rejects a missing, malformed or unsafe theme", () => {
		expect(hasImportableTheme({ type: "ClassicyDesktopImportTheme" })).toBe(
			false,
		);
		expect(hasImportableTheme(msg("azul"))).toBe(false);
		const bad = structuredClone(getTheme("azul"));
		bad.desktop.backgroundImage = "javascript:alert(1)";
		expect(hasImportableTheme(msg(bad))).toBe(false);
	});
});

describe("hasUiScale (#365)", () => {
	it("accepts a finite number in the 1–1.5 range (the pop-up's choices)", () => {
		expect(hasUiScale({ type: "X", uiScale: 1 })).toBe(true);
		expect(hasUiScale({ type: "X", uiScale: 1.2 })).toBe(true);
		expect(hasUiScale({ type: "X", uiScale: 1.5 })).toBe(true);
	});
	it("rejects out-of-range, non-finite and non-number values", () => {
		expect(hasUiScale({ type: "X", uiScale: 0.5 })).toBe(false);
		expect(hasUiScale({ type: "X", uiScale: 2 })).toBe(false);
		expect(hasUiScale({ type: "X", uiScale: 2.5 })).toBe(false);
		expect(hasUiScale({ type: "X", uiScale: 5 })).toBe(false);
		expect(hasUiScale({ type: "X", uiScale: Number.NaN })).toBe(false);
		expect(hasUiScale({ type: "X", uiScale: "2" })).toBe(false);
		expect(hasUiScale({ type: "X" })).toBe(false);
	});
});
