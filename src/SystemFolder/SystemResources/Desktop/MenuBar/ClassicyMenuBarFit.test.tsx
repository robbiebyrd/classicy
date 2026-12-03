import path from "node:path";
import { act, render } from "@testing-library/react";
import * as sass from "sass";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import {
	CLASSICY_MENU_BAR_FIT_ATTRIBUTE,
	CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY,
	type ClassicyMenuBarFit,
	classicyMenuBarTitleCaps,
	fitClassicyMenuBar,
} from "@/SystemFolder/SystemResources/Desktop/MenuBar/useClassicyMenuBarFit.internal";
import { ClassicyMenu } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";

// The screen's menu bar on a narrow screen (Mac OS 8.5, W19): Graphing
// Calculator at 512 × 384 keeps its titles where the Finder draws them and
// drops the Application menu's name, its icon alone
// (`platinum-85-menu-bar-crowded-512x384.png`); Technote 1142 then has the
// titles condensed, then the long ones truncated. jsdom lays nothing out,
// so the bar's widths are stubbed per fit.

const bar = (
	widths: Record<ClassicyMenuBarFit, number>,
	room: number | (() => number),
) => {
	const nav = document.createElement("nav");
	const list = document.createElement("ul");
	list.className = "classicyDesktopMenu";
	nav.append(list);
	Object.defineProperty(list, "clientWidth", {
		get: () => (typeof room === "number" ? room : room()),
	});
	Object.defineProperty(list, "scrollWidth", {
		get: () =>
			widths[
				nav.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE) as ClassicyMenuBarFit
			],
	});
	return nav;
};

const WIDTHS = {
	full: 560,
	icon: 500,
	condensed: 470,
	clockless: 410,
	truncated: 380,
};

afterEach(() => document.body.replaceChildren());

describe("fitClassicyMenuBar", () => {
	it("keeps every title as drawn where they fit", () => {
		const nav = bar(WIDTHS, 640);
		expect(fitClassicyMenuBar(nav)).toBe("full");
		expect(nav.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE)).toBe("full");
	});

	it("drops the Application menu's name first, as 8.5 does at 512 × 384", () => {
		expect(fitClassicyMenuBar(bar(WIDTHS, 512))).toBe("icon");
	});

	it("then condenses the titles, then gives the clock's room, then truncates the long ones", () => {
		expect(fitClassicyMenuBar(bar(WIDTHS, 480))).toBe("condensed");
		expect(fitClassicyMenuBar(bar(WIDTHS, 450))).toBe("clockless");
		expect(fitClassicyMenuBar(bar(WIDTHS, 400))).toBe("truncated");
		expect(fitClassicyMenuBar(bar(WIDTHS, 300))).toBe("truncated");
	});

	it("goes back to the loosest fit once there is room again", () => {
		let room = 400;
		const nav = bar(WIDTHS, () => room);
		expect(fitClassicyMenuBar(nav)).toBe("truncated");
		room = 600;
		expect(fitClassicyMenuBar(nav)).toBe("full");
	});
});

