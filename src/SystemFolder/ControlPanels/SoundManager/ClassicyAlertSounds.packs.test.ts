import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	classicyPackAlerts,
	classicyPackAlertTypeSound,
	classicyPackDefaultAlert,
	resolveClassicyAlertSound,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicyAlertSounds";
import {
	type ClassicySoundAction,
	type ClassicySoundActionTypes,
	type ClassicySoundState,
	classicySoundStateReducer,
	runClassicySoundCommand,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerUtils";
import {
	type ClassicySoundPack,
	classicySoundPackMissingSprites,
	getClassicySoundPack,
	registerClassicySoundPack,
	resetClassicySoundPacks,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";

const { MockHowl } = vi.hoisted(() => {
	class MockHowl {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		playing = vi.fn().mockReturnValue(false);
		unload = vi.fn();
	}
	return { MockHowl };
});
vi.mock("howler", () => ({ Howl: MockHowl }));

const sprite = (...ids: string[]) =>
	Object.fromEntries(ids.map((id) => [id, [0, 100] as [number, number]]));

const platinum: ClassicySoundPack = {
	id: "platinum",
	name: "Platinum",
	src: ["p.mp3"],
	sprite: sprite("ClassicyAlertQuack", "ClassicyAlertSosumi"),
	alerts: [
		{ value: "ClassicyAlertQuack", label: "Quack" },
		{ value: "ClassicyAlertSosumi", label: "Sosumi" },
	],
	defaultAlert: "ClassicyAlertSosumi",
};
const system7: ClassicySoundPack = {
	id: "system-7",
	name: "System 7",
	src: ["s.mp3"],
	sprite: sprite(
		"ClassicyAlertSimpleBeep",
		"ClassicyAlertDroplet",
		"ClassicyAlertQuack",
	),
	alerts: [
		{ value: "ClassicyAlertSimpleBeep", label: "Simple Beep" },
		{ value: "ClassicyAlertDroplet", label: "Droplet" },
		{ value: "ClassicyAlertQuack", label: "Quack" },
	],
	defaultAlert: "ClassicyAlertSimpleBeep",
};

beforeEach(() => {
	resetClassicySoundPacks();
	registerClassicySoundPack(platinum);
	registerClassicySoundPack(system7);
});

describe("pack alerts", () => {
	it("lists the pack's own alerts in order", () => {
		expect(
			classicyPackAlerts(getClassicySoundPack("system-7")).map((a) => a.label),
		).toEqual(["Simple Beep", "Droplet", "Quack"]);
		expect(classicyPackAlerts(getClassicySoundPack("platinum"))).toHaveLength(
			2,
		);
	});

	it("keeps the stored choice when the pack offers it", () => {
		expect(
			resolveClassicyAlertSound(
				getClassicySoundPack("system-7"),
				"ClassicyAlertQuack",
			),
		).toBe("ClassicyAlertQuack");
	});

	it("stands the pack default in for a stored choice the pack lacks", () => {
		expect(
			resolveClassicyAlertSound(
				getClassicySoundPack("system-7"),
				"ClassicyAlertSosumi",
			),
		).toBe("ClassicyAlertSimpleBeep");
		expect(
			resolveClassicyAlertSound(getClassicySoundPack("system-7"), undefined),
		).toBe("ClassicyAlertSimpleBeep");
		expect(
			resolveClassicyAlertSound(getClassicySoundPack("platinum"), "nope"),
		).toBe("ClassicyAlertSosumi");
	});

	it("falls back to the first alert when the default is not an alert", () => {
		const pack = { ...system7, defaultAlert: "ClassicyAlertGone" };
		expect(classicyPackDefaultAlert(pack)).toBe("ClassicyAlertSimpleBeep");
	});

	it("an empty alerts list means none, and nothing resolves", () => {
		const silent = { ...system7, id: "quiet", alerts: [] };
		expect(classicyPackAlerts(silent)).toEqual([]);
		expect(
			resolveClassicyAlertSound(silent, "ClassicyAlertQuack"),
		).toBeUndefined();
	});

	it("a pack that declares no alerts takes the default pack's", () => {
		const bare: ClassicySoundPack = {
			id: "bare",
			name: "Bare",
			src: ["b.mp3"],
			sprite: sprite("x"),
		};
		expect(classicyPackAlerts(bare)).toEqual(platinum.alerts);
		expect(resolveClassicyAlertSound(bare, undefined)).toBe(
			"ClassicyAlertSosumi",
		);
	});

	it("with no pack known, keeps the stored choice or Platinum's default", () => {
		expect(resolveClassicyAlertSound(undefined, "ClassicyAlertQuack")).toBe(
			"ClassicyAlertQuack",
		);
		expect(resolveClassicyAlertSound(undefined, undefined)).toBe(
			"ClassicyAlertSosumi",
		);
	});

	it("does not require ClassicyAlert* sprites of a pack that declares alerts, but each alert it declares", () => {
		const missing = classicySoundPackMissingSprites(system7);
		expect(missing).not.toContain("ClassicyAlertBonk");
		expect(missing).toContain("ClassicyBeep");
		expect(
			classicySoundPackMissingSprites({
				...system7,
				alerts: [{ value: "ClassicyAlertGhost", label: "Ghost" }],
			}),
		).toContain("ClassicyAlertGhost");
	});
});

// A pack's `alertTypeSounds` (Windows 98's message box icon events): the
// sound for an alert's type while no stored choice applies. Platinum's and
// System 7's packs declare none, so every type resolves as before.
describe("alert type sounds", () => {
	const typed: ClassicySoundPack = {
		...system7,
		id: "typed",
		sprite: sprite("ClassicyAlertSimpleBeep", "ClassicyAlertChord"),
		alertTypeSounds: {
			note: "ClassicyAlertChord",
			caution: "ClassicyAlertGone",
		},
	};

	it("reads the pack's own sound for a type, when it has the sprite", () => {
		expect(classicyPackAlertTypeSound(typed, "note")).toBe(
			"ClassicyAlertChord",
		);
		expect(classicyPackAlertTypeSound(typed, "caution")).toBeUndefined();
		expect(classicyPackAlertTypeSound(typed, "stop")).toBeUndefined();
		expect(classicyPackAlertTypeSound(typed, undefined)).toBeUndefined();
		expect(classicyPackAlertTypeSound(undefined, "note")).toBeUndefined();
	});

	it("never takes the default pack's", () => {
		registerClassicySoundPack({
			...platinum,
			alertTypeSounds: { note: "ClassicyAlertQuack" },
		});
		const bare: ClassicySoundPack = {
			id: "bare",
			name: "Bare",
			src: ["b.mp3"],
			sprite: sprite("ClassicyAlertQuack"),
		};
		expect(classicyPackAlertTypeSound(bare, "note")).toBeUndefined();
		expect(resolveClassicyAlertSound(bare, undefined, "note")).toBe(
			"ClassicyAlertSosumi",
		);
	});

	it("plays the type's sound while the stored choice is not offered", () => {
		expect(resolveClassicyAlertSound(typed, undefined, "note")).toBe(
			"ClassicyAlertChord",
		);
		expect(
			resolveClassicyAlertSound(typed, "ClassicyAlertSosumi", "note"),
		).toBe("ClassicyAlertChord");
		// No sound for the type, or one naming a sprite the pack lacks: the
		// pack's default, as with no type at all.
		for (const alertType of ["caution", "stop", undefined] as const)
			expect(resolveClassicyAlertSound(typed, undefined, alertType)).toBe(
				"ClassicyAlertSimpleBeep",
			);
	});

	it("plays a stored choice the pack offers for every type", () => {
		expect(resolveClassicyAlertSound(typed, "ClassicyAlertQuack", "note")).toBe(
			"ClassicyAlertQuack",
		);
	});

	it("resolves every type as before under a pack that declares none", () => {
		for (const pack of [platinum, system7])
			for (const stored of [undefined, "ClassicyAlertQuack", "nope"])
				for (const alertType of ["note", "caution", "stop"] as const)
					expect(resolveClassicyAlertSound(pack, stored, alertType)).toBe(
						resolveClassicyAlertSound(pack, stored),
					);
		expect(resolveClassicyAlertSound(undefined, undefined, "stop")).toBe(
			"ClassicyAlertSosumi",
		);
	});

	it("reports a type's sprite the pack lacks as missing", () => {
		const missing = classicySoundPackMissingSprites(typed);
		expect(missing).toContain("ClassicyAlertGone");
		expect(missing).not.toContain("ClassicyAlertChord");
	});
});

const stateFor = (packId: string, alertSound?: string): ClassicySoundState => {
	const pack = getClassicySoundPack(packId);
	return {
		soundPlayer: new MockHowl() as never,
		packId,
		sprites: new Set(Object.keys(pack?.sprite ?? {})),
		fallbackPlayer: null,
		disabled: [],
		labels: [],
		alertSound,
	};
};
const alertAction = (type: string) => ({
	type: type as ClassicySoundActionTypes,
});
// The provider's path at once: the pure reducer queues, then each queued
// command runs on the state's players.
const playNow = (
	ss: ClassicySoundState,
	action: ClassicySoundAction,
): ClassicySoundState => {
	const next = classicySoundStateReducer(ss, action);
	for (const command of next.commands ?? [])
		runClassicySoundCommand({ ...next, ...command.policy }, command.action);
	return next;
};

describe("alerts play from the active pack", () => {
	it("plays the stored alert when the pack has it", () => {
		const ss = stateFor("system-7", "ClassicyAlertDroplet");
		playNow(ss, alertAction("ClassicyAlertSound"));
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertDroplet");
	});

	it("plays the pack default when it lacks the stored alert, leaving the stored value", () => {
		const ss = stateFor("system-7", "ClassicyAlertSosumi");
		const next = playNow(ss, alertAction("ClassicySoundPlayError"));
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith(
			"ClassicyAlertSimpleBeep",
		);
		expect(next.alertSound).toBe("ClassicyAlertSosumi");
	});

	it("switching back to the pack that has the stored alert plays it again", () => {
		const ss = stateFor("platinum", "ClassicyAlertSosumi");
		playNow(ss, alertAction("ClassicyAlertSound"));
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertSosumi");
	});

	it("plays nothing for a pack with no alerts", () => {
		registerClassicySoundPack({ ...system7, id: "quiet", alerts: [] });
		const ss = stateFor("quiet", "ClassicyAlertQuack");
		expect(() => playNow(ss, alertAction("ClassicyAlertSound"))).not.toThrow();
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});
});
