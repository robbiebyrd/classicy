// vi.mock calls are hoisted above all imports by vitest. vi.hoisted() is used
// to create values that must exist before the hoisted mock factories run.

import type { Howl } from "howler";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	buildClassicySoundPlayers,
	type ClassicySoundAction,
	ClassicySoundActionTypes,
	type ClassicySoundState,
	classicySoundStateReducer,
	runClassicySoundCommand,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerUtils";
import {
	CLASSICY_DEFAULT_SOUND_PACK_ID,
	listClassicySoundPacks,
	registerClassicySoundPack,
	resetClassicySoundPacks,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import * as ClassicyLog from "@/SystemFolder/SystemResources/Log/ClassicyLog";

// Platinum's seven alerts, as its sound pack declares them.
const PLATINUM_ALERTS = [
	{ value: "ClassicyAlertBonk", label: "Bonk" },
	{ value: "ClassicyAlertGrowl", label: "Growl" },
	{ value: "ClassicyAlertIndigo", label: "Indigo" },
	{ value: "ClassicyAlertQuack", label: "Quack" },
	{ value: "ClassicyAlertSosumi", label: "Sosumi" },
	{ value: "ClassicyAlertTabitha", label: "Tabitha" },
	{ value: "ClassicyAlertWildEep", label: "Wild Eep" },
];

// Use vi.hoisted so the MockHowl constructor exists when the vi.mock factory
// for "howler" runs (factories are hoisted before imports).
const { MockHowl, howlSources, howlOptions } = vi.hoisted(() => {
	const howlSources: string[][] = [];
	const howlOptions: { onloaderror?: (id: number, err: unknown) => void }[] =
		[];
	class MockHowl {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		playing = vi.fn().mockReturnValue(false);
		unload = vi.fn();
		constructor(opts?: {
			src?: string[];
			onloaderror?: (id: number, err: unknown) => void;
		}) {
			howlSources.push(opts?.src ?? []);
			howlOptions.push(opts ?? {});
		}
	}
	return { MockHowl, howlSources, howlOptions };
});

vi.mock("howler", () => ({ Howl: MockHowl }));

// Read before any test registers a pack: loading the reducer must not
// register one (Platinum's pack comes from the Platinum package only).
const packsAtImport = listClassicySoundPacks().map((pack) => pack.id);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerLabels.json",
	() => ({ default: [] }),
);