describe("ClassicyDesktopMenuBar.scss on a narrow screen", () => {
	const css = sass
		.compile(
			path.resolve(
				process.cwd(),
				"src/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar.scss",
			),
			{ style: "expanded" },
		)
		.css.replace(/\s+/g, " ");

	it("never wraps or shrinks a title, so the bar stays one row", () => {
		expect(css).toContain(
			".classicyDesktopMenuBar .classicyDesktopMenu { flex-wrap: nowrap; }",
		);
		expect(css).toContain(
			".classicyDesktopMenuBar .classicyDesktopMenu > * { flex-shrink: 0; white-space: nowrap; }",
		);
	});

	it("hides the Application menu's name from the icon fit on, and condenses a pixel a glyph", () => {
		// The name's own span: the title the bar draws (its icon, then the
		// name in `.classicyDesktopMenuAppSwitcherName`), not a sizer.
		expect(css).toMatch(
			/\[data-classicy-menu-bar-fit=icon\], \[data-classicy-menu-bar-fit=condensed\], \[data-classicy-menu-bar-fit=clockless\], \[data-classicy-menu-bar-fit=truncated\]\) \.classicyDesktopMenuAppSwitcherName \{ display: none; \}/,
		);
		expect(css).toMatch(
			/\[data-classicy-menu-bar-fit=condensed\][^{]*> p \{ letter-spacing: calc\(var\(--window-border-size\) \* -1\); \}/,
		);
	});

	it("hides the clock from the clockless fit on", () => {
		expect(css).toMatch(
			/\.classicyDesktopMenuBar:is\(\[data-classicy-menu-bar-fit=clockless\], \[data-classicy-menu-bar-fit=truncated\]\) \.classicyDesktopMenu > \[data-classicy-part=clock\] \{ display: none; \}/,
		);
	});

	it("cuts a title at the hook's cap, its border box, with an ellipsis drawn in a block", () => {
		expect(css).toContain(
			".classicyDesktopMenuBar[data-classicy-menu-bar-fit=truncated] .classicyDesktopMenu [data-classicy-part=app] { box-sizing: border-box; max-width: var(--classicy-menu-bar-title-max-width, none); }",
		);
		expect(css).toContain(
			".classicyDesktopMenuBar[data-classicy-menu-bar-fit=truncated] .classicyDesktopMenu [data-classicy-part=app] > p { display: block; overflow: hidden; text-overflow: ellipsis; }",
		);
		// No title shrinks by flexing (the review's 1 px titles at 320 px).
		expect(css).not.toMatch(/flex-shrink: 1/);
	});
});

// Technote 1142's "long menu titles are truncated": the longest first, a
// short title not at all, and none below its first character and the
// ellipsis, so every menu stays readable and in reach (the review's
// finding: flex shrinking cut File, Edit and Format to 1 px at 320 px).
describe("classicyMenuBarTitleCaps", () => {
	const FLOORS = [27, 28, 27];

	it("leaves every title whole when nothing overflows", () => {
		expect(classicyMenuBarTitleCaps([31, 33, 52], FLOORS, 0)).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});

	it("cuts the longest title first and leaves the short ones whole", () => {
		expect(classicyMenuBarTitleCaps([31, 33, 52], FLOORS, 12)).toEqual([
			undefined,
			undefined,
			40,
		]);
	});

	it("cuts the long titles to one width, the largest that gives back enough", () => {
		// 52 → 32 and 33 → 32 give back 21.
		expect(classicyMenuBarTitleCaps([31, 33, 52], FLOORS, 21)).toEqual([
			undefined,
			32,
			32,
		]);
	});

	it("never cuts a title below its floor", () => {
		const caps = classicyMenuBarTitleCaps([31, 33, 52], FLOORS, 200);
		expect(caps).toEqual([27, 28, 27]);
		caps.forEach((cap, i) => {
			expect(cap ?? Number.POSITIVE_INFINITY).toBeGreaterThanOrEqual(FLOORS[i]);
		});
	});

	it("leaves a title already at its floor whole", () => {
		expect(classicyMenuBarTitleCaps([20, 60], [24, 27], 10)).toEqual([
			undefined,
			50,
		]);
	});
});

