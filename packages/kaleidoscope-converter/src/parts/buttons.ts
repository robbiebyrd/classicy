import {
	composeBevelButton,
	composeButton,
	loadOwnedKaleidoscopeScheme,
	type OwnedTheme,
	type PixelBuffer,
} from "@khawkins98/scriptoscope";
import {
	type Check,
	checkDrawn,
	tryCompose,
	uncheckedReason,
} from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	rule,
	sliceDeclarations,
	textColor,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	fitNineSlice,
	type NineSlice,
	type SliceCorner,
	sliceCells,
	sliceFromRecord,
} from "../models/slice.ts";
import {
	type Converted,
	type ConvertPart,
	type ElementRow,
	type Form,
	formsOf,
	guarded,
	type PartModel,
	unusedReports,
} from "../parts.ts";
import {
	createImage,
	crop,
	equalImages,
	type Image,
	paste,
} from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { type PartReport, partReport } from "../report.ts";
import { shownLevel } from "../screenColors.ts";
import { withSwappedIds } from "../swapIds.ts";

const PUSH: ElementRow = {
	part: "button.push",
	forms: { normal: -10239, pressed: -10238, disabled: -10240 },
	unused: {},
};
const RING: ElementRow = {
	part: "button.default-ring",
	forms: { normal: -10231, disabled: -10232 },
	unused: {},
};
/**
 * A bevel button. Few schemes have the mixed forms, and the core marks a mixed
 * button in one way alone: pressed it stays mixed, and disabled it is disabled.
 */
const BEVEL_SMALL: ElementRow = {
	part: "bevel-button.small",
	forms: {
		off: -10175,
		offPressed: -10174,
		offDisabled: -10176,
		on: -10172,
		onPressed: -10171,
		onDisabled: -10173,
		mixed: -10169,
	},
	unused: { mixedPressed: -10168, mixedDisabled: -10170 },
};
const BEVEL_NORMAL: ElementRow = {
	part: "bevel-button.normal",
	forms: {
		off: -10166,
		offPressed: -10165,
		offDisabled: -10167,
		on: -10163,
		onPressed: -10162,
		onDisabled: -10164,
		mixed: -10160,
	},
	unused: { mixedPressed: -10159, mixedDisabled: -10161 },
};
const BEVEL_LARGE: ElementRow = {
	part: "bevel-button.large",
	forms: {
		off: -10157,
		offPressed: -10156,
		offDisabled: -10158,
		on: -10154,
		onPressed: -10153,
		onDisabled: -10155,
		mixed: -10151,
	},
	unused: { mixedPressed: -10150, mixedDisabled: -10152 },
};

/** The buttons of the part table, in its order. */
export const BUTTON_ROWS: readonly ElementRow[] = [
	PUSH,
	RING,
	BEVEL_SMALL,
	BEVEL_NORMAL,
	BEVEL_LARGE,
];

const NO_ART = "the scheme has no art for it";

type Size = readonly [width: number, height: number];
/** The size a part is fitted at, the same one wider, then the same one taller. */
type FitSizes = readonly [Size, Size, Size];

const PUSH_FIT: FitSizes = [
	[80, 20],
	[121, 20],
	[80, 33],
];
const PUSH_CHECK: readonly Size[] = [[97, 27]];
const BEVEL_FIT: FitSizes = [
	[60, 24],
	[97, 24],
	[60, 41],
];
const BEVEL_CHECK: readonly Size[] = [[83, 33]];
/** And at the size of the core's square button, which holds a large picture. */
const LARGE_CHECK: readonly Size[] = [...BEVEL_CHECK, [48, 48]];

/** The form that stands in for a missing one, which may be missing as well. */
const NEAREST: Readonly<Record<string, string>> = {
	pressed: "normal",
	disabled: "normal",
	offPressed: "off",
	offDisabled: "off",
	// On looks pushed in, as pressed does.
	on: "offPressed",
	onPressed: "on",
	onDisabled: "on",
};

/** A form that most schemes lack: the part is drawn without it. */
const OPTIONAL = "mixed";

/** A form's art as the page is to draw it. */
interface Fitted {
	slice: NineSlice;
	/** `null` when there is no drawing to check it against. */
	check: Check | null;
}

