import type { Check } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules } from "../emit/sheet.ts";
import { layOver } from "../models/fills.ts";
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
import { createImage, type Image, paste } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import { partReport } from "../report.ts";

const CHECKBOX: ElementRow = {
	part: "checkbox",
	forms: {
		off: -9503,
		offPressed: -9502,
		offDisabled: -9504,
		on: -9500,
		onPressed: -9499,
		onDisabled: -9501,
		mixed: -9497,
		mixedPressed: -9496,
		mixedDisabled: -9498,
	},
	unused: {},
};
/** The X that a check box shows for `mark="x"`. */
const ALTERNATE: ElementRow = {
	part: "checkbox.alternate",
	forms: { on: -9494, onPressed: -9493, onDisabled: -9495 },
	unused: {},
};
const RADIO: ElementRow = {
	part: "radio",
	forms: {
		off: -9491,
		offPressed: -9490,
		offDisabled: -9492,
		on: -9488,
		onPressed: -9487,
		onDisabled: -9489,
		mixed: -9485,
		mixedPressed: -9484,
		mixedDisabled: -9486,
	},
	unused: {},
};
const LITTLE_ARROWS: ElementRow = {
	part: "little-arrows",
	forms: {
		normal: -10047,
		disabled: -10048,
		pressedUp: -10046,
		pressedDown: -10045,
	},
	unused: {},
};
const DISCLOSURE: ElementRow = {
	part: "disclosure",
	forms: {
		closed: -10111,
		closedPressed: -10110,
		open: -10103,
		openPressed: -10102,
		closedInactive: -10112,
		openInactive: -10104,
		opening1: -10109,
		opening2: -10108,
		opening3: -10107,
		closing1: -10101,
		closing2: -10100,
		closing3: -10099,
		// Pointing left, which few schemes have. None looked at has turning frames
		// for it, and Kaleidoscope has no art for one that points up or down.
		leftClosed: -10095,
		leftClosedPressed: -10094,
		leftOpen: -10087,
		leftOpenPressed: -10086,
		leftClosedInactive: -10096,
		leftOpenInactive: -10088,
	},
	unused: {},
};

export const SMALL_CONTROL_ROWS: readonly ElementRow[] = [
	CHECKBOX,
	ALTERNATE,
	RADIO,
	LITTLE_ARROWS,
	DISCLOSURE,
];

type Forms = Record<string, Form | null>;

/** What takes the place of each form a scheme lacks, the nearest first. */
type Nearest = Readonly<Record<string, readonly string[]>>;

/** What a scheme has to have; without one of these a part is not converted. */
const NEEDED: readonly string[] = [];

/** A part's pictures, all of one size, and what the scheme lacks. */
interface Sprites {
	pictures: Record<string, Image>;
	size: { width: number; height: number };
	checks: Check[];
}

const lacks = (reason: string): Check => ({
	status: "approximate",
	differingPixels: 0,
	checkedSizes: [],
	reason,
});

/**
 * The pictures of the forms that `nearest` lists, or `null` when the scheme has
 * no art for one that nothing can take the place of. Each lies at the top left
 * of a box as large as the largest, so that a control keeps its size whatever
 * its state; `also` are forms that share the box.
 */
function spritesOf(
	forms: Forms,
	nearest: Nearest,
	also: readonly Image[] = [],
): Sprites | null {
	const found: [state: string, image: Image][] = [];
	const checks: Check[] = [];
	for (const [state, others] of Object.entries(nearest)) {
		const near = others.find((other) => forms[other]) ?? state;
		const { form, borrowed } = pickForm(forms, state, near);
		if (!form) return null;
		if (borrowed) checks.push(lacks(BORROWED_REASON(state, near)));
		found.push([state, form.image]);
	}
	const images = [...found.map(([, image]) => image), ...also];
	const size = {
		width: Math.max(...images.map(({ width }) => width)),
		height: Math.max(...images.map(({ height }) => height)),
	};
	return {
		pictures: Object.fromEntries(
			found.map(([state, image]) => [state, rowOf([image], size)]),
		),
		size,
		checks,
	};
}

