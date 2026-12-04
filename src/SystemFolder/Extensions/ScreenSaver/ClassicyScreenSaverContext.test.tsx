import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { render } from "@/__tests__/test-utils";
import type { ClassicyStore } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { sanitizeStateForPersistence } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyScreenSaverConfigForm } from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaverConfigForm";
import {
	classicyScreenSaverEventHandler,
	SCREEN_SAVER_APP_ID,
	type ScreenSaverData,
} from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaverContext";
import {
	getClassicyScreenSaver,
	listClassicyScreenSavers,
	registerClassicyScreenSaver,
	resetClassicyScreenSaversForTests,
	resolveScreenSaverConfig,
} from "@/SystemFolder/Extensions/ScreenSaver/ClassicyScreenSaverRegistry";

const makeStore = (
	data: ScreenSaverData = {},
	packageId?: string,
): ClassicyStore =>
	({
		System: {
			Manager: {
				Appearance: { packageId },
				Applications: {
					apps: {
						[SCREEN_SAVER_APP_ID]: {
							id: SCREEN_SAVER_APP_ID,
							name: "Screen Saver",
							icon: "",
							open: true,
							windows: {},
							data: data as Record<string, unknown>,
						},
					},
					fileTypeHandlers: {},
				},
			},
		},
	}) as unknown as ClassicyStore;

const dataOf = (ds: ClassicyStore): ScreenSaverData =>
	ds.System.Manager.Applications.apps[SCREEN_SAVER_APP_ID]
		.data as ScreenSaverData;

const Null = () => null;

// The core registers no saver of its own in these tests: each case gets the
// fakes it needs, so none depends on a built-in.
beforeEach(() => {
	resetClassicyScreenSaversForTests();
	registerClassicyScreenSaver({
		id: "fake-ball",
		name: "Fake Ball",
		component: Null,
		configSchema: z.looseObject({
			balls: z.number().min(1).max(10).default(3),
		}),
	});
	registerClassicyScreenSaver({
		id: "fake-rain",
		name: "Fake Rain",
		component: Null,
		configSchema: z.looseObject({
			lightning: z.boolean().default(true).describe("Lightning"),
			layers: z.number().min(1).max(9).default(3).describe("Rain layers"),
			density: z
				.enum(["light", "heavy"])
				.default("light")
				.describe("How many layers of rain fall"),
		}),
	});
	registerClassicyScreenSaver({
		id: "fake-warp",
		name: "Fake Warp",
		component: Null,
		configSchema: z.looseObject({
			layers: z.number().min(1).max(9).default(3).describe("Warp layers"),
		}),
	});
	registerClassicyScreenSaver({
		id: "fake-fish",
		name: "Fake Fish",
		component: Null,
	});
});

describe("screensaver registry", () => {
	it("lists registered savers sorted by name", () => {
		const names = listClassicyScreenSavers().map((s) => s.name);
		expect(names).toEqual(["Fake Ball", "Fake Fish", "Fake Rain", "Fake Warp"]);
	});

	it("re-registering an id replaces the entry", () => {
		const Original = () => null;
		const Replacement = () => null;
		registerClassicyScreenSaver({
			id: "test-replace",
			name: "One",
			component: Original,
		});
		registerClassicyScreenSaver({
			id: "test-replace",
			name: "Two",
			component: Replacement,
		});
		expect(getClassicyScreenSaver("test-replace")?.name).toBe("Two");
	});

	it("resolves config: schema defaults under saved values", () => {
		const saver = registerClassicyScreenSaver({
			id: "test-resolve",
			name: "Resolve",
			component: () => null,
			configSchema: z.looseObject({
				count: z.number().min(1).max(10).default(3),
				label: z.string().default("hi"),
			}),
		});
		expect(resolveScreenSaverConfig(saver, undefined)).toEqual({
			count: 3,
			label: "hi",
		});
		expect(resolveScreenSaverConfig(saver, { count: 7 })).toEqual({
			count: 7,
			label: "hi",
		});
		// Out-of-range saved values fall back to defaults rather than leaking through.
		expect(resolveScreenSaverConfig(saver, { count: 99 })).toEqual({
			count: 3,
			label: "hi",
		});
	});
});