/** A state of a part, by the art that draws it. */
interface State extends Fitted {
	form: Form;
	/** The form the art is of: the state's own, or the nearest there is. */
	from: string;
}

type Compose = (size: Size) => Promise<Image | null>;

/** A part whose every state has art, or why it is not converted. */
type States = Map<string, State> | string;

const drawing = (run: () => Promise<PixelBuffer | null>) =>
	tryCompose(async () => {
		const drawn = await run();
		if (!drawn) throw new Error("the scheme has no art for the state");
		return drawn;
	});

/**
 * Fits a nine-slice to Scriptoscope's drawings of a form, and checks how
 * `draw` draws it at sizes it was not fitted at. `fallback` is the slice when
 * there are no drawings, or when no nine-slice draws them.
 */
async function fitForm(
	fallback: NineSlice,
	compose: Compose,
	fit: FitSizes,
	checked: readonly Size[],
	draw = drawNineSlice,
): Promise<Fitted> {
	const [a, wider, taller, ...references] = await Promise.all(
		[...fit, ...checked].map(compose),
	);
	const slice =
		(a && wider && taller && fitNineSlice(a, wider, taller)) ?? fallback;
	const check = checkDrawn(
		(width, height) => draw(slice, width, height),
		(width, height) =>
			references[checked.findIndex(([w, h]) => w === width && h === height)],
		checked,
	);
	return { slice, check };
}

/** The slice of a form's art by its own record. */
const recorded = ({ image, element }: Form) =>
	sliceFromRecord(image, element.slice ?? null);

/**
 * Every state of a part, a missing form drawn by the nearest, but for a missing
 * mixed form, which is left out. A string says why the part cannot be
 * converted: the first of its forms is the one all the others fall back to.
 */
async function statesOf(
	source: SchemeSource,
	row: ElementRow,
	fit: (name: string, form: Form) => Promise<Fitted>,
): Promise<States> {
	const forms = formsOf(source, row);
	const [first] = Object.keys(row.forms);
	if (!forms[first])
		return Object.values(forms).some((form) => form)
			? `the scheme has no ${first} art for it`
			: NO_ART;

	const fitted = new Map<string, State>();
	for (const [from, form] of Object.entries(forms))
		if (form) fitted.set(from, { ...(await fit(from, form)), form, from });
	const nearest = (name: string): State =>
		fitted.get(name) ?? nearest(NEAREST[name]);
	return new Map(
		Object.keys(forms)
			.filter((name) => name !== OPTIONAL || fitted.has(name))
			.map((name) => [name, nearest(name)]),
	);
}

/**
 * Approximate when a form is borrowed or a drawing differs, else unchecked when
 * a form had no drawing to be checked against.
 */
function reportOf(part: string, states: Map<string, State>): PartReport {
	const checks: Check[] = [];
	for (const [name, { check, from }] of states) {
		if (from !== name)
			checks.push({
				status: "approximate",
				differingPixels: 0,
				checkedSizes: [],
				reason: BORROWED_REASON(name, from),
			});
		else if (check) checks.push(check);
	}
	const report = partReport(part, checks);
	const unchecked = [...states.values()].some(({ check }) => !check);
	return report.status === "exact" && unchecked
		? {
				part,
				status: "unchecked",
				reason: uncheckedReason([...states.values()].map(({ form }) => form)),
			}
		: report;
}

/** The part keeps Platinum's look. */
const notConverted = (part: string, reason: string): Converted => ({
	rules: { reset: "", scheme: "" },
	reports: [{ part, status: "not-converted", reason }],
	models: [],
	measurements: {},
});

/**
 * The color of a label on a form that names no text color. The rule is the one
 * Scriptoscope has for a bevel button: it goes by how light one pixel of the
 * art is, the one that the record gives for the face, else one left of the
 * text, else one inside the corner. A push button takes the same rule here:
 * Scriptoscope draws none whose form names no color.
 */