/** Pictures side by side, each at the top left of a box of this size. */
function rowOf(
	images: readonly Image[],
	{ width, height }: Sprites["size"],
): Image {
	const row = createImage(width * images.length, height);
	for (const [i, image] of images.entries()) paste(row, image, width * i, 0);
	return row;
}

const NOTHING: Omit<Converted, "reports"> = {
	rules: { reset: "", scheme: "" },
	models: [],
	measurements: {},
};

/** Converts one part; the part keeps Platinum's look when `write` has no art. */
function convertSprites(
	source: SchemeSource,
	row: ElementRow,
	write: (forms: Forms) => {
		sprites: Sprites;
		reset: string[];
		scheme: string[];
	} | null,
): Converted {
	const { part } = row;
	const written = write(formsOf(source, row));
	const unused = unusedReports(source, row);
	if (!written)
		return {
			...NOTHING,
			reports: [
				{
					part,
					status: "not-converted",
					reason: "the scheme has no art for it",
				},
				...unused,
			],
		};
	const { pictures, checks } = written.sprites;
	const model: PartModel = {
		part,
		states: Object.keys(pictures),
		draw: (state) => pictures[state] ?? null,
	};
	return {
		...NOTHING,
		rules: { reset: written.reset.join(""), scheme: written.scheme.join("") },
		reports: [partReport(part, checks), ...unused],
		models: [model],
	};
}

/**
 * The sprite of a part at rest, which also sizes it. A sprite is drawn in whole
 * pixels of the scheme's on every screen, as the frames are.
 */
const restDeclarations = (picture: Image, art: ArtStore, name: string) => [
	...spriteDeclarations(picture, art, name),
	"image-rendering: pixelated",
];

/** The nearest forms of a control that is off, on or mixed. */
const ON_OFF_MIXED: Nearest = {
	off: NEEDED,
	offPressed: ["off"],
	offDisabled: ["off"],
	on: NEEDED,
	onPressed: ["on"],
	onDisabled: ["on"],
	mixed: ["off"],
	mixedPressed: ["mixed", "offPressed", "off"],
	mixedDisabled: ["mixed", "offDisabled", "off"],
};

/**
 * The border stays under the art, inside the art's size, and a long label beside
 * the control does not narrow it.
 */
const KEEP_BORDER = [...KEEP_BOX, "box-sizing: border-box", "flex-shrink: 0"];

const CHECKED = ":is(:checked, .checked)";
const CHECKBOX_PRESSED = ":active:not(:disabled)";
const CHECKBOX_DISABLED = ":is(:disabled, .disabled)";

const convertCheckbox = (source: SchemeSource, scope: string, art: ArtStore) =>
	convertSprites(source, CHECKBOX, (forms) => {
		const sprites = spritesOf(forms, ON_OFF_MIXED);
		if (!sprites) return null;
		const box = "input.classicyCheckbox";
		const { pictures } = sprites;
		const state = (selector: string, name: string) =>
			rule(
				scope,
				box + selector,
				spriteDeclarations(pictures[name], art, `checkbox-${name}`, {
					size: false,
				}),
			);
		return {
			sprites,
			reset: [
				rule(scope, box, KEEP_BORDER),
				// Platinum's mark. The scheme's art holds its own.
				rule(scope, ".classicyCheckbox::after", ["content: none"]),
			],
			scheme: [
				rule(scope, box, restDeclarations(pictures.off, art, "checkbox-off")),
				state(CHECKBOX_PRESSED, "offPressed"),
				state(CHECKBOX_DISABLED, "offDisabled"),
				state(CHECKED, "on"),
				state(CHECKED + CHECKBOX_PRESSED, "onPressed"),
				state(CHECKED + CHECKBOX_DISABLED, "onDisabled"),
				// Mixed whether or not it is also checked.
				state(".mixed", "mixed"),
				state(`.mixed${CHECKBOX_PRESSED}`, "mixedPressed"),
				state(`.mixed${CHECKBOX_DISABLED}`, "mixedDisabled"),
			],
		};
	});