describe("fitClassicyMenuBar at the truncated fit", () => {
	it("sets each cut title's cap from its width and its floor", () => {
		let room = 300;
		const widths = [31, 33, 52];
		// At `truncated` the list is 380 wide less what the caps cut.
		const cutWidths = {
			...WIDTHS,
			get truncated() {
				const lis = nav.querySelectorAll<HTMLElement>("li");
				return [...lis].reduce((width, li, i) => {
					const cap = Number.parseFloat(
						li.style.getPropertyValue(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY),
					);
					return Number.isNaN(cap) ? width : width - (widths[i] - cap);
				}, WIDTHS.truncated);
			},
		};
		const nav = bar(cutWidths, () => room);
		const list = nav.querySelector(".classicyDesktopMenu") as HTMLElement;
		for (const [i, title] of ["File", "Edit", "Format"].entries()) {
			const li = document.createElement("li");
			li.setAttribute("data-classicy-part", "app");
			const p = document.createElement("p");
			p.textContent = title;
			li.append(p);
			li.getBoundingClientRect = () => ({ width: widths[i] }) as DOMRect;
			list.append(li);
		}
		document.body.append(nav);
		// jsdom lays nothing out: the stubbed list overflows by 80 at
		// `truncated` (380 in 300), and every floor is 0, so the three
		// titles are cut to the one width that gives back 80: 12. Then
		// nothing is left over, so no second pass cuts more.
		expect(fitClassicyMenuBar(nav)).toBe("truncated");
		const caps = Array.from(
			list.querySelectorAll<HTMLElement>("[data-classicy-part=app]"),
			(li) => li.style.getPropertyValue(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY),
		);
		expect(caps).toEqual(["12px", "12px", "12px"]);
		// The measuring span is gone again.
		expect(list.querySelector("[data-classicy-menu-bar-measure]")).toBeNull();
		// Back at a fit with room, the caps are taken off.
		room = 640;
		expect(fitClassicyMenuBar(nav)).toBe("full");
		expect(
			Array.from(list.querySelectorAll<HTMLElement>("li"), (li) =>
				li.style.getPropertyValue(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY),
			),
		).toEqual(["", "", ""]);
	});
});

// The bar itself (review finding 5): the hook is wired to the screen bar's
// <nav>, and it follows the room (review findings 3 and 4: also when the
// <nav> is drawn after a placement change).
describe("ClassicyDesktopMenuBar's fit", () => {
	let room = 640;
	const scrollWidths: Record<ClassicyMenuBarFit, number> = WIDTHS;
	let observers: { callback: () => void; disconnected: boolean }[] = [];
	let reads = 0;

	beforeEach(() => {
		room = 640;
		reads = 0;
		observers = [];
		act(() => {
			useAppManager.setState(DefaultAppManagerState, true);
		});
		Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
			configurable: true,
			get(this: HTMLElement) {
				if (!this.classList.contains("classicyDesktopMenu")) return 0;
				reads++;
				const fit = this.closest("nav")?.getAttribute(
					CLASSICY_MENU_BAR_FIT_ATTRIBUTE,
				) as ClassicyMenuBarFit | null;
				return fit ? scrollWidths[fit] : 0;
			},
		});
		Object.defineProperty(HTMLElement.prototype, "clientWidth", {
			configurable: true,
			get(this: HTMLElement) {
				return this.classList.contains("classicyDesktopMenu") ? room : 0;
			},
		});
		vi.stubGlobal(
			"ResizeObserver",
			class {
				entry: { callback: () => void; disconnected: boolean };
				constructor(callback: () => void) {
					this.entry = { callback, disconnected: false };
					observers.push(this.entry);
				}
				observe() {
					this.entry.disconnected = false;
				}
				unobserve() {}
				disconnect() {
					this.entry.disconnected = true;
				}
			},
		);
	});

	afterEach(() => {
		delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
		delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
		vi.unstubAllGlobals();
	});

	const resize = (width: number) => {
		room = width;
		act(() => {
			for (const observer of observers)
				if (!observer.disconnected) observer.callback();
		});
	};
	const fitOf = (container: HTMLElement) =>
		container
			.querySelector("nav.classicyDesktopMenuBar")
			?.getAttribute(CLASSICY_MENU_BAR_FIT_ATTRIBUTE);

	it("fits the screen bar's <nav> and follows the room", () => {
		const { container } = render(<ClassicyDesktopMenuBar />);
		expect(fitOf(container)).toBe("full");
		resize(512);
		expect(fitOf(container)).toBe("icon");
		resize(400);
		expect(fitOf(container)).toBe("truncated");
		resize(640);
		expect(fitOf(container)).toBe("full");
	});

	it("attaches to the <nav> drawn after the bar was headless (window placement)", () => {
		room = 512;
		const { container, rerender } = render(
			<ClassicyDesktopMenuBar placement="window" />,
		);
		expect(container.querySelector("nav")).toBeNull();
		rerender(<ClassicyDesktopMenuBar placement="screen" />);
		expect(fitOf(container)).toBe("icon");
		resize(450);
		expect(fitOf(container)).toBe("clockless");
	});

	it("leaves no observer on a <nav> taken away, and fits the next one", () => {
		const { container, rerender } = render(
			<ClassicyDesktopMenuBar placement="screen" />,
		);
		const first = container.querySelector("nav");
		rerender(<ClassicyDesktopMenuBar placement="window" />);
		expect(observers.every((observer) => observer.disconnected)).toBe(true);
		rerender(<ClassicyDesktopMenuBar placement="screen" />);
		const second = container.querySelector("nav");
		expect(second).not.toBe(first);
		resize(512);
		expect(fitOf(container)).toBe("icon");
	});

	it("does not refit for the clock's ticks, only for a title's change", async () => {
		const { container } = render(<ClassicyDesktopMenuBar />);
		const clock = container.querySelector(
			'[data-classicy-part="clock"] button',
		) as HTMLElement;
		const tick = clock.querySelector("span") as HTMLElement;
		reads = 0;
		await act(async () => {
			(tick.firstChild as Text).data = " 8";
			tick.append(document.createTextNode(""));
		});
		expect(reads).toBe(0);
		const title = container.querySelector(
			'.classicyDesktopMenu > [data-classicy-part="help"] > p',
		) as HTMLElement;
		await act(async () => {
			(title.firstChild as Text).data = "Help!";
		});
		expect(reads).toBeGreaterThan(0);
	});
});