function labelColor({ image, element }: Form, disabled: boolean): string {
	const { width, height } = image;
	const { bgAnchor, bgPattern, slice, textAnchor } = element;
	const pixelAt = (x: number, y: number) =>
		crop(image, { x, y, w: 1, h: 1 }).data;
	const corner =
		slice?.corner ?? Math.max(2, Math.floor((Math.min(width, height) - 3) / 2));
	const inside = (at: number, length: number) =>
		Math.max(0, Math.min(length - 1, at));
	const face = !bgPattern && bgAnchor ? pixelAt(...bgAnchor) : null;
	const [red = 0, green = 0, blue = 0] = face?.[3]
		? face
		: textAnchor
			? pixelAt(inside(textAnchor[0] - 3, width), inside(textAnchor[1], height))
			: pixelAt(corner, corner);
	// Scriptoscope's rule is for its own, lighter colors.
	const light =
		0.299 * shownLevel(red) +
		0.587 * shownLevel(green) +
		0.114 * shownLevel(blue);
	const dark = light < 128;
	if (disabled) return dark ? "#b0b0b0" : "#707070";
	return dark ? "#ffffff" : "#000000";
}

/**
 * The declarations that draw a state: its art, and the color of its text,
 * which is never left to Platinum: its color is made for its own face.
 */
function stateDeclarations(
	{ part }: ElementRow,
	state: string,
	{ slice, form, from }: State,
	art: ArtStore,
): string[] {
	const disabled = /disabled$/i.test(state);
	return [
		...sliceDeclarations(slice, art, `${part.replace(".", "-")}-${from}`),
		`color: ${textColor(form) ?? labelColor(form, disabled)}`,
	];
}

/** What a button holds keeps its own smoothing: only the art is pixelated. */
const contentsRule = (scope: string, button: string) =>
	rule(scope, `${button} > *`, ["image-rendering: auto"]);

const modelOf = (
	{ part }: ElementRow,
	states: Map<string, State>,
	draw: PartModel["draw"] = (state, width, height) => {
		const drawn = states.get(state);
		return drawn ? drawNineSlice(drawn.slice, width, height) : null;
	},
): PartModel => ({ part, states: [...states.keys()], draw });

/**
 * How far the ring reaches out of the button on each side, which is the room
 * Scriptoscope's drawings have around a button once a scheme has a ring.
 */
const RING_ROOM = 4;

/** A push button's drawing at a size, with the ring's room around it. */
const composePush = (
	source: SchemeSource,
	state: string,
	[minWidth, height]: Size,
	isDefault: boolean,
) =>
	drawing(() =>
		composeButton(source.owned, {
			minWidth,
			height,
			default: isDefault,
			pressed: state === "pressed",
			disabled: state === "disabled",
		}),
	);

/** The button's face out of a drawing with room around it. */
function faceOf(composed: Image | null, [w, h]: Size): Image | null {
	if (!composed) return null;
	const x = (composed.width - w) / 2;
	const y = (composed.height - h) / 2;
	return crop(composed, { x, y, w, h });
}

/** What `ringed` has and `plain` has not; the pixels they share are clear. */
function addedBy(ringed: Image, plain: Image): Image {
	const added = createImage(ringed.width, ringed.height);
	for (let y = 0; y < ringed.height; y++)
		for (let x = 0; x < ringed.width; x++) {
			const at = { x, y, w: 1, h: 1 };
			const pixel = crop(ringed, at);
			if (!equalImages(pixel, crop(plain, at))) layOver(added, pixel, x, y);
		}
	return added;
}

const CORNERS: readonly (readonly [SliceCorner, place: string])[] = [
	["top-left", "0 0"],
	["top-right", "100% 0"],
	["bottom-left", "0 100%"],
	["bottom-right", "100% 100%"],
];

/**
 * Draws a ring as `ringDeclarations` has the page draw it: a clear pixel in a
 * corner stays clear, where a plain nine-slice shows the edge's tiles.
 */
function drawRing(slice: NineSlice, width: number, height: number): Image {
	const drawn = drawNineSlice(slice, width, height);
	const { corners } = sliceCells(slice);
	for (const [name] of CORNERS) {
		const corner = corners[name];
		paste(
			drawn,
			corner,
			name.endsWith("left") ? 0 : width - corner.width,
			name.startsWith("top") ? 0 : height - corner.height,
		);
	}
	return drawn;
}