const convertAlternate = (source: SchemeSource, scope: string, art: ArtStore) =>
	convertSprites(source, ALTERNATE, (forms) => {
		const sprites = spritesOf(forms, {
			on: NEEDED,
			onPressed: ["on"],
			onDisabled: ["on"],
		});
		if (!sprites) return null;
		const { on, onPressed, onDisabled } = sprites.pictures;
		const box = `input.classicyCheckbox.classicyCheckboxX${CHECKED}:not(.mixed)`;
		const name = (state: string) => `checkbox-alternate-${state}`;
		return {
			sprites,
			// The scheme may have no plain check box, whose reset would do.
			reset: [
				rule(scope, box, KEEP_BORDER),
				rule(scope, `${box}::after`, ["content: none"]),
			],
			scheme: [
				rule(scope, box, restDeclarations(on, art, name("on"))),
				rule(
					scope,
					box + CHECKBOX_PRESSED,
					spriteDeclarations(onPressed, art, name("onPressed"), {
						size: false,
					}),
				),
				rule(
					scope,
					box + CHECKBOX_DISABLED,
					spriteDeclarations(onDisabled, art, name("onDisabled"), {
						size: false,
					}),
				),
			],
		};
	});

const convertRadio = (source: SchemeSource, scope: string, art: ArtStore) =>
	convertSprites(source, RADIO, (forms) => {
		const sprites = spritesOf(forms, ON_OFF_MIXED);
		if (!sprites) return null;
		const { pictures } = sprites;
		// The input inside is what is clicked, and is clear until it is checked.
		const wrapper = ".classicyRadioInputWrapper";
		const mixed = ":has(.classicyRadioInput.mixed)";
		const pressed = ":active:not(.disabled)";
		const state = (selector: string, name: string) =>
			rule(
				scope,
				wrapper + selector,
				spriteDeclarations(pictures[name], art, `radio-${name}`, {
					size: false,
				}),
			);
		return {
			sprites,
			reset: [
				rule(scope, wrapper, KEEP_BORDER),
				rule(scope, "input.classicyRadioInput", [
					"border-color: transparent",
					"background: none",
				]),
				// Platinum outlines the mark after a click too, which would lie on the
				// art. The keyboard's focus keeps its outline, as a check box's does.
				rule(scope, "input.classicyRadioInput:focus:not(:focus-visible)", [
					"outline: none",
				]),
			],
			scheme: [
				rule(scope, wrapper, restDeclarations(pictures.off, art, "radio-off")),
				state(pressed, "offPressed"),
				state(".disabled", "offDisabled"),
				state(".checked", "on"),
				state(`.checked${pressed}`, "onPressed"),
				state(".checked.disabled", "onDisabled"),
				state(mixed, "mixed"),
				state(mixed + pressed, "mixedPressed"),
				state(`${mixed}.disabled`, "mixedDisabled"),
			],
		};
	});

const convertLittleArrows = (
	source: SchemeSource,
	scope: string,
	art: ArtStore,
) =>
	convertSprites(source, LITTLE_ARROWS, (forms) => {
		const sprites = spritesOf(forms, {
			normal: NEEDED,
			disabled: ["normal"],
			pressedUp: ["normal"],
			pressedDown: ["normal"],
		});
		if (!sprites) return null;
		const { pictures, size } = sprites;
		// A pressed picture may hold the pressed arrow alone, clear where the other
		// arrow is: it lies over the pair at rest.
		for (const name of ["pressedUp", "pressedDown"]) {
			const whole = rowOf([pictures.normal], size);
			layOver(whole, pictures[name], 0, 0);
			pictures[name] = whole;
		}
		const pair = ".classicyLittleArrows";
		const button = ".classicyLittleArrowsButton";
		const state = (selector: string, name: string) =>
			rule(
				scope,
				pair + selector,
				spriteDeclarations(pictures[name], art, `little-arrows-${name}`, {
					size: false,
				}),
			);
		return {
			sprites,
			// The two buttons share the picture's height, which the core's smallest
			// size for each and Platinum's line between them would make taller.
			reset: [
				rule(scope, pair, ["border: 0", "box-shadow: none"]),
				rule(scope, `${pair} ${button}`, [
					"min-height: 0",
					"border: 0",
					"background: none",
					"box-shadow: none",
				]),
				rule(scope, `${pair} ${button} img`, ["visibility: hidden"]),
			],
			scheme: [
				rule(
					scope,
					pair,
					restDeclarations(pictures.normal, art, "little-arrows-normal"),
				),
				// The core stretches the pair to the field beside it.
				rule(scope, `.classicyLittleArrowsGroup > ${pair}`, [
					"align-self: center",
				]),
				state(`:has(${button}:first-child:active:not(:disabled))`, "pressedUp"),
				state(`:has(${button}Down:active:not(:disabled))`, "pressedDown"),
				state(".disabled", "disabled"),
			],
		};
	});

