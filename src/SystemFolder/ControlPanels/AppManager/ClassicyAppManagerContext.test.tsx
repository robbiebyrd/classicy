import { render, waitFor } from "@testing-library/react";
import { type ComponentProps, useContext } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

/** Minimal valid persisted-state shape that passes the store's schema check. */
function makeValidStoredState(): Record<string, unknown> {
	return {
		System: {
			Manager: {
				Applications: { apps: {} },
				Desktop: {
					selectedIcons: [],
					icons: [],
					systemMenu: [],
					appMenu: [],
					selectBox: { size: [0, 0], start: [0, 0], active: false },
					disableBalloonHelp: false,
				},
				Appearance: { activeTheme: { id: "default" }, availableThemes: [] },
				Sound: { volume: 100, labels: {}, disabled: [] },
				DateAndTime: {
					show: true,
					dateTime: "2020-01-01T00:00:00.000Z",
					timeZoneOffset: "0",
					militaryTime: false,
					displaySeconds: true,
					displayPeriod: true,
					displayDay: true,
					displayLongDay: false,
					flashSeparators: false,
					paused: false,
				},
			},
		},
	};
}

const SEED = {
	System: {
		Manager: {
			DateAndTime: {
				dateTime: "2001-09-11T12:40:00.000Z",
				timeZoneOffset: "-4",
			},
		},
	},
};

describe("ClassicyAppManagerProvider defaultState", () => {
	beforeEach(() => {
		vi.resetModules();
		localStorage.clear();
	});
	afterEach(async () => {
		const mod = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		mod.stopAppManagerPersistence();
		localStorage.clear();
	});

	// Generous timeout: as the first test in the file it pays the one-time
	// dynamic-import cost of the full provider module graph, which can exceed
	// the default 5s under parallel full-suite load.
	it("seeds the store when no persisted state exists", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const utils = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		render(<ctx.ClassicyAppManagerProvider defaultState={SEED} />);
		await waitFor(() => {
			expect(
				utils.useAppManager.getState().System.Manager.DateAndTime.dateTime,
			).toBe("2001-09-11T12:40:00.000Z");
		});
		expect(
			utils.useAppManager.getState().System.Manager.DateAndTime.timeZoneOffset,
		).toBe("-4");
	}, 20000);

	// H-R17 refinement: the seed is merged deeply, so it merges over a state
	// whose active theme has its default knob families dropped; a host theme
	// that leaves a family to its package gets the package's value, not the
	// default Platinum theme's.
	it("a seeded host theme gets its own package's knob values", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const utils = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		const appearance = await import(
			"@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance"
		);
		const registry = await import(
			"@/Appearance/ClassicyAppearancePackageRegistry"
		);
		// The fresh graph's sound registry is empty, and the package's
		// Platinum theme names Platinum's pack.
		await import(
			"../../../../packages/appearance/platinum/src/assets/sounds/platinum"
		);
		const base = appearance.getTheme("default");
		const { window, control, button, groupBox, layout } = base.measurements;
		registry.registerClassicyAppearancePackage({
			id: "seed-pack",
			name: "Seed Pack",
			css: "",
			defaults: {
				...base,
				id: "seed-pack",
				name: "Seed Pack",
				package: "seed-pack",
				measurements: {
					...base.measurements,
					controlStrip: { ...base.measurements.controlStrip, cellHeight: 30 },
				},
			},
			layout: {
				window: { growBoxCorner: "bottom-right" },
				menuBar: { placement: "screen" },
				desktop: { iconGridOrigin: "top-right" },
			},
		});
		const seed = {
			System: {
				Manager: {
					Appearance: {
						packageId: "seed-pack",
						activeTheme: {
							...base,
							id: "host",
							package: "seed-pack",
							measurements: { window, control, button, groupBox, layout },
						},
					},
				},
			},
		};
		render(<ctx.ClassicyAppManagerProvider defaultState={seed} />);
		await waitFor(() => {
			expect(
				utils.useAppManager.getState().System.Manager.Appearance.activeTheme.id,
			).toBe("host");
		});
		const active =
			utils.useAppManager.getState().System.Manager.Appearance.activeTheme;
		expect(
			(appearance.getThemeVars(active) as Record<string, string>)[
				"--control-strip-cell-height"
			],
		).toBe("30px");
	}, 20000);

	it("does NOT override when valid persisted state exists", async () => {
		localStorage.setItem(
			"classicyDesktopState",
			JSON.stringify(makeValidStoredState()),
		);
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const utils = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		render(<ctx.ClassicyAppManagerProvider defaultState={SEED} />);
		// give any effect a chance to run, then assert persisted value survived
		await new Promise((r) => setTimeout(r, 0));
		expect(
			utils.useAppManager.getState().System.Manager.DateAndTime.dateTime,
		).toBe("2020-01-01T00:00:00.000Z");
	});

	// Smart Scrolling, on by default, goes with the arrows a seed names: it
	// decides where the two disagree.
	it.each([
		["single", {}, "single", false],
		["double", {}, "double", true],
		["single", { smartScrolling: true }, "together", true],
	])("seeds the scroll arrows %s with %o", async (scrollArrows, also, choice, smartScrolling) => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const utils = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		const { classicyScrollArrowsChoice } = await import(
			"@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows"
		);
		const seed = {
			System: { Manager: { Appearance: { scrollArrows, ...also } } },
		} as ComponentProps<typeof ctx.ClassicyAppManagerProvider>["defaultState"];
		render(<ctx.ClassicyAppManagerProvider defaultState={seed} />);
		for (const state of [
			utils.useAppManager.getState(),
			utils.classicyFirstSessionState(seed),
		]) {
			const appearance = state.System.Manager.Appearance;
			expect(classicyScrollArrowsChoice(appearance)).toBe(choice);
			expect(appearance.smartScrolling).toBe(smartScrolling);
		}
	});

	it("is a no-op when defaultState is omitted", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const utils = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		const before =
			utils.useAppManager.getState().System.Manager.DateAndTime.dateTime;
		render(<ctx.ClassicyAppManagerProvider />);
		await new Promise((r) => setTimeout(r, 0));
		expect(
			utils.useAppManager.getState().System.Manager.DateAndTime.dateTime,
		).toBe(before);
	});
});