/**
 * The declarations of a ring's nine-slice. A ring can be dotted, and the tiles
 * of its edges run on under the corners: a mask cuts them there. It takes the
 * corners as they are drawn, and all that lies between two of them. A mask cuts
 * an element's contents as well, and a ring has none.
 */
function ringDeclarations(
	slice: NineSlice,
	art: ArtStore,
	name: string,
): string[] {
	const { corners } = sliceCells(slice);
	const { top, right, bottom, left } = slice.insets;
	const opaque = "linear-gradient(black, black)";
	const mask = [
		...CORNERS.filter(([corner]) => {
			const { width, height } = corners[corner];
			return width > 0 && height > 0;
		}).map(
			([corner, place]) =>
				`${art.add(`${name}-${corner}`, corners[corner])} ${place} no-repeat`,
		),
		`${opaque} ${left}px 0 / calc(100% - ${left + right}px) 100% no-repeat`,
		`${opaque} 0 ${top}px / 100% calc(100% - ${top + bottom}px) no-repeat`,
	];
	return [...sliceDeclarations(slice, art, name), `mask: ${mask.join(", ")}`];
}

/**
 * The ring's box, around the button's. An absolute box is placed inside its
 * parent's border, and the button has Platinum's, so the margin goes out by it.
 */
const ringBox = (room: number) => [
	'content: ""',
	"position: absolute",
	`inset: ${room === 0 ? "0" : `-${room}px`}`,
	"margin: calc(var(--window-border-size) * -1)",
	"pointer-events: none",
];
/**
 * Platinum's ring, enabled and dimmed, without the bevel it is one shadow with:
 * for a scheme that has a button and no ring. buttons.test.ts holds these to
 * the inherited sheet.
 */
const PLATINUM_RINGS = [
	"0 0 0 var(--window-border-size) var(--color-system-04), var(--window-border-size) var(--window-border-size) 0 var(--window-border-size) var(--package-color-gray-ramp-step7, var(--color-system-05)), 0 0 0 var(--control-frame-width) var(--color-system-02), 0 0 0 var(--button-default-ring) var(--color-black)",
	"0 0 0 var(--window-border-size) color-mix(in srgb, var(--color-system-03), var(--color-system-04)), 0 0 0 var(--control-frame-width) color-mix(in srgb, var(--color-system-03), var(--color-system-04)), 0 0 0 var(--button-default-ring) color-mix(in srgb, var(--color-system-04) 19%, var(--color-system-05))",
] as const;

const RING_SELECTOR = ".classicyButton.default::before";
const DIMMED_RING_SELECTOR = ".classicyButton.default:disabled::before";

function convertPush(scope: string, art: ArtStore, states: States): Converted {
	if (typeof states === "string") return notConverted(PUSH.part, states);
	const selectors: Record<string, string> = {
		normal: "button.classicyButton",
		pressed:
			".classicyButton:active:not(:disabled), .classicyButton.pressed, .classicyButton.classicyButtonKeyActive",
		disabled: ".classicyButton:disabled",
	};
	return {
		rules: {
			reset:
				rule(scope, ".classicyButton", [...KEEP_BOX]) +
				// Platinum grays each element inside a dimmed button by itself.
				rule(scope, ".classicyButton:disabled *", ["color: inherit"]),
			scheme:
				[...states]
					.map(([name, state]) =>
						rule(
							scope,
							selectors[name],
							stateDeclarations(PUSH, name, state, art),
						),
					)
					.join("") + contentsRule(scope, "button.classicyButton"),
		},
		reports: [reportOf(PUSH.part, states)],
		models: [modelOf(PUSH, states)],
		measurements: {},
	};
}

