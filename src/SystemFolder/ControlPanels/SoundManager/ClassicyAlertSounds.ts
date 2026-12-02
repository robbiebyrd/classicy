import {
	CLASSICY_DEFAULT_SOUND_PACK_ID,
	type ClassicyAlertSoundOption,
	type ClassicyAlertSoundType,
	type ClassicySoundPack,
	getClassicySoundPack,
} from "./ClassicySoundPacks";

export type { ClassicyAlertSoundOption };

/**
 * @deprecated Platinum's default alert, kept for existing imports. The default
 * comes from the active sound pack: use `resolveClassicyAlertSound`.
 */
export const DEFAULT_ALERT_SOUND = "ClassicyAlertSosumi";

/**
 * @deprecated Platinum's seven alerts, kept for existing imports. The list
 * comes from the active sound pack: use `classicyPackAlerts`.
 */
export const CLASSICY_ALERT_SOUNDS: ClassicyAlertSoundOption[] = [
	{ value: "ClassicyAlertBonk", label: "Bonk" },
	{ value: "ClassicyAlertGrowl", label: "Growl" },
	{ value: "ClassicyAlertIndigo", label: "Indigo" },
	{ value: "ClassicyAlertQuack", label: "Quack" },
	{ value: "ClassicyAlertSosumi", label: "Sosumi" },
	{ value: "ClassicyAlertTabitha", label: "Tabitha" },
	{ value: "ClassicyAlertWildEep", label: "Wild Eep" },
];

// A pack that declares no `alerts` takes the default pack's, like its sprites.
const declaringPack = (
	pack: ClassicySoundPack,
): ClassicySoundPack | undefined => {
	if (pack.alerts !== undefined) return pack;
	if (pack.id === CLASSICY_DEFAULT_SOUND_PACK_ID) return undefined;
	return getClassicySoundPack(CLASSICY_DEFAULT_SOUND_PACK_ID);
};

/** The alerts the user may pick under `pack` (store-free). */
export const classicyPackAlerts = (
	pack: ClassicySoundPack | undefined,
): readonly ClassicyAlertSoundOption[] =>
	(pack && declaringPack(pack)?.alerts) || [];

/** `pack`'s default alert, or undefined when it has no alerts. */
export const classicyPackDefaultAlert = (
	pack: ClassicySoundPack | undefined,
): string | undefined => {
	const source = pack && declaringPack(pack);
	const alerts = source?.alerts ?? [];
	if (
		source?.defaultAlert &&
		alerts.some((a) => a.value === source.defaultAlert)
	)
		return source.defaultAlert;
	return alerts[0]?.value;
};

/**
 * The sound-manager action that plays a sound at the alert volume (system
 * volume × `Appearance.alertVolume`), silent while sound is muted: `true`,
 * the user's alert sound; a string, that sprite of the loaded packs. A
 * notification's sound plays this way, as System 7.5's Notification Manager
 * set its sound channel to the alert volume before playing (`NotificationMgr.c`
 * change `<SM5>`).
 */
export const classicyAlertVolumeSoundAction = (
	sound: true | string,
):
	| { type: "ClassicyAlertSound" }
	| {
			type: "ClassicySoundPlayError";
			sound: string;
	  } =>
	sound === true
		? { type: "ClassicyAlertSound" }
		: { type: "ClassicySoundPlayError", sound };

/**
 * The sprite `pack` plays for an alert of `alertType` while no stored choice
 * applies (`alertTypeSounds`), or undefined when it declares none for that
 * type or names a sprite it lacks. Only the pack's own: never the default
 * pack's.
 */
export const classicyPackAlertTypeSound = (
	pack: ClassicySoundPack | undefined,
	alertType: ClassicyAlertSoundType | undefined,
): string | undefined => {
	if (!pack || !alertType) return undefined;
	const sound = pack.alertTypeSounds?.[alertType];
	return sound && Object.hasOwn(pack.sprite, sound) ? sound : undefined;
};

/**
 * The alert to play: the stored choice when `pack` offers it, else the
 * sound `pack` gives alerts of `alertType` (`alertTypeSounds`), else the
 * pack's default; undefined when the pack has neither. Never rewrites the
 * stored choice. With no pack known (none loaded), the stored choice or
 * Platinum's default, as before packs declared alerts.
 */
export const resolveClassicyAlertSound = (
	pack: ClassicySoundPack | undefined,
	stored: string | undefined,
	alertType?: ClassicyAlertSoundType,
): string | undefined => {
	if (!pack) return stored ?? DEFAULT_ALERT_SOUND;
	const alerts = classicyPackAlerts(pack);
	if (stored && alerts.some((a) => a.value === stored)) return stored;
	return (
		classicyPackAlertTypeSound(pack, alertType) ??
		classicyPackDefaultAlert(pack)
	);
};