/** The room of the core's triangle, in pixels each way. */
const TRIANGLE_ROOM = 18;
/** Its height in the Finder's list, whose rows a taller one would stretch. */
const LIST_TRIANGLE_HEIGHT = 15;
/** How long a triangle takes to turn, an assumption of the design. */
const TURN_MS = 150;
const OPENING = ["opening1", "opening2", "opening3"];
/** From the closed triangle to the open one, as the opening frames go. */
const CLOSING = ["closing3", "closing2", "closing1"];

/** What a picture leaves of the triangle's room, half on each side. */
const sidesOf = (length: number, room: number) => {
	const rest = room - length;
	return [Math.floor(rest / 2), Math.ceil(rest / 2)];
};

/** The package's id, which the scope holds. */
const idOf = (scope: string): string =>
	scope.match(/\[data-classicy-appearance="([^"]*)"\]/)?.[1] ?? "";

/** What a triangle's states are called in the row, by where it points. */
const TRIANGLES = {
	Right: { closed: "closed", open: "open" },
	Left: { closed: "leftClosed", open: "leftOpen" },
} as const;

const convertDisclosure = (
	source: SchemeSource,
	scope: string,
	art: ArtStore,
) =>
	convertSprites(source, DISCLOSURE, (forms) => {
		const imagesOf = (names: readonly string[]) =>
			names.flatMap((name) => forms[name]?.image ?? []);
		const steps = imagesOf([...OPENING, ...CLOSING]);
		const all = OPENING.length + CLOSING.length;
		const turns = steps.length === all;
		const right = spritesOf(
			forms,
			{
				closed: NEEDED,
				closedPressed: ["closed"],
				open: NEEDED,
				openPressed: ["open"],
				closedInactive: ["closed"],
				openInactive: ["open"],
			},
			turns ? steps : [],
		);
		if (!right) return null;
		if (steps.length > 0 && !turns)
			right.checks.push(
				lacks(
					`${steps.length} of the ${all} turning frames; the triangle does not turn`,
				),
			);
		// Without this art a triangle that points left stays Platinum's.
		const left = spritesOf(forms, {
			leftClosed: NEEDED,
			leftClosedPressed: ["leftClosed"],
			// Both point down when they are open.
			leftOpen: ["open"],
			leftOpenPressed: ["leftOpen", "openPressed", "open"],
			leftClosedInactive: ["leftClosed"],
			leftOpenInactive: ["leftOpen", "openInactive", "open"],
		});

		const turn = `--${idOf(scope)}-triangle-turn`;
		const reset: string[] = [];
		const scheme = turns
			? [
					`@property ${turn} { syntax: "<integer>"; inherits: false; initial-value: 0 }\n`,
				]
			: [];
		/** Writes the rules of the triangles that point one way when closed. */
		const write = (
			direction: keyof typeof TRIANGLES,
			{ pictures, size }: Sprites,
			turns: boolean,
		) => {
			const names = TRIANGLES[direction];
			const triangle = `svg.classicyTriangle.classicyTriangle${direction}`;
			const [closed, open] = [`${triangle}Closed`, `${triangle}Open`];
			const both = (before: string, after = "") =>
				[closed, open].map((each) => `${before}${each}${after}`).join(", ");
			const [top, bottom] = sidesOf(size.height, TRIANGLE_ROOM);
			const [before, beyond] = sidesOf(size.width, TRIANGLE_ROOM);
			const [above, below] = sidesOf(size.height, LIST_TRIANGLE_HEIGHT);

			const picture = (name: string) =>
				spriteDeclarations(pictures[name], art, `disclosure-${name}`, {
					size: false,
				});
			/**
			 * The triangle at rest. One that turns has a sheet: the closed triangle,
			 * the frames, the open triangle. The step shown is a registered
			 * property's, for a transition runs only when the class changes, and an
			 * animation would run when a triangle is first drawn too.
			 */
			const atRest = (name: string, frames: string[], step: number) => {
				if (!turns) return [...picture(name), "transition: none"];
				const sheet = rowOf(
					[pictures[names.closed], ...imagesOf(frames), pictures[names.open]],
					size,
				);
				return [
					...spriteDeclarations(sheet, art, `disclosure-${name}-turn`, {
						size: false,
					}),
					`${turn}: ${step}`,
					`transition: ${turn} ${TURN_MS}ms steps(${frames.length + 2}, jump-none)`,
					`background-position-x: calc(var(${turn}) * -${size.width}px)`,
				];
			};
			const pressed = (within: string) => [
				rule(scope, `${within}:active ${closed}`, [
					...picture(`${names.closed}Pressed`),
					"background-position-x: 0",
				]),
				rule(scope, `${within}:active ${open}`, [
					...picture(`${names.open}Pressed`),
					"background-position-x: 0",
				]),
			];
			const inactive = (triangle: string, name: string) =>
				rule(scope, `.classicyWindowContentsDimmed ${triangle}`, [
					...picture(name),
					"background-position-x: 0",
					"transition: none",
				]);
			reset.push(rule(scope, both("", " > *"), ["visibility: hidden"]));
			scheme.push(
				rule(scope, both(""), [
					`width: ${size.width}px`,
					`height: ${size.height}px`,
					`margin: ${top}px ${beyond}px ${bottom}px calc(${before}px - var(--disclosure-triangle-offset))`,
					// The core turns its one drawing; the scheme has a picture for each.
					"transform: none",
					"image-rendering: pixelated",
				]),
				rule(scope, both(".classicyFileBrowserViewTableDisclosure "), [
					`margin: ${above}px ${beyond}px ${below}px ${before}px`,
				]),
				rule(scope, closed, atRest(names.closed, CLOSING, 0)),
				rule(scope, open, atRest(names.open, OPENING, OPENING.length + 1)),
				...pressed(".classicyDisclosureHeader"),
				...pressed(".classicyFileBrowserViewTableDisclosureTriangle"),
				inactive(closed, `${names.closed}Inactive`),
				inactive(open, `${names.open}Inactive`),
			);
		};
		write("Right", right, turns);
		if (left) write("Left", left, false);
		return {
			sprites: {
				pictures: { ...right.pictures, ...left?.pictures },
				size: right.size,
				checks: [...right.checks, ...(left?.checks ?? [])],
			},
			reset,
			scheme,
		};
	});

/**
 * The scheme's small controls, each drawn as sprites. One that fails does not
 * stop the others.
 */
export const convertSmallControls: ConvertPart = async (source, scope, art) => {
	const parts = [
		[CHECKBOX, convertCheckbox],
		[ALTERNATE, convertAlternate],
		[RADIO, convertRadio],
		[LITTLE_ARROWS, convertLittleArrows],
		[DISCLOSURE, convertDisclosure],
	] as const;
	const converted: Converted[] = [];
	for (const [{ part }, convert] of parts)
		converted.push(await guarded([part], () => convert(source, scope, art)));
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: converted.flatMap(({ reports }) => reports),
		models: converted.flatMap(({ models }) => models),
		measurements: {},
	};
};