async function convertRing(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	push: States,
): Promise<Converted> {
	// Platinum's button draws its own ring.
	if (typeof push === "string")
		return notConverted(
			RING.part,
			"the scheme has no art for the button inside it",
		);
	// The file dialog's default button is absolute, and stays so: this rule is in
	// a later layer than the core's.
	const anchor = rule(
		scope,
		".classicyButton.default:not(.classicyNavDialogDefault)",
		["position: relative"],
	);
	const rings = await statesOf(source, RING, (name, form) =>
		fitForm(
			// The ring has no middle: the button shows there.
			{ ...recorded(form), center: "none" },
			async (size) => {
				const [ringed, plain] = await Promise.all([
					composePush(source, name, size, true),
					composePush(source, name, size, false),
				]);
				return ringed && plain && addedBy(ringed, plain);
			},
			PUSH_FIT,
			PUSH_CHECK,
			(slice, width, height) =>
				drawRing(slice, width + 2 * RING_ROOM, height + 2 * RING_ROOM),
		),
	);
	if (typeof rings === "string") {
		const [ring, dimmed] = PLATINUM_RINGS;
		return {
			...notConverted(RING.part, rings),
			rules: {
				reset: "",
				scheme:
					anchor +
					rule(scope, RING_SELECTOR, [
						...ringBox(0),
						"border-radius: var(--window-padding-size)",
						`box-shadow: ${ring}`,
					]) +
					rule(scope, DIMMED_RING_SELECTOR, [`box-shadow: ${dimmed}`]),
			},
		};
	}

	const declarationsOf = (name: string) => {
		const { slice, from } = rings.get(name) as State;
		return ringDeclarations(slice, art, `button-default-ring-${from}`);
	};
	return {
		rules: {
			reset: "",
			scheme:
				anchor +
				rule(scope, RING_SELECTOR, [
					...ringBox(RING_ROOM),
					...declarationsOf("normal"),
				]) +
				rule(scope, DIMMED_RING_SELECTOR, declarationsOf("disabled")),
		},
		reports: [reportOf(RING.part, rings)],
		// The size is the ring's, and the button is drawn inside it.
		models: [
			modelOf(RING, rings, (name, width, height) => {
				const [ring, button] = [rings.get(name), push.get(name)];
				const [across, down] = [width - 2 * RING_ROOM, height - 2 * RING_ROOM];
				if (!ring || !button || across <= 0 || down <= 0) return null;
				const drawn = createImage(width, height);
				const face = drawNineSlice(button.slice, across, down);
				layOver(drawn, face, RING_ROOM, RING_ROOM);
				layOver(drawn, drawRing(ring.slice, width, height), 0, 0);
				return drawn;
			}),
		],
		measurements: {},
	};
}

/** The push button and the ring around a default one. */
const convertPushButton: ConvertPart = async (source, scope, art) => {
	const states = await statesOf(source, PUSH, (name, form) =>
		fitForm(
			recorded(form),
			async (size) =>
				faceOf(await composePush(source, name, size, false), size),
			PUSH_FIT,
			PUSH_CHECK,
		),
	);
	return joined([
		convertPush(scope, art, states),
		await guarded([RING.part], () => convertRing(source, scope, art, states)),
	]);
};

/** Platinum's selector: the buttons left out are drawn by rules of their own. */
const BEVEL =
	"button.classicyBevelButton:not(.classicyHelpButton, .classicyApplicationSwitcherButton, .classicyControlStripModule)";
const SMALL_CLASS = ".classicyBevelButtonBevelSmall";
const LARGE_CLASS = ".classicyBevelButtonBevelLarge";

const BEVELS: readonly {
	row: ElementRow;
	button: string;
	/** The set `composeBevelButton` draws it as: it has these two. */
	drawnAs: ElementRow;
	checked: readonly Size[];
}[] = [
	{
		row: BEVEL_SMALL,
		button: `${BEVEL}${SMALL_CLASS}`,
		drawnAs: BEVEL_SMALL,
		checked: BEVEL_CHECK,
	},
	{
		row: BEVEL_NORMAL,
		button: `${BEVEL}:not(${SMALL_CLASS}, ${LARGE_CLASS})`,
		drawnAs: BEVEL_NORMAL,
		checked: BEVEL_CHECK,
	},
	{
		row: BEVEL_LARGE,
		button: `${BEVEL}${LARGE_CLASS}`,
		drawnAs: BEVEL_NORMAL,
		checked: LARGE_CHECK,
	},
];