describe("the Application menu's title in its sizer", () => {
	it("wraps the title when samples are given, even when it is the only one, so a stylesheet can drop the name", () => {
		const { container } = render(
			<ClassicyMenu
				name="test-menu"
				menuItems={[
					{ id: "s", title: "Finder", titleWidthSamples: ["Finder"] },
				]}
			/>,
		);
		expect(
			container.querySelector(".classicyMenuItemTitleSizer")?.textContent,
		).toBe("Finder");
	});
});

// Firefox, System 7, 240 px: the caps gave back the overflow to the
// fraction, and the list, measured in whole pixels, was a pixel over.
describe("fitClassicyMenuBar's leftover pixel", () => {
	it("cuts again for what a cut leaves over", () => {
		const widths = [39.4, 40.4, 52.4];
		// 260 uncut in 240; the cut titles' fractions and the list's
		// rounding leave the list two pixels wider than the cut says.
		const nav = bar(
			{
				...WIDTHS,
				get truncated() {
					const lis = [...nav.querySelectorAll<HTMLElement>("li")];
					let cut = 0;
					lis.forEach((li, i) => {
						const cap = Number.parseFloat(
							li.style.getPropertyValue(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY),
						);
						if (!Number.isNaN(cap)) cut += widths[i] - cap;
					});
					return cut === 0 ? 260 : Math.ceil(260 - cut) + 2;
				},
			},
			240,
		);
		const list = nav.querySelector(".classicyDesktopMenu") as HTMLElement;
		for (const [i, title] of ["File", "Edit", "Format"].entries()) {
			const li = document.createElement("li");
			li.setAttribute("data-classicy-part", "app");
			li.append(
				Object.assign(document.createElement("p"), { textContent: title }),
			);
			li.getBoundingClientRect = () => ({ width: widths[i] }) as DOMRect;
			list.append(li);
		}
		document.body.append(nav);
		expect(fitClassicyMenuBar(nav)).toBe("truncated");
		// The first cut (to 37) leaves a pixel over twice; the third, asked
		// for 22, cuts to 36, and the list fits.
		expect(list.scrollWidth).toBeLessThanOrEqual(240);
		expect(
			[...list.querySelectorAll<HTMLElement>("li")].map((li) =>
				li.style.getPropertyValue(CLASSICY_MENU_BAR_TITLE_CAP_PROPERTY),
			),
		).toEqual(["36px", "36px", "36px"]);
	});
});