describe("ClassicyAppManagerProvider defaultFileSystem", () => {
	it("provides mode 'merge' and no override by default", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const fsCtx = await import(
			"@/SystemFolder/SystemResources/File/ClassicyFileSystemContext"
		);
		let captured: { defaultFileSystem?: unknown; mode: string } | undefined;
		function Capture(): null {
			captured = useContext(fsCtx.ClassicyDefaultFileSystemContext);
			return null;
		}
		render(
			<ctx.ClassicyAppManagerProvider>
				<Capture />
			</ctx.ClassicyAppManagerProvider>,
		);
		expect(captured?.defaultFileSystem).toBeUndefined();
		expect(captured?.mode).toBe("merge");
	});

	it("passes defaultFileSystem and defaultFileSystemMode through context", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const fsCtx = await import(
			"@/SystemFolder/SystemResources/File/ClassicyFileSystemContext"
		);
		const tree = {
			"My Drive": { _type: ClassicyFileSystemEntryFileType.Drive },
		};
		let captured: { defaultFileSystem?: unknown; mode: string } | undefined;
		function Capture(): null {
			captured = useContext(fsCtx.ClassicyDefaultFileSystemContext);
			return null;
		}
		render(
			<ctx.ClassicyAppManagerProvider
				defaultFileSystem={tree}
				defaultFileSystemMode="exclusive"
			>
				<Capture />
			</ctx.ClassicyAppManagerProvider>,
		);
		expect(captured?.defaultFileSystem).toEqual(tree);
		expect(captured?.mode).toBe("exclusive");
	});
});

describe("ClassicyAppManagerProvider defaultMuted", () => {
	/** Reads the sound state the nested ClassicySoundManagerProvider seeded. */
	async function renderAndCaptureDisabled(
		defaultMuted?: boolean,
	): Promise<string[] | undefined> {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const soundCtx = await import(
			"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext"
		);
		let captured: string[] | undefined;
		function Capture(): null {
			captured = useContext(soundCtx.ClassicySoundManagerContext).disabled;
			return null;
		}
		render(
			<ctx.ClassicyAppManagerProvider defaultMuted={defaultMuted}>
				<Capture />
			</ctx.ClassicyAppManagerProvider>,
		);
		return captured;
	}

	it("boots unmuted when defaultMuted is omitted", async () => {
		expect(await renderAndCaptureDisabled()).toEqual([]);
	});

	it("forwards defaultMuted to the sound provider", async () => {
		expect(await renderAndCaptureDisabled(true)).toEqual(["*"]);
	});
});

describe("ClassicyAppManagerProvider default apps", () => {
	it("defaults every disableX prop to false", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const appsCtx = await import(
			"@/SystemFolder/SystemResources/App/ClassicyDefaultAppsContext"
		);
		let captured: unknown;
		function Capture(): null {
			captured = useContext(appsCtx.ClassicyDefaultAppsContext);
			return null;
		}
		render(
			<ctx.ClassicyAppManagerProvider>
				<Capture />
			</ctx.ClassicyAppManagerProvider>,
		);
		expect(captured).toEqual({
			disableSimpleText: false,
			disablePDFViewer: false,
			disableMoviePlayer: false,
			disablePictureViewer: false,
			disableHyperCard: false,
			disableWebViewer: false,
			disableCalculator: false,
		});
	});

	it("passes explicit disableX props through context", async () => {
		const ctx = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext"
		);
		const appsCtx = await import(
			"@/SystemFolder/SystemResources/App/ClassicyDefaultAppsContext"
		);
		let captured: unknown;
		function Capture(): null {
			captured = useContext(appsCtx.ClassicyDefaultAppsContext);
			return null;
		}
		render(
			<ctx.ClassicyAppManagerProvider
				disablePictureViewer
				disableMoviePlayer
				disableCalculator
			>
				<Capture />
			</ctx.ClassicyAppManagerProvider>,
		);
		expect(captured).toEqual({
			disableSimpleText: false,
			disablePDFViewer: false,
			disableMoviePlayer: true,
			disablePictureViewer: true,
			disableHyperCard: false,
			disableWebViewer: false,
			disableCalculator: true,
		});
	});
});