/**
 * What Scriptoscope draws the states of a bevel button from. It has no option for
 * the large set or the mixed state, so it is given a scheme with that art in the
 * place of the normal buttons' or of one that is on. It draws every form by the
 * same rules: the set only picks the art, whatever the button's size.
 *
 * A scheme can be large, so each of the two is loaded once, when it is wanted.
 */
function themesOf(
	{ owned, fork }: SchemeSource,
	{ forms }: ElementRow,
	drawnAs: ElementRow,
) {
	const mixed = [[forms[OPTIONAL], drawnAs.forms.on]] as const;
	const others = Object.keys(forms)
		.filter((name) => name !== OPTIONAL)
		.map((name) => [forms[name], drawnAs.forms[name]] as const);
	const loaded = new Map<typeof others | typeof mixed, OwnedTheme>();
	return {
		async of(name: string): Promise<OwnedTheme> {
			const pairs = name === OPTIONAL ? mixed : others;
			if (pairs.every(([id, place]) => id === place)) return owned;
			const theme =
				loaded.get(pairs) ??
				(await loadOwnedKaleidoscopeScheme(withSwappedIds(fork, pairs)));
			loaded.set(pairs, theme);
			return theme;
		},
		dispose() {
			for (const theme of loaded.values()) theme.dispose();
		},
	};
}

async function convertBevel(
	source: SchemeSource,
	scope: string,
	art: ArtStore,
	{ row, button, drawnAs, checked }: (typeof BEVELS)[number],
): Promise<Converted> {
	const themes = themesOf(source, row, drawnAs);
	const states = await statesOf(source, row, async (name, form) => {
		const theme = await themes.of(name);
		return fitForm(
			recorded(form),
			([minWidth, height]) =>
				drawing(() =>
					composeBevelButton(theme, {
						minWidth,
						height,
						small: drawnAs === BEVEL_SMALL,
						on: name.startsWith("on") || name === OPTIONAL,
						pressed: name.endsWith("Pressed"),
						disabled: name.endsWith("Disabled"),
					}),
				),
			BEVEL_FIT,
			checked,
		);
	}).finally(themes.dispose);
	if (typeof states === "string") return notConverted(row.part, states);
	// In this order a dimmed button that is on is drawn as dimmed, and one that is
	// on and mixed as mixed. Without mixed art, a mixed button takes that of one
	// that is on.
	const mixed = states.has(OPTIONAL);
	const selectors: Record<string, string> = {
		off: button,
		offPressed: `${button}.pressed`,
		on: mixed ? `${button}.checked` : `${button}.checked, ${button}.mixed`,
		onPressed: `${button}.checked.pressed`,
		...(mixed ? { mixed: `${button}.mixed` } : {}),
		offDisabled: `${button}.disabled`,
		onDisabled: `${button}.checked.disabled`,
	};
	return {
		rules: {
			reset: rule(scope, button, [...KEEP_BOX]),
			scheme:
				Object.entries(selectors)
					.map(([name, selector]) =>
						rule(
							scope,
							selector,
							stateDeclarations(row, name, states.get(name) as State, art),
						),
					)
					.join("") + contentsRule(scope, button),
		},
		reports: [reportOf(row.part, states)],
		models: [modelOf(row, states)],
		measurements: {},
	};
}

const joined = (parts: Converted[]): Converted => ({
	rules: mergeRules(parts.map(({ rules }) => rules)),
	reports: parts.flatMap(({ reports }) => reports),
	models: parts.flatMap(({ models }) => models),
	measurements: {},
});

/**
 * The scheme's push buttons, the ring around a default one, and its bevel
 * buttons. A part that fails does not stop the others.
 */
export const convertButtons: ConvertPart = async (source, scope, art) => {
	const converted = [
		await guarded([PUSH.part, RING.part], () =>
			convertPushButton(source, scope, art),
		),
	];
	for (const bevel of BEVELS)
		converted.push(
			await guarded([bevel.row.part], () =>
				convertBevel(source, scope, art, bevel),
			),
		);
	const { reports, ...rest } = joined(converted);
	return {
		...rest,
		reports: [
			...reports,
			...BUTTON_ROWS.flatMap((row) => unusedReports(source, row)),
		],
	};
};
