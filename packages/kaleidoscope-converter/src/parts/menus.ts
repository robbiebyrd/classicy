import { UNCHECKED_REASON } from "../check.ts";
import {
	BORROWED_REASON,
	KEEP_BOX,
	pickForm,
	rule,
	sliceDeclarations,
	spriteDeclarations,
} from "../emit/controlCss.ts";
import { type ArtStore, mergeRules, type Rules } from "../emit/sheet.ts";
import { BODY_PATTERN_REASON, faceOf } from "../models/face.ts";
import { layOver } from "../models/fills.ts";
import {
	drawNineSlice,
	type NineSlice,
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
} from "../parts.ts";
import { createImage, crop, type Image, paste } from "../pixels.ts";
import type { SchemeSource } from "../read.ts";
import type { PartReport } from "../report.ts";
import { colorOf, contrast, faceColor, LEGIBLE } from "./tabsAndLists.ts";

const MENU_BAR: ElementRow = {
	part: "menu-bar",
	forms: {
		background: -12240,
		item: -12239,
		selected: -12238,
		grip: -12231,
		gripPressed: -12230,
	},
	unused: {},
};
const MENU: ElementRow = {
	part: "menu",
	forms: { background: -12237, selected: -12236, divider: -12235 },
	unused: {},
};
const SOLO_MENU: ElementRow = {
	part: "menu.solo",
	forms: { background: -12234, selected: -12233, divider: -12232 },
	unused: {},
};
const POPUP_MENU: ElementRow = {
	part: "popup-menu",
	forms: {
		text: -8207,
		textPressed: -8206,
		textDisabled: -8208,
		arrow: -8204,
		arrowPressed: -8203,
		arrowDisabled: -8205,
		only: -8201,
		onlyPressed: -8200,
		onlyDisabled: -8202,
		glyph: -8198,
		glyphPressed: -8197,
		glyphInactive: -8199,
		smallGlyph: -8195,
		smallGlyphPressed: -8194,
		smallGlyphInactive: -8196,
	},
	unused: {},
};

/** The menus of the part table. Scriptoscope draws none of them. */
export const MENU_ROWS: readonly ElementRow[] = [
	MENU_BAR,
	MENU,
	SOLO_MENU,
	POPUP_MENU,
];

type Forms = Record<string, Form | null>;

const sliceOf = (form: Form): NineSlice =>
	sliceFromRecord(faceOf(form), form.element.slice ?? null);

/** The ids, first and last, where Kaleidoscope 1 kept a part's art. */
const OLD_ART: Record<string, readonly (readonly [number, number])[]> = {
	[MENU_BAR.part]: [[-12288, -12288]],
	// The highlights, one for each of its colors, and the menus' colors.
	[MENU.part]: [[-12287, -12247]],
	[SOLO_MENU.part]: [[-12287, -12247]],
	[POPUP_MENU.part]: [[-8224, -8214]],
};

/** Whether the scheme has Kaleidoscope 1's art of a part. */
const hasOldArt = (source: SchemeSource, part: string): boolean =>
	// Not `source.element`: what a part asks for there counts as converted.
	Object.values(source.loaded.manifest.chromeElements).some(
		({ sourceCicnId: id }) =>
			id !== undefined &&
			OLD_ART[part].some(([first, last]) => id >= first && id <= last),
	);

const listed = (names: readonly string[]): string =>
	names.length > 1
		? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
		: (names[0] ?? "");

/**
 * The bar's text color, which the clock has. Schemes point at the titles' own
 * element for the color of the titles, and some at no text in the bar's, so
 * that the clock was drawn in the bar's color. The titles' color is used where
 * the bar's does not show on the bar and theirs shows better. Not everywhere:
 * the art behind a title can have another color than the bar.
 */
function barTextColor(background: Form, item: Form | null): string[] {
	const ground = faceColor(background);
	const showing = (form: Form | null) => {
		const text = form?.element.colorSamples?.text?.displayRgb;
		return ground && text ? contrast(text, ground) : 1;
	};
	const own = showing(background);
	return ground && own < LEGIBLE && showing(item) > own
		? colorOf(item, ground)
		: colorOf(background);
}