describe("classicyScreenSaverEventHandler", () => {
	it("Activate sets active; Deactivate clears it", () => {
		let ds = makeStore();
		ds = classicyScreenSaverEventHandler(ds, {
			type: "ClassicyAppScreenSaverActivate",
		});
		expect(dataOf(ds).active).toBe(true);
		ds = classicyScreenSaverEventHandler(ds, {
			type: "ClassicyAppScreenSaverDeactivate",
		});
		expect(dataOf(ds).active).toBe(false);
	});

	it("Activate is ignored while disabled", () => {
		const ds = classicyScreenSaverEventHandler(makeStore({ enabled: false }), {
			type: "ClassicyAppScreenSaverActivate",
		});
		expect(dataOf(ds).active).toBeUndefined();
	});

	it("SetSaver accepts registered ids and rejects unknown ones", () => {
		let ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetSaver",
			saverId: "fake-fish",
		});
		expect(dataOf(ds).selectedSaver).toBe("fake-fish");
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		ds = classicyScreenSaverEventHandler(ds, {
			type: "ClassicyAppScreenSaverSetSaver",
			saverId: "not-a-saver",
		});
		expect(dataOf(ds).selectedSaver).toBe("fake-fish");
		warn.mockRestore();
	});

	it("SetTimeout clamps into 1–240 minutes", () => {
		let ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetTimeout",
			minutes: 0,
		});
		expect(dataOf(ds).timeoutMinutes).toBe(1);
		ds = classicyScreenSaverEventHandler(ds, {
			type: "ClassicyAppScreenSaverSetTimeout",
			minutes: 999,
		});
		expect(dataOf(ds).timeoutMinutes).toBe(240);
	});

	it("SetEnabled false also dismisses a running saver", () => {
		const ds = classicyScreenSaverEventHandler(makeStore({ active: true }), {
			type: "ClassicyAppScreenSaverSetEnabled",
			enabled: false,
		});
		expect(dataOf(ds).enabled).toBe(false);
		expect(dataOf(ds).active).toBe(false);
	});

	it("SetConfig merges validated patches per saver", () => {
		const ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetConfig",
			saverId: "fake-ball",
			config: { balls: 7 },
		});
		expect(dataOf(ds).saverConfigs?.["fake-ball"]).toEqual({ balls: 7 });
	});

	it("SetConfig rejects patches failing the saver's schema", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetConfig",
			saverId: "fake-ball",
			config: { balls: 999 },
		});
		expect(dataOf(ds).saverConfigs?.["fake-ball"]).toBeUndefined();
		warn.mockRestore();
	});
});

describe("savers follow the active package", () => {
	const reg = (id: string, packages?: string[]) =>
		registerClassicyScreenSaver({ id, name: id, component: Null, packages });

	it("Activate sets nothing when no saver is offered to the package", () => {
		resetClassicyScreenSaversForTests();
		reg("elsewhere-only", ["some-other-package"]);
		const ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverActivate",
		});
		expect(dataOf(ds).active).toBeUndefined();
	});

	it("Activate falls back to the first offered saver when the stored id is unregistered", () => {
		resetClassicyScreenSaversForTests();
		reg("a-saver");
		const ds = classicyScreenSaverEventHandler(
			makeStore({ selectedSaver: "gone" }),
			{ type: "ClassicyAppScreenSaverActivate" },
		);
		expect(dataOf(ds).active).toBe(true);
	});

	it("SetSaver stores a registered saver another package offers", () => {
		reg("theirs", ["some-other-package"]);
		const ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetSaver",
			saverId: "theirs",
		});
		expect(dataOf(ds).selectedSaver).toBe("theirs");
	});

	it("the stored selectedSaver is unchanged by Activate under another package", () => {
		reg("theirs", ["some-other-package"]);
		const ds = classicyScreenSaverEventHandler(
			makeStore({ selectedSaver: "theirs" }),
			{ type: "ClassicyAppScreenSaverActivate" },
		);
		expect(dataOf(ds).active).toBe(true);
		expect(dataOf(ds).selectedSaver).toBe("theirs");
	});
});

describe("persistence", () => {
	it("strips the transient active flag before persisting", () => {
		const state = makeStore({ active: true, selectedSaver: "fish" });
		// sanitize expects the full manager shape; graft the minimum it touches.
		(state.System.Manager as unknown as Record<string, unknown>).Boot = {
			paradeIcons: [],
		};
		(state.System.Manager as unknown as Record<string, unknown>).Keyboard = {
			app: {},
			system: [],
			global: {},
		};
		const cleaned = sanitizeStateForPersistence(state);
		expect(dataOf(cleaned).active).toBeUndefined();
		expect(dataOf(cleaned).selectedSaver).toBe("fish");
		// The live store is untouched.
		expect(dataOf(state).active).toBe(true);
	});
});

describe("ClassicyScreenSaverConfigForm", () => {
	it("derives controls from a saver's schema", () => {
		const saver = getClassicyScreenSaver("fake-rain");
		expect(saver).toBeDefined();
		if (!saver) return;
		const onChange = vi.fn();
		render(
			<ClassicyScreenSaverConfigForm
				saver={saver}
				config={resolveScreenSaverConfig(saver, undefined)}
				onChange={onChange}
			/>,
		);
		// boolean → checkbox
		const lightning = screen.getByLabelText(/lightning/i);
		fireEvent.click(lightning);
		expect(onChange).toHaveBeenCalledWith({ lightning: false });
		// enum → pop-up menu options
		expect(screen.getByText(/How many layers of rain fall/i)).toBeDefined();
	});

	it("saves the clamped value the field shows: Warp layers 99 → 9", () => {
		const saver = getClassicyScreenSaver("fake-warp");
		expect(saver).toBeDefined();
		if (!saver) return;
		const onChange = vi.fn();
		render(
			<ClassicyScreenSaverConfigForm
				saver={saver}
				config={resolveScreenSaverConfig(saver, undefined)}
				onChange={onChange}
			/>,
		);
		const layers = document.getElementById(
			"ScreenSaver_fake-warp_layers",
		) as HTMLInputElement;
		fireEvent.change(layers, { target: { value: "99" } });
		fireEvent.blur(layers);
		expect(layers).toHaveValue(9);
		expect(onChange).toHaveBeenLastCalledWith({ layers: 9 });
		// The patch the panel would dispatch is accepted and stored as shown.
		const ds = classicyScreenSaverEventHandler(makeStore(), {
			type: "ClassicyAppScreenSaverSetConfig",
			saverId: "fake-warp",
			config: onChange.mock.lastCall?.[0],
		});
		expect(dataOf(ds).saverConfigs?.["fake-warp"]).toEqual({ layers: 9 });
	});
});
