import { produce } from "immer";
import { describe, expect, it } from "vitest";
import {
	type ClassicyStore,
	DefaultAppManagerState,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { migrateClassicyState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyStateMigrations";

/**
 * The Finder is the desktop and can never be hidden (#366). `hideApp` and
 * `hideOtherApps` refuse it and `sanitizeStateForPersistence` drops `hidden`,
 * but a host `defaultState` seed or a save from a build before those guards
 * could carry `Finder.app.hidden: true`; migration clears it so the desktop
 * is never hidden at startup.
 */

/** Default state plus `Finder.app` holding `hidden`. */
const withFinderHidden = (hidden: boolean): ClassicyStore =>
	produce(DefaultAppManagerState, (draft) => {
		draft.System.Manager.Applications.apps["Finder.app"] = {
			id: "Finder.app",
			name: "Finder",
			icon: "",
			open: true,
			hidden,
			data: {},
			windows: {},
		};
	});

const finderOf = (state: ClassicyStore) =>
	state.System.Manager.Applications.apps["Finder.app"];

describe("migrateClassicyState — Finder is never hidden", () => {
	it("clears a persisted Finder.app.hidden", () => {
		const saved = JSON.parse(
			JSON.stringify(withFinderHidden(true)),
		) as ClassicyStore;
		expect("hidden" in finderOf(migrateClassicyState(saved))).toBe(false);
	});

	it("never mutates the state it is given", () => {
		const saved = withFinderHidden(true);
		migrateClassicyState(saved);
		expect(finderOf(saved).hidden).toBe(true);
	});

	it("is idempotent: state with no hidden Finder comes back as the same object", () => {
		const cleared = migrateClassicyState(withFinderHidden(true));
		expect(migrateClassicyState(cleared)).toBe(cleared);
		const plain = withFinderHidden(false);
		expect(migrateClassicyState(plain)).toBe(plain);
	});
});