/** A list of selectors: every one of `parts` with every one of `ends`. */
const each = (parts: readonly string[], ends: readonly string[]): string =>
	parts.flatMap((part) => ends.map((end) => `${part}${end}`)).join(", ");

const CLEAR_PSEUDO = ["content: none"];
/** `image-rendering` is inherited, and a menu holds icons. */
const SMOOTH = ["image-rendering: auto"];

/** The rules of one part, written under the scope. */
class PartRules {
	readonly rules: Rules = { reset: "", scheme: "" };
	readonly #scope: string;

	constructor(scope: string) {
		this.#scope = scope;
	}

	reset(selector: string, declarations: readonly string[]): void {
		this.rules.reset += rule(this.#scope, selector, [...declarations]);
	}

	scheme(selector: string, declarations: readonly string[]): void {
		this.rules.scheme += rule(this.#scope, selector, [...declarations]);
	}
}

/**
 * Picks a part's forms and cuts them, and keeps why the part is not the
 * scheme's drawing: which forms are missing, and the first that was borrowed or
 * has a body pattern.
 */
class Picker {
	reason: string | undefined;
	#missing: string | undefined;
	readonly #forms: Forms;

	constructor(forms: Forms) {
		this.#forms = forms;
	}

	/** Notes which of these forms the scheme lacks: they stay Platinum's. */
	need(wanted: readonly string[], old: boolean): void {
		const missing = wanted.filter((name) => !this.#forms[name]);
		if (missing.length > 0)
			this.#missing = old
				? `only Kaleidoscope 1 art for the ${listed(missing)}; Platinum's is kept`
				: `no ${listed(missing)} art; Platinum's is kept`;
	}

	pick(wanted: string, nearest: string): Form | null {
		const { form, borrowed } = pickForm(this.#forms, wanted, nearest);
		if (borrowed) this.reason ??= BORROWED_REASON(wanted, nearest);
		return form;
	}

	slice(form: Form): NineSlice {
		if (form.element.bodyPattern) this.reason ??= BODY_PATTERN_REASON;
		return sliceOf(form);
	}

	report(part: string): PartReport {
		const reason = [this.#missing, this.reason]
			.filter((each) => each !== undefined)
			.join("; also, ");
		return reason === ""
			? { part, status: "unchecked", reason: UNCHECKED_REASON }
			: { part, status: "approximate", reason };
	}
}

/** A model that has one picture for each state, `null` where there is none. */
function modelOf(
	part: string,
	draws: Record<string, ((width: number, height: number) => Image) | null>,
): PartModel {
	const states = Object.entries(draws).filter(([, draw]) => draw);
	return {
		part,
		states: states.map(([state]) => state),
		draw: (state, width, height) =>
			(Object.hasOwn(draws, state) && draws[state]?.(width, height)) || null,
	};
}

const drawForm = (form: Form | null) =>
	form &&
	((width: number, height: number) =>
		drawNineSlice(sliceOf(form), width, height));

/**
 * Lays a sprite over the middle of a picture, as the page centers one: a middle
 * between two pixels is the later one.
 */
function layCentered(target: Image, sprite: Image): void {
	layOver(
		target,
		sprite,
		Math.round((target.width - sprite.width) / 2),
		Math.round((target.height - sprite.height) / 2),
	);
}

const drawSprite = (form: Form | null) =>
	form &&
	((width: number, height: number) => {
		const drawn = createImage(width, height);
		layCentered(drawn, form.image);
		return drawn;
	});

const notConverted = (part: string, old: boolean): Converted => ({
	rules: { reset: "", scheme: "" },
	reports: [
		{
			part,
			status: "not-converted",
			reason: old
				? "the scheme has only Kaleidoscope 1 art for it, which is not converted"
				: "the scheme has no art for it",
		},
	],
	models: [],
	measurements: {},
});

const hasNone = (forms: Forms) => Object.values(forms).every((form) => !form);

const BAR = "ul.classicyDesktopMenu";
/** The bar's titles: a title with balloon help stands in an anchor. */
const TITLES = [
	".classicyDesktopMenu > li.classicyMenuItem",
	".classicyDesktopMenu > .classicyMenuItemBalloonAnchor > li.classicyMenuItem",
];
const GRIP = ".classicyDesktopMenuAppSwitcherGrip";

function convertMenuBar(
	forms: Forms,
	old: boolean,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = MENU_BAR;
	if (hasNone(forms)) return notConverted(part, old);
	const picker = new Picker(forms);
	picker.need(["background", "item", "selected", "grip"], old);
	const css = new PartRules(scope);
	const { background, selected, grip } = forms;
	const item =
		forms.item?.image.data.some((value, i) => i % 4 === 3 && value > 0) === true
			? forms.item
			: null;
	const draw = (
		selector: string,
		form: Form,
		name: string,
		color = colorOf(form),
	) =>
		css.scheme(selector, [
			...sliceDeclarations(picker.slice(form), art, `menu-bar-${name}`),
			...color,
		]);

	if (background) {
		// Platinum's black bottom row is a border: without it the titles and the
		// grip, as the scheme's art for them, are as tall as the bar.
		css.reset(BAR, [...KEEP_BOX, "border-bottom-width: 0"]);
		// A pull-down still hangs over the bar's last row, as Platinum has it.
		css.reset(each(TITLES, [" > .classicyMenuWrapper > .classicySubMenu"]), [
			"margin-top: calc(var(--window-border-size) * -1)",
		]);
		draw(BAR, background, "background", barTextColor(background, forms.item));
	}
	if (item)
		// The clock is an item of the bar too, and no title.
		draw(each(TITLES, [":not(.open, .classicyDesktopMenuTime)"]), item, "item");
	if (selected) {
		const open = each(TITLES, [".open"]);
		css.reset(open, KEEP_BOX);
		draw(open, selected, "selected");
		const color = colorOf(selected);
		// Platinum gives a dimmed title that is open a white of its own.
		if (color.length > 0)
			css.scheme(each(TITLES, [".disabled.open > p"]), color);
	}
	// The Apple title's image keeps its whole pixels.
	css.scheme(`${BAR} img:not(.classicyDesktopMenuApple > p > img)`, SMOOTH);

	const gripPressed = grip && picker.pick("gripPressed", "grip");
	if (grip && gripPressed) {
		css.reset(GRIP, ["background: none"]);
		// The core stretches the grip to the bar's height.
		for (const [selector, { image }, name] of [
			[GRIP, grip, "grip"],
			[`${GRIP}.pressed`, gripPressed, "grip-pressed"],
		] as const)
			css.scheme(selector, [
				...spriteDeclarations(image, art, `menu-bar-${name}`, { size: false }),
				"background-position: center",
				"image-rendering: pixelated",
				`width: ${image.width}px`,
			]);
	}
	return {
		rules: css.rules,
		reports: [picker.report(part)],
		models: [
			modelOf(part, {
				background: drawForm(background),
				item: drawForm(item),
				selected: drawForm(selected),
				grip: drawSprite(grip),
				gripPressed: drawSprite(gripPressed),
			}),
		],
		measurements: {},
	};
}

/**
 * The art of the menus that hang from no title. Where the scheme has none for a
 * form, it is the other menus': beside them, Platinum's would stand out more.
 */
function soloForms(source: SchemeSource): { forms: Forms; borrowed: string[] } {
	const own = formsOf(source, SOLO_MENU);
	const menu = formsOf(source, MENU);
	return {
		forms: Object.fromEntries(
			Object.entries(own).map(([name, form]) => [name, form ?? menu[name]]),
		),
		borrowed: Object.keys(own).filter((name) => !own[name] && menu[name]),
	};
}

/** The lists that one set of menu art is drawn on. */
interface MenuLists {
	row: ElementRow;
	/** Those that Platinum frames with a shadow, on two pseudo-elements. */
	framed: readonly string[];
	/** The pop-up list, in the set that draws it. */
	popUp: readonly string[];
}

const PULL_DOWNS: MenuLists = {
	row: MENU,
	framed: [".classicySubMenu", ".classicyMenu"],
	popUp: [],
};
const SOLO_LISTS: MenuLists = {
	row: SOLO_MENU,
	framed: [".classicyContextMenu", ".classicyContextSubMenu"],
	popUp: [".classicyPopUpMenuList"],
};

const SELECTED_ITEMS = [
	" li.classicyMenuItem:not(.disabled).hover",
	" li.classicyMenuItem:not(.disabled).open",
];
/** The item the arrow keys walk to in a bevel button's menu. */
const WALKED_ITEM =
	".classicyBevelButtonPopup li.classicyMenuItem:focus-visible:not(.disabled)";
/** As Platinum has it: one item is highlighted, whichever moved last. */
const PLAIN_ITEMS = [
	".classicyBevelButtonPopup:hover:not(.focused) li.classicyMenuItem:not(.hover):not(.open):focus-visible",
	".classicyBevelButtonPopup.focused li.classicyMenuItem.hover:not(:focus-visible):not(.open)",
];
const POP_UP_ITEM =
	".classicyPopUpMenuListItem:not(.disabled, .classicyComboBoxNoMatches)";
/** Two classes, so that its color wins over the item's. */
const POP_UP_HIGHLIGHT =
	".classicyPopUpMenuListItem.classicyPopUpMenuListItemHighlight";
const DIVIDER = " hr.classicySeparator.classicySeparatorHorizontal";
const SHADOW = " ~ .classicyMenuScrollShadow";
const SCROLL_ARROW = " ~ .classicyPopUpMenuScrollArrow";

function convertLists(
	{ row: { part }, framed, popUp }: MenuLists,
	forms: Forms,
	old: boolean,
	scope: string,
	art: ArtStore,
	borrowed: readonly string[] = [],
): Converted {
	if (hasNone(forms)) return notConverted(part, old);
	const picker = new Picker(forms);
	picker.need(["background", "selected", "divider"], old);
	if (borrowed.length > 0)
		picker.reason = BORROWED_REASON(`solo ${listed(borrowed)}`, "menu");
	const css = new PartRules(scope);
	const { background, selected, divider } = forms;
	const lists = [...framed, ...popUp];
	const hasPopUp = popUp.length > 0;
	const slice = (form: Form, name: string) =>
		sliceDeclarations(
			picker.slice(form),
			art,
			`${part.replace(".", "-")}-${name}`,
		);

	if (background) {
		const color = colorOf(background);
		css.reset(lists.join(", "), KEEP_BOX);
		css.reset(each(framed, ["::before", "::after"]), CLEAR_PSEUDO);
		// A menu too long for the screen has its frame on a sibling over it.
		css.reset(each(framed, [SHADOW]), ["background: none", "box-shadow: none"]);
		css.reset(
			each(framed, [`${SHADOW}::before`, `${SHADOW}::after`]),
			CLEAR_PSEUDO,
		);
		css.reset(each(lists, [SCROLL_ARROW]), ["background-color: transparent"]);

		css.scheme(lists.join(", "), [
			...slice(background, "background"),
			...color,
		]);
		css.scheme(each(lists, [" img"]), SMOOTH);
		if (hasPopUp && color.length > 0) css.scheme(POP_UP_ITEM, color);
		// The arrow lies over a row of the list, which must not show through.
		const face = background.element.colorSamples?.background?.displayRgb;
		if (face)
			css.scheme(each(lists, [SCROLL_ARROW]), [
				`background-color: rgb(${face.join(" ")})`,
				...color,
			]);
	}
	if (selected) {
		const items = [
			each(framed, SELECTED_ITEMS),
			...(hasPopUp ? [WALKED_ITEM, POP_UP_HIGHLIGHT] : []),
		].join(", ");
		css.reset(items, KEEP_BOX);
		css.scheme(items, [...slice(selected, "selected"), ...colorOf(selected)]);
		if (hasPopUp)
			css.scheme(PLAIN_ITEMS.join(", "), [
				"background: none",
				"color: inherit",
			]);
	}
	if (divider)
		css.scheme(each(lists, [DIVIDER]), [
			"border: 0",
			`height: ${divider.image.height}px`,
			...slice(divider, "divider"),
		]);
	return {
		rules: css.rules,
		reports: [picker.report(part)],
		models: [
			modelOf(part, {
				background: drawForm(background),
				selected: drawForm(selected),
				divider: drawForm(divider),
			}),
		],
		measurements: {},
	};
}

const POPUP = ".classicyPopUpMenu";
const INDICATOR = ".classicyPopUpMenuIndicator";
const SMALL = ".classicyPopUpMenuSizeSmall";
const MINI = ".classicyPopUpMenuSizeMini";

/**
 * The indicator's width under Platinum's default theme, which a converted
 * package has: `--popup-arrow-width` (21) and its border.
 */
const ARROW_WIDTH = 22;

const POPUP_STATES = [
	{
		state: "normal",
		form: "",
		glyphForm: "",
		root: "",
		indicator: ` ${INDICATOR}`,
	},
	{
		state: "pressed",
		form: "Pressed",
		glyphForm: "Pressed",
		root: ".open",
		indicator: ` ${INDICATOR}.open`,
	},
	{
		state: "disabled",
		form: "Disabled",
		glyphForm: "Inactive",
		root: ".disabled",
		indicator: `.disabled ${INDICATOR}`,
	},
] as const;

/**
 * The text part without its right end, where the arrow part lies over it: the
 * arrow part's rounded corners show what is behind the button.
 */
function openEnd(slice: NineSlice): NineSlice {
	const { width, height } = slice.image;
	const image = createImage(width, height);
	const kept = { x: 0, y: 0, w: width - slice.insets.right, h: height };
	paste(image, crop(slice.image, kept), 0, 0);
	return { ...slice, image };
}

function convertPopUp(
	forms: Forms,
	old: boolean,
	scope: string,
	art: ArtStore,
): Converted {
	const { part } = POPUP_MENU;
	// One half of a button is no button.
	if (!forms.text || !forms.arrow) return notConverted(part, old);
	const picker = new Picker(forms);
	const css = new PartRules(scope);
	const draws: Parameters<typeof modelOf>[1] = {};

	css.reset(POPUP, KEEP_BOX);
	css.reset(INDICATOR, KEEP_BOX);
	css.reset(`${INDICATOR}.open::before`, CLEAR_PSEUDO);
	css.scheme(`${POPUP} img`, SMOOTH);

	const url = (glyph: Form, name: string) =>
		`${art.add(`popup-menu-${name}`, glyph.image)} center no-repeat`;
	/** The arrow part's declarations, with the glyph as the topmost layer. */
	const underGlyph = (
		arrow: Form,
		name: string,
		glyph: Form | null,
		glyphName: string,
	) => {
		const [background, ...rest] = sliceDeclarations(
			picker.slice(arrow),
			art,
			`popup-menu-${name}`,
		);
		if (!glyph) return [background, ...rest];
		const layers = background.slice("background: ".length);
		return [`background: ${url(glyph, glyphName)}, ${layers}`, ...rest];
	};
	const withGlyph = (drawn: Image, glyph: Form | null) => {
		if (glyph) layCentered(drawn, glyph.image);
		return drawn;
	};

	// The text part and the arrow part, at the sizes that show both.
	for (const { state, form, glyphForm, root, indicator } of POPUP_STATES) {
		const text = picker.pick(`text${form}`, "text") ?? forms.text;
		const arrow = picker.pick(`arrow${form}`, "arrow") ?? forms.arrow;
		const glyph = picker.pick(`glyph${glyphForm}`, "glyph");
		const smallGlyph =
			picker.pick(`smallGlyph${glyphForm}`, "smallGlyph") ??
			(picker.pick("smallGlyph", "glyph") && glyph);
		const only = forms.only
			? picker.pick(`only${form}`, "only")
			: picker.pick("only", "arrow") && arrow;
		const textSlice = openEnd(picker.slice(text));

		css.scheme(`${POPUP}${root}`, [
			...sliceDeclarations(textSlice, art, `popup-menu-text-${state}`),
			...colorOf(text),
		]);
		// The combo box draws its button with the same class, and is no pop-up.
		const plain = {
			normal: INDICATOR,
			pressed: `${INDICATOR}.open`,
			disabled: `${POPUP}${indicator}, ${INDICATOR}:disabled`,
		}[state];
		const arrowName = `arrow-${state}`;
		css.scheme(plain, underGlyph(arrow, arrowName, glyph, `glyph-${state}`));
		const smallName = `small-glyph-${state}`;
		css.scheme(
			`${SMALL}${indicator}`,
			underGlyph(arrow, arrowName, smallGlyph, smallName),
		);

		if (only)
			css.scheme(
				`${POPUP}${MINI}${root}`,
				sliceDeclarations(picker.slice(only), art, `popup-menu-only-${state}`),
			);
		css.scheme(`${MINI}${indicator}`, [
			`background: ${smallGlyph ? url(smallGlyph, smallName) : "none"}`,
			"background-origin: border-box",
			"image-rendering: pixelated",
		]);

		const drawParts =
			(over: Form | null) => (width: number, height: number) => {
				const drawn = drawNineSlice(textSlice, width, height);
				const side = drawNineSlice(sliceOf(arrow), ARROW_WIDTH, height);
				layOver(drawn, withGlyph(side, over), width - ARROW_WIDTH, 0);
				return drawn;
			};
		draws[state] = drawParts(glyph);
		draws[`small-${state}`] = drawParts(smallGlyph);
		draws[`mini-${state}`] =
			only &&
			((width, height) =>
				withGlyph(drawNineSlice(sliceOf(only), width, height), smallGlyph));
	}
	// The indicator stands inside the button's border, and its art beside the
	// text part's, which is laid on that border.
	const out = "calc(var(--window-border-size) * -1)";
	css.scheme(`${POPUP}:not(${MINI}) ${INDICATOR}`, [
		`margin: ${out} ${out} ${out} 0`,
	]);

	const bySize = ["", "small-", "mini-"].flatMap((size) =>
		POPUP_STATES.map(({ state }) => [
			`${size}${state}`,
			draws[`${size}${state}`],
		]),
	);
	return {
		rules: css.rules,
		reports: [picker.report(part)],
		models: [modelOf(part, Object.fromEntries(bySize))],
		measurements: {},
	};
}

/**
 * The menu bar, the menus and the pop-up button. A part the scheme has no art
 * for keeps Platinum's look; one that fails does not stop the others.
 */
export const convertMenus: ConvertPart = async (source, scope, art) => {
	type Convert = (forms: Forms, old: boolean) => Converted;
	const parts: [ElementRow, Convert][] = [
		[MENU_BAR, (forms, old) => convertMenuBar(forms, old, scope, art)],
		[MENU, (forms, old) => convertLists(PULL_DOWNS, forms, old, scope, art)],
		[
			SOLO_MENU,
			(_, old) => {
				const { forms, borrowed } = soloForms(source);
				return convertLists(SOLO_LISTS, forms, old, scope, art, borrowed);
			},
		],
		[POPUP_MENU, (forms, old) => convertPopUp(forms, old, scope, art)],
	];
	const converted: Converted[] = [];
	for (const [row, convert] of parts)
		converted.push(
			await guarded([row.part], () =>
				convert(formsOf(source, row), hasOldArt(source, row.part)),
			),
		);
	return {
		rules: mergeRules(converted.map(({ rules }) => rules)),
		reports: converted.flatMap(({ reports }) => reports),
		models: converted.flatMap(({ models }) => models),
		measurements: {},
	};
};