beforeEach(() => {
	resetClassicySoundPacks();
	registerClassicySoundPack({
		id: "platinum",
		name: "Platinum",
		src: ["test.mp3"],
		sprite: { click: [0, 100] },
		alerts: PLATINUM_ALERTS,
		defaultAlert: "ClassicyAlertSosumi",
	});
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// The players `reduce` builds, one per pack, as the provider's cache holds them.
let playerCache = new Map<string, Howl>();
beforeEach(() => {
	playerCache = new Map();
});

/**
 * What `ClassicySoundManagerProvider` does with one dispatch, run at once:
 * the pure reducer, then the players for a pack it loads
 * (`buildClassicySoundPlayers`, set with `ClassicySoundSetPlayers`), then
 * each command it queued, on the state's players.
 */
function reduce(
	ss: ClassicySoundState,
	action: ClassicySoundAction,
): ClassicySoundState {
	let next = classicySoundStateReducer(ss, action);
	if (
		next.packId !== ss.packId ||
		next.fallbackPackId !== ss.fallbackPackId ||
		next.pack !== ss.pack
	) {
		const built = buildClassicySoundPlayers(next, playerCache);
		next = classicySoundStateReducer(next, {
			type: ClassicySoundActionTypes.ClassicySoundSetPlayers,
			soundPlayer: built.soundPlayer ?? undefined,
			fallbackPlayer: built.fallbackPlayer,
		});
	}
	const commands = next.commands ?? [];
	if (commands.length === 0) return next;
	for (const command of commands)
		runClassicySoundCommand({ ...next, ...command.policy }, command.action);
	return { ...next, commands: [] };
}

function makePlayer() {
	return {
		play: vi.fn(),
		stop: vi.fn(),
		volume: vi.fn(),
		unload: vi.fn(),
		playing: vi.fn().mockReturnValue(false),
	} as unknown as Howl;
}

function makeSoundState(
	overrides?: Partial<ClassicySoundState>,
): ClassicySoundState {
	return {
		soundPlayer: makePlayer(),
		packId: "platinum",
		sprites: new Set([
			"click",
			"ClassicyBeep",
			"ClassicyAlertWildEep",
			"ClassicyAlertQuack",
			"ClassicyAlertBonk",
			"ClassicyAlertSosumi",
		]),
		fallbackPlayer: null,
		disabled: [],
		labels: [],
		volume: 100,
		...overrides,
	};
}

// ---------------------------------------------------------------------------
// ClassicySoundStop
// ---------------------------------------------------------------------------

describe("ClassicySoundStop", () => {
	it("calls soundPlayer.stop()", () => {
		const ss = makeSoundState();
		reduce(ss, {
			type: "ClassicySoundStop" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalledOnce();
	});

	it("returns a new state object (not the same reference)", () => {
		const ss = makeSoundState();
		const next = reduce(ss, {
			type: "ClassicySoundStop" as ClassicySoundActionTypes,
		});
		expect(next).not.toBe(ss);
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundPlay
// ---------------------------------------------------------------------------

describe("ClassicySoundPlay", () => {
	it("calls soundPlayer.play(sound) when not disabled and not playing", () => {
		const ss = makeSoundState();
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("click");
	});

	it("does NOT play when sound is in disabled list", () => {
		const ss = makeSoundState({ disabled: ["click"] });
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});

	it("does NOT play when '*' is in disabled list", () => {
		const ss = makeSoundState({ disabled: ["*"] });
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});

	it("does NOT play when already playing", () => {
		const player = makePlayer();
		(player.playing as ReturnType<typeof vi.fn>).mockReturnValue(true);
		const ss = makeSoundState({ soundPlayer: player });
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundPlayInterrupt
// ---------------------------------------------------------------------------

describe("ClassicySoundPlayInterrupt", () => {
	it("stops then plays even when already playing", () => {
		const player = makePlayer();
		(player.playing as ReturnType<typeof vi.fn>).mockReturnValue(true);
		const ss = makeSoundState({ soundPlayer: player });
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalledOnce();
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("click");
	});

	it("does NOT play when sound is disabled", () => {
		const ss = makeSoundState({ disabled: ["click"] });
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "click",
		});
		expect(ss.soundPlayer?.stop).not.toHaveBeenCalled();
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});

	// HyperCard's `play` action effect (HyperCard.tsx) dispatches
	// ClassicySoundPlayInterrupt with whatever `sound` the authored/edited
	// action carries, including undefined for a cleared or hand-authored
	// action with no sound. Howler's `Howl.play()` called with no argument
	// plays the ENTIRE sprite sheet rather than a single sprite, so this guard
	// (action.sound must be truthy before either stop() or play() fires) is
	// what keeps a missing sound from being dangerous.
	it("does NOT stop or play when sound is undefined (would play the whole sprite sheet otherwise)", () => {
		const ss = makeSoundState();
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: undefined,
		});
		expect(ss.soundPlayer?.stop).not.toHaveBeenCalled();
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundPlayError
// ---------------------------------------------------------------------------

describe("ClassicySoundPlayError", () => {
	it("stops then plays the error sound", () => {
		const ss = makeSoundState();
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
			sound: "ClassicyAlertWildEep",
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalledOnce();
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertWildEep");
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundLoad
// ---------------------------------------------------------------------------

describe("ClassicySoundLoad", () => {
	it("updates soundPlayer when a pack is provided", () => {
		const ss = makeSoundState();
		const original = ss.soundPlayer;
		const next = reduce(ss, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: {
				id: "new",
				name: "New",
				src: ["new.mp3"],
				sprite: { ding: [0, 200] },
			},
		});
		// ClassicySoundLoad calls createSoundPlayer → new MockHowl — the returned
		// player is a different instance from the one we put in the test state.
		expect(next.soundPlayer).not.toBe(original);
	});

	it("updates disabled list when disabled array is provided", () => {
		const ss = makeSoundState();
		const next = reduce(ss, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			disabled: ["click", "drag"],
		});
		expect(next.disabled).toEqual(["click", "drag"]);
	});

	it("keeps existing soundPlayer when pack is not provided", () => {
		const ss = makeSoundState();
		const original = ss.soundPlayer;
		const next = reduce(ss, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
		});
		expect(next.soundPlayer).toBe(original);
	});

	it("keeps existing disabled when disabled is not provided", () => {
		const ss = makeSoundState({ disabled: ["beep"] });
		const next = reduce(ss, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
		});
		expect(next.disabled).toEqual(["beep"]);
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundSet
// ---------------------------------------------------------------------------

describe("ClassicySoundSet", () => {
	it("sets soundPlayer to provided value", () => {
		const ss = makeSoundState();
		const newPlayer = makePlayer();
		const next = reduce(ss, {
			type: "ClassicySoundSet" as ClassicySoundActionTypes,
			soundPlayer: newPlayer,
		});
		expect(next.soundPlayer).toBe(newPlayer);
	});

	it("sets soundPlayer to null when soundPlayer is absent from action", () => {
		const ss = makeSoundState();
		const next = reduce(ss, {
			type: "ClassicySoundSet" as ClassicySoundActionTypes,
			// soundPlayer omitted → undefined → null via nullish coalescing
		});
		expect(next.soundPlayer).toBeNull();
	});
});

// ---------------------------------------------------------------------------
// ClassicyVolumeSet
// ---------------------------------------------------------------------------

describe("ClassicyVolumeSet", () => {
	it("updates volume in returned state", () => {
		const ss = makeSoundState({ volume: 100 });
		const next = reduce(ss, {
			type: "ClassicyVolumeSet" as ClassicySoundActionTypes,
			volume: 42,
		});
		expect(next.volume).toBe(42);
	});

	it("clamps to 0–100 and rounds to a whole percentage", () => {
		const set = (volume: number | undefined) =>
			reduce(makeSoundState({ volume: 50 }), {
				type: "ClassicyVolumeSet" as ClassicySoundActionTypes,
				volume,
			}).volume;
		expect(set(150)).toBe(100);
		expect(set(-5)).toBe(0);
		expect(set(33.6)).toBe(34);
		expect(set(Number.NaN)).toBe(50); // ignored
		expect(set(undefined)).toBe(50); // ignored
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundDisable
// ---------------------------------------------------------------------------

describe("ClassicySoundDisable", () => {
	it("replaces disabled list with provided array", () => {
		const ss = makeSoundState({ disabled: ["old"] });
		const next = reduce(ss, {
			type: "ClassicySoundDisable" as ClassicySoundActionTypes,
			disabled: ["click", "drag"],
		});
		expect(next.disabled).toEqual(["click", "drag"]);
	});

	it("wraps a single string in an array", () => {
		const ss = makeSoundState({ disabled: [] });
		const next = reduce(ss, {
			type: "ClassicySoundDisable" as ClassicySoundActionTypes,
			disabled: "click",
		});
		expect(next.disabled).toEqual(["click"]);
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundDisableOne
// ---------------------------------------------------------------------------

describe("ClassicySoundDisableOne", () => {
	it("adds a sound to the disabled list, deduplicating via Set", () => {
		const ss = makeSoundState({ disabled: ["beep"] });
		const next = reduce(ss, {
			type: "ClassicySoundDisableOne" as ClassicySoundActionTypes,
			disabled: "click",
		});
		expect(next.disabled).toEqual(["beep", "click"]);
	});

	it("does not duplicate when the sound is already disabled", () => {
		const ss = makeSoundState({ disabled: ["click"] });
		const next = reduce(ss, {
			type: "ClassicySoundDisableOne" as ClassicySoundActionTypes,
			disabled: "click",
		});
		expect(next.disabled).toEqual(["click"]);
	});

	it("is a no-op (returns same reference) when action.disabled is undefined", () => {
		const ss = makeSoundState({ disabled: ["beep"] });
		const next = reduce(ss, {
			type: "ClassicySoundDisableOne" as ClassicySoundActionTypes,
		});
		expect(next).toBe(ss);
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundEnableOne
// ---------------------------------------------------------------------------

describe("ClassicySoundEnableOne", () => {
	it("removes a sound from the disabled list", () => {
		const ss = makeSoundState({ disabled: ["beep", "click"] });
		const next = reduce(ss, {
			type: "ClassicySoundEnableOne" as ClassicySoundActionTypes,
			enabled: "click",
		});
		expect(next.disabled).toEqual(["beep"]);
	});

	it("is a no-op (returns same reference) when action.enabled is undefined", () => {
		const ss = makeSoundState({ disabled: ["beep"] });
		const next = reduce(ss, {
			type: "ClassicySoundEnableOne" as ClassicySoundActionTypes,
		});
		expect(next).toBe(ss);
	});
});

// ---------------------------------------------------------------------------
// Default / unhandled action
// ---------------------------------------------------------------------------

describe("Default (unhandled action)", () => {
	beforeEach(() => {
		vi.stubEnv("NODE_ENV", "development");
	});

	it("returns a copy of state for an unknown action type", () => {
		const ss = makeSoundState();
		const next = reduce(ss, {
			type: "ClassicySoundNonExistent" as ClassicySoundActionTypes,
		});
		expect(next).not.toBe(ss);
		expect(next.volume).toBe(ss.volume);
		expect(next.disabled).toEqual(ss.disabled);
	});

	it("emits console.warn in dev mode for an unknown action type", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		const ss = makeSoundState();
		reduce(ss, {
			type: "ClassicySoundNonExistent" as ClassicySoundActionTypes,
		});
		expect(warnSpy).toHaveBeenCalledWith(
			expect.stringContaining("Unhandled action type"),
			expect.objectContaining({ type: "ClassicySoundNonExistent" }),
		);
		warnSpy.mockRestore();
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundSetAlertSound / ClassicyAlertSound / PlayError fallback
// ---------------------------------------------------------------------------

describe("ClassicySoundSetAlertSound", () => {
	it("stores the alert sound in state", () => {
		const ss = makeSoundState();
		const next = reduce(ss, {
			type: "ClassicySoundSetAlertSound" as ClassicySoundActionTypes,
			sound: "ClassicyAlertQuack",
		});
		expect(next.alertSound).toBe("ClassicyAlertQuack");
	});
});

describe("ClassicyAlertSound", () => {
	it("plays the selected alert sound", () => {
		const ss = makeSoundState({ alertSound: "ClassicyAlertQuack" });
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertQuack");
	});

	it("falls back to Sosumi when no alert sound is set", () => {
		const ss = makeSoundState({ alertSound: undefined });
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertSosumi");
	});

	it("does not play a disabled alert sound", () => {
		const ss = makeSoundState({
			alertSound: "ClassicyAlertQuack",
			disabled: ["ClassicyAlertQuack"],
		});
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});
});

describe("ClassicySoundPlayError fallback", () => {
	it("plays the selected alert sound when no sound is given", () => {
		const ss = makeSoundState({ alertSound: "ClassicyAlertQuack" });
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertQuack");
	});

	it("still honors an explicit sound", () => {
		const ss = makeSoundState({ alertSound: "ClassicyAlertQuack" });
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
			sound: "ClassicyAlertBonk",
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertBonk");
	});
});

// ---------------------------------------------------------------------------
// ClassicySoundPlayInterrupt vs ClassicySoundPlay while sounding
// ---------------------------------------------------------------------------

describe("ClassicySoundPlayInterrupt vs ClassicySoundPlay while sounding", () => {
	it("plays even when another sound is already sounding", () => {
		const player = makePlayer();
		(player.playing as ReturnType<typeof vi.fn>).mockReturnValue(true);
		const ss = makeSoundState({ soundPlayer: player });
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "ClassicyBeep",
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyBeep");
	});

	it("is still suppressed when the sound is disabled", () => {
		const player = makePlayer();
		(player.playing as ReturnType<typeof vi.fn>).mockReturnValue(true);
		const ss = makeSoundState({
			soundPlayer: player,
			disabled: ["ClassicyBeep"],
		});
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "ClassicyBeep",
		});
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
	});
});

// ---------------------------------------------------------------------------
// Alert volume: ClassicySoundSetAlertVolume + per-alert gain
// ---------------------------------------------------------------------------

// A player whose play() hands back a Howler sound id, as the real one does.
function makePlayerReturningId(id: number) {
	const player = makePlayer();
	(player.play as ReturnType<typeof vi.fn>).mockReturnValue(id);
	return player;
}

describe("ClassicySoundSetAlertVolume", () => {
	it("stores a whole-number alert volume", () => {
		const next = reduce(makeSoundState(), {
			type: "ClassicySoundSetAlertVolume" as ClassicySoundActionTypes,
			alertVolume: 42,
		});
		expect(next.alertVolume).toBe(42);
	});

	it("clamps to 0–100 and rounds", () => {
		const set = (alertVolume: number) =>
			reduce(makeSoundState(), {
				type: "ClassicySoundSetAlertVolume" as ClassicySoundActionTypes,
				alertVolume,
			}).alertVolume;
		expect(set(150)).toBe(100);
		expect(set(-5)).toBe(0);
		expect(set(33.6)).toBe(34);
	});

	it("ignores a missing or non-finite level", () => {
		const ss = makeSoundState({ alertVolume: 60 });
		for (const alertVolume of [undefined, Number.NaN, Infinity]) {
			const next = reduce(ss, {
				type: "ClassicySoundSetAlertVolume" as ClassicySoundActionTypes,
				alertVolume,
			});
			expect(next).toBe(ss);
		}
	});
});

describe("alert volume scaling", () => {
	it("ClassicyAlertSound sets that sound's gain to system × alert volume", () => {
		const ss = makeSoundState({
			soundPlayer: makePlayerReturningId(7),
			volume: 80,
			alertVolume: 50,
		});
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.volume).toHaveBeenCalledWith(0.4, 7);
	});

	it("ClassicySoundPlayError scales the alert it plays the same way", () => {
		const ss = makeSoundState({
			soundPlayer: makePlayerReturningId(3),
			volume: 50,
			alertVolume: 20,
		});
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.volume).toHaveBeenCalledWith(0.1, 3);
	});

	it("treats an unset alert volume as 100% (alerts at system volume)", () => {
		const ss = makeSoundState({
			soundPlayer: makePlayerReturningId(9),
			volume: 60,
			alertVolume: undefined,
		});
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.volume).toHaveBeenCalledWith(0.6, 9);
	});

	it("leaves the gain alone when play() returns no sound id", () => {
		const ss = makeSoundState({ alertVolume: 50 });
		reduce(ss, {
			type: "ClassicyAlertSound" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.volume).not.toHaveBeenCalled();
	});

	it("does not touch the volume of ordinary interface sounds", () => {
		const ss = makeSoundState({
			soundPlayer: makePlayerReturningId(5),
			alertVolume: 10,
		});
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "ClassicyBeep",
		});
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyBeep",
		});
		expect(ss.soundPlayer?.volume).not.toHaveBeenCalled();
	});
});

// ---------------------------------------------------------------------------
// Sound packs: packId, sprites and the Platinum fallback player
// ---------------------------------------------------------------------------

const remotePack = {
	id: "remote",
	name: "Remote",
	src: ["https://cdn.example.com/remote.ogg"],
	sprite: { ClassicyBeep: [0, 100] as [number, number] },
};

const loadRemote = (ss: ClassicySoundState) =>
	reduce(ss, {
		type: "ClassicySoundLoad" as ClassicySoundActionTypes,
		pack: remotePack,
	});

describe("ClassicySoundLoad packs", () => {
	it("ClassicySoundLoad sets packId, sprites and a platinum fallback player for a non-platinum pack", () => {
		const next = loadRemote(makeSoundState({ packId: "other" }));
		expect(next.packId).toBe("remote");
		expect(next.sprites.has("ClassicyBeep")).toBe(true);
		expect(next.fallbackPlayer).toBeInstanceOf(MockHowl);
		const platinum = reduce(next, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: {
				id: "platinum",
				name: "Platinum",
				src: ["test.mp3"],
				sprite: { click: [0, 100] },
			},
		});
		expect(platinum.fallbackPlayer).toBeNull();
	});

	// A first visit boots on the default pack, then a seeded package switches
	// it: the default pack's player becomes the stand-in instead of being
	// unloaded mid-load (a spurious "Failed to load audio sprite") and fetched
	// again; switching back makes the stand-in the player.
	it("keeps the default pack's player as the stand-in when leaving it, and back", () => {
		const platinumPlayer = makePlayer();
		playerCache.set("platinum", platinumPlayer);
		const remote = loadRemote(makeSoundState({ soundPlayer: platinumPlayer }));
		expect(remote.fallbackPlayer).toBe(platinumPlayer);
		expect(platinumPlayer.unload).not.toHaveBeenCalled();
		const remotePlayer = remote.soundPlayer;
		const back = reduce(remote, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: {
				id: "platinum",
				name: "Platinum",
				src: ["test.mp3"],
				sprite: { click: [0, 100] },
			},
		});
		expect(back.soundPlayer).toBe(platinumPlayer);
		expect(back.fallbackPlayer).toBeNull();
		expect(remotePlayer?.unload).toHaveBeenCalledOnce();
		expect(platinumPlayer.unload).not.toHaveBeenCalled();
	});

	it("plays a sprite missing from the active pack on the fallback player", () => {
		const next = loadRemote(makeSoundState());
		reduce(next, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyWindowOpen",
		});
		expect(next.fallbackPlayer?.play).toHaveBeenCalledWith(
			"ClassicyWindowOpen",
		);
		expect(next.soundPlayer?.play).not.toHaveBeenCalled();
	});

	it("plays a sprite the active pack has on the active player", () => {
		const next = loadRemote(makeSoundState());
		reduce(next, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyBeep",
		});
		expect(next.soundPlayer?.play).toHaveBeenCalledWith("ClassicyBeep");
		expect(next.fallbackPlayer?.play).not.toHaveBeenCalled();
	});

	it("warns once about missing sprites on load", () => {
		const warn = vi.spyOn(ClassicyLog, "classicyLog");
		loadRemote(makeSoundState());
		const calls = warn.mock.calls.filter(
			(c) => c[0] === "warn" && String(c[2]).includes("missing sprites"),
		);
		expect(calls).toHaveLength(1);
		expect(calls[0][1]).toBe("ClassicySoundManager");
		warn.mockRestore();
	});

	it("unloads the previous player on reload", () => {
		const previous = makePlayer();
		playerCache.set("other", previous);
		loadRemote(makeSoundState({ soundPlayer: previous, packId: "other" }));
		expect(previous.unload).toHaveBeenCalledOnce();
	});
});

describe("a player Classicy unloads", () => {
	it("logs no load error for its cut-short load, and others still do", () => {
		const errors = vi.spyOn(ClassicyLog, "classicyLog");
		const first = loadRemote(makeSoundState({ packId: "other" }));
		const retiredOptions = howlOptions.at(-2);
		howlOptions.length = 0;
		const second = reduce(first, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: { ...remotePack, id: "remote-2" },
		});
		expect(first.soundPlayer?.unload).toHaveBeenCalledOnce();
		expect(second.soundPlayer).not.toBe(first.soundPlayer);
		errors.mockClear();
		retiredOptions?.onloaderror?.(1, "Decoding audio data failed.");
		expect(errors).not.toHaveBeenCalled();
		howlOptions[0]?.onloaderror?.(1, "Decoding audio data failed.");
		expect(errors).toHaveBeenCalledWith(
			"error",
			"ClassicySoundManager",
			"Failed to load audio sprite",
			expect.anything(),
		);
		errors.mockRestore();
	});
});

describe("ClassicySoundLoad without the default pack", () => {
	it("loading the reducer registers no sound pack", () => {
		expect(packsAtImport).toEqual([]);
	});

	it("a non-default pack gets no fallback player when the default pack is not registered", () => {
		resetClassicySoundPacks();
		howlSources.length = 0;
		const next = loadRemote(makeSoundState());
		expect(next.packId).toBe("remote");
		expect(next.fallbackPlayer).toBeNull();
		expect(howlSources).toEqual([remotePack.src]);
	});

	it("a sprite the pack lacks plays nothing, and does not throw", () => {
		resetClassicySoundPacks();
		const next = loadRemote(makeSoundState());
		for (const type of [
			"ClassicySoundPlay",
			"ClassicySoundPlayInterrupt",
			"ClassicySoundPlayError",
			"ClassicyAlertSound",
			"ClassicySoundStop",
		]) {
			expect(() =>
				reduce(next, {
					type: type as ClassicySoundActionTypes,
					sound: "ClassicyWindowOpen",
				}),
			).not.toThrow();
		}
		expect(next.soundPlayer?.play).not.toHaveBeenCalled();
	});

	it("the missing-sprites warning names the default pack only when it is registered", () => {
		const warn = vi.spyOn(ClassicyLog, "classicyLog");
		const missingSprites = () =>
			warn.mock.calls
				.filter(
					(c) => c[0] === "warn" && String(c[2]).includes("missing sprites"),
				)
				.map((c) => String(c[2]));
		loadRemote(makeSoundState());
		expect(missingSprites()).toEqual([
			`Sound pack is missing sprites; falling back to ${CLASSICY_DEFAULT_SOUND_PACK_ID}`,
		]);
		warn.mockClear();
		resetClassicySoundPacks();
		// A new provider: nothing built yet.
		playerCache.clear();
		loadRemote(makeSoundState());
		const silent = missingSprites();
		expect(silent).toHaveLength(1);
		expect(silent[0]).not.toContain("falling back");
		warn.mockRestore();
	});

	it("the default pack's own missing sprites do not claim a fallback", () => {
		const warn = vi.spyOn(ClassicyLog, "classicyLog");
		reduce(makeSoundState(), {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: {
				id: CLASSICY_DEFAULT_SOUND_PACK_ID,
				name: "Platinum",
				src: ["test.mp3"],
				sprite: { click: [0, 100] },
			},
		});
		const calls = warn.mock.calls.filter(
			(c) => c[0] === "warn" && String(c[2]).includes("missing sprites"),
		);
		expect(calls).toHaveLength(1);
		expect(String(calls[0][2])).not.toContain("falling back");
		warn.mockRestore();
	});
});

describe("loops that span the active and fallback players", () => {
	const stopPack = {
		id: "stop-only",
		name: "Stop only",
		src: ["https://cdn.example.com/stop.ogg"],
		sprite: { ClassicyWindowMoveStop: [0, 100] as [number, number] },
	};
	const movingPack = {
		id: "moving-only",
		name: "Moving only",
		src: ["https://cdn.example.com/moving.ogg"],
		sprite: {
			ClassicyWindowMoveMoving: [0, 100, true] as [number, number, boolean],
		},
	};
	const load = (pack: typeof stopPack | typeof movingPack) =>
		reduce(makeSoundState(), {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack,
		});

	it("a stop sprite on the active pack ends a loop playing on the fallback", () => {
		const ss = load(stopPack);
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyWindowMoveIdle",
		});
		expect(ss.fallbackPlayer?.play).toHaveBeenCalledWith(
			"ClassicyWindowMoveIdle",
		);
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "ClassicyWindowMoveStop",
		});
		expect(ss.fallbackPlayer?.stop).toHaveBeenCalled();
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyWindowMoveStop");
	});

	it("a stop sprite on the fallback ends a loop playing on the active pack", () => {
		const ss = load(movingPack);
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyWindowMoveMoving",
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith(
			"ClassicyWindowMoveMoving",
		);
		reduce(ss, {
			type: "ClassicySoundPlayInterrupt" as ClassicySoundActionTypes,
			sound: "ClassicyWindowMoveStop",
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalled();
		expect(ss.fallbackPlayer?.play).toHaveBeenCalledWith(
			"ClassicyWindowMoveStop",
		);
	});

	it("ClassicySoundStop stops both players", () => {
		const ss = load(stopPack);
		reduce(ss, {
			type: "ClassicySoundStop" as ClassicySoundActionTypes,
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalledOnce();
		expect(ss.fallbackPlayer?.stop).toHaveBeenCalledOnce();
	});

	it("an alert stops a loop on the other player", () => {
		const ss = load(movingPack);
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
			sound: "ClassicyAlertBonk",
		});
		expect(ss.soundPlayer?.stop).toHaveBeenCalled();
		expect(ss.fallbackPlayer?.play).toHaveBeenCalledWith("ClassicyAlertBonk");
	});

	it("a sprite is not replayed while the other player is playing", () => {
		const ss = load(stopPack);
		(ss.soundPlayer?.playing as ReturnType<typeof vi.fn>).mockReturnValue(true);
		reduce(ss, {
			type: "ClassicySoundPlay" as ClassicySoundActionTypes,
			sound: "ClassicyWindowMoveIdle",
		});
		expect(ss.fallbackPlayer?.play).not.toHaveBeenCalled();
	});
});

// ---------------------------------------------------------------------------
// Optional sprites (CLASSICY_OPTIONAL_SOUND_SPRITE_IDS): `ClassicyTrashEmpty`
// plays only from the pack that defines it (Windows 98's). Platinum's and
// System 7's packs lack it: under either, and under any pack falling back to
// Platinum's, it plays nothing, stops nothing and logs nothing.
// ---------------------------------------------------------------------------

describe("optional sprites", () => {
	const trashPack = {
		id: "trash",
		name: "Trash",
		src: ["https://cdn.example.com/trash.ogg"],
		sprite: {
			ClassicyBeep: [0, 100] as [number, number],
			ClassicyTrashEmpty: [200, 100] as [number, number],
		},
	};
	const load = (ss: ClassicySoundState, pack: typeof trashPack) =>
		reduce(ss, {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack,
		});
	const play = (ss: ClassicySoundState, type: string) =>
		reduce(ss, {
			type: type as ClassicySoundActionTypes,
			sound: "ClassicyTrashEmpty",
		});

	it("plays on the active pack that defines it", () => {
		const ss = load(makeSoundState(), trashPack);
		play(ss, "ClassicySoundPlayInterrupt");
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyTrashEmpty");
		expect(ss.fallbackPlayer?.play).not.toHaveBeenCalled();
	});

	it("never falls back to the default pack, and stops nothing", () => {
		const ss = loadRemote(makeSoundState());
		expect(ss.fallbackPlayer).not.toBeNull();
		for (const type of ["ClassicySoundPlay", "ClassicySoundPlayInterrupt"])
			play(ss, type);
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
		expect(ss.fallbackPlayer?.play).not.toHaveBeenCalled();
		expect(ss.soundPlayer?.stop).not.toHaveBeenCalled();
		expect(ss.fallbackPlayer?.stop).not.toHaveBeenCalled();
	});

	it("plays nothing and stops nothing under the default pack, which lacks it", () => {
		const ss = makeSoundState();
		play(ss, "ClassicySoundPlayInterrupt");
		expect(ss.soundPlayer?.play).not.toHaveBeenCalled();
		expect(ss.soundPlayer?.stop).not.toHaveBeenCalled();
	});

	it("is never reported missing when a pack lacks it", () => {
		const warn = vi.spyOn(ClassicyLog, "classicyLog");
		loadRemote(makeSoundState());
		const missing = warn.mock.calls
			.filter((c) => String(c[2]).includes("missing sprites"))
			.flatMap((c) => (c[3] as { missing: string[] }).missing);
		expect(missing.length).toBeGreaterThan(0);
		expect(missing).not.toContain("ClassicyTrashEmpty");
		warn.mockRestore();
	});

	it("lists its label while a pack defining it plays, and drops it after", () => {
		const start = makeSoundState();
		const trash = load(start, trashPack);
		expect(trash.labels).toEqual([
			{
				id: "ClassicyTrashEmpty",
				group: "System",
				label: "Empty Trash",
				description: "",
			},
		]);
		expect(load(trash, trashPack).labels).toEqual(trash.labels);
		const back = loadRemote(trash);
		expect(back.labels).toEqual([]);
		// A pack defining none keeps the labels it had: the same array.
		expect(loadRemote(start).labels).toBe(start.labels);
		expect(loadRemote(back).labels).toBe(back.labels);
	});
});

// ---------------------------------------------------------------------------
// Alert types (`alertTypeSounds`): an alert box's opening sound carries its
// type, and a pack may give each type its own sprite (Windows 98: Chord for
// Asterisk, Exclamation and Critical Stop, Ding for the plain beep).
// ---------------------------------------------------------------------------

describe("ClassicySoundPlayError with an alert type", () => {
	const typedPack = {
		id: "typed",
		name: "Typed",
		src: ["https://cdn.example.com/typed.ogg"],
		sprite: {
			ClassicyAlertDing: [0, 100] as [number, number],
			ClassicyAlertChord: [200, 100] as [number, number],
			ClassicyAlertTada: [400, 100] as [number, number],
		},
		alerts: [
			{ value: "ClassicyAlertDing", label: "Ding" },
			{ value: "ClassicyAlertTada", label: "Tada" },
		],
		defaultAlert: "ClassicyAlertDing",
		alertTypeSounds: {
			stop: "ClassicyAlertChord",
			caution: "ClassicyAlertGone",
		},
	};
	const typed = (alertSound?: string) => {
		registerClassicySoundPack(typedPack);
		return reduce(makeSoundState({ alertSound }), {
			type: "ClassicySoundLoad" as ClassicySoundActionTypes,
			pack: typedPack,
		});
	};
	const error = (
		ss: ClassicySoundState,
		alertType?: "note" | "caution" | "stop",
	) =>
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
			alertType,
		});

	it("plays the pack's sound for the type while no choice is stored", () => {
		const ss = typed();
		error(ss, "stop");
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertChord");
	});

	it("plays the default alert for a type the pack gives no sound, or none", () => {
		const ss = typed();
		error(ss, "note");
		error(ss);
		expect(
			(ss.soundPlayer?.play as ReturnType<typeof vi.fn>).mock.calls,
		).toEqual([["ClassicyAlertDing"], ["ClassicyAlertDing"]]);
	});

	it("plays the default alert when the type names a sprite the pack lacks", () => {
		const ss = typed();
		error(ss, "caution");
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertDing");
	});

	it("plays a stored choice the pack offers for every type", () => {
		const ss = typed("ClassicyAlertTada");
		error(ss, "stop");
		error(ss);
		expect(
			(ss.soundPlayer?.play as ReturnType<typeof vi.fn>).mock.calls,
		).toEqual([["ClassicyAlertTada"], ["ClassicyAlertTada"]]);
	});

	it("an explicit sound still wins over the type", () => {
		const ss = typed();
		reduce(ss, {
			type: "ClassicySoundPlayError" as ClassicySoundActionTypes,
			sound: "ClassicyAlertTada",
			alertType: "stop",
		});
		expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertTada");
	});

	it("changes nothing under a pack with no alertTypeSounds (Platinum's)", () => {
		for (const alertType of [undefined, "note", "caution", "stop"] as const) {
			const ss = makeSoundState();
			error(ss, alertType);
			expect(ss.soundPlayer?.play).toHaveBeenCalledWith("ClassicyAlertSosumi");
		}
	});
});
