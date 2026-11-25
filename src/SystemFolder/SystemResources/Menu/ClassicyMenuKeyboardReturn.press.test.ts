// `keepClassicyKeyboardOnPress`, the `mousedown` handler of the screen menu
// bar and the Control Strip: a press on their own elements moves no DOM
// focus (8.1 kept Note Pad's insertion point through a click on the clock
// and a Control Strip module held and let go), except on a menu title or
// item, whose menus hand the keyboard back when they close, and on a field,
// which a press must still be able to type into. A field is in neither
// surface's own tree today (an extension's and a module's controls are
// portaled in, and the handler leaves a portaled press alone), so the rule
// is pinned here, on the handler itself, for one a host or a later surface
// puts there.
import type { MouseEvent } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { keepClassicyKeyboardOnPress } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuKeyboardReturn.internal";

const root = document.createElement("nav");
const inRoot = (html: string): Element => {
	root.innerHTML = html;
	document.body.append(root);
	return root.querySelector("[data-pressed]") as Element;
};

/** Whether a press on `target`, heard by `root`'s handler, kept its default. */
const keepsDefault = (target: EventTarget, currentTarget: Element = root) => {
	let prevented = false;
	keepClassicyKeyboardOnPress({
		target,
		currentTarget,
		preventDefault: () => {
			prevented = true;
		},
	} as unknown as MouseEvent<HTMLElement>);
	return !prevented;
};

afterEach(() => {
	root.remove();
});

describe("keepClassicyKeyboardOnPress", () => {
	it.each([
		["the bar's empty stretch", '<ul data-pressed class="stretch"></ul>'],
		[
			"the clock",
			'<ul><li data-pressed data-classicy-part="clock">9:41</li></ul>',
		],
		["a button", "<div><button data-pressed>Panel</button></div>"],
		[
			"a contenteditable turned off",
			'<div data-pressed contenteditable="false">x</div>',
		],
	])("keeps the focus where it is for a press on %s", (_what, html) => {
		expect(keepsDefault(inRoot(html))).toBe(false);
	});

	it.each([
		[
			"a menu title",
			'<ul><li role="menuitem" tabindex="-1"><p data-pressed>Edit</p></li></ul>',
		],
		[
			"a checkable menu item",
			'<li data-pressed role="menuitemcheckbox">Grid</li>',
		],
		["a text field", '<div><input data-pressed aria-label="Find"></div>'],
		["a text area", "<textarea data-pressed></textarea>"],
		["a select", "<select data-pressed><option>1</option></select>"],
		[
			"a contenteditable",
			"<div contenteditable><span data-pressed>x</span></div>",
		],
	])("lets a press on %s take the focus", (_what, html) => {
		expect(keepsDefault(inRoot(html))).toBe(true);
	});

	// React hands a portaled pop-up's events up its tree to the surface:
	// they are not its own, and keep their default.
	it("leaves a press outside its own elements alone", () => {
		inRoot("<ul></ul>");
		const popup = document.createElement("div");
		popup.innerHTML = "<button>Apply</button>";
		document.body.append(popup);
		try {
			expect(keepsDefault(popup.querySelector("button") as Element)).toBe(true);
		} finally {
			popup.remove();
		}
	});
});
