import { afterAll, beforeAll, describe, expect, inject, it, vi } from "vitest";
import { VIEWPORT } from "../../scripts/host/viewport.ts";

/** The parts that stand on the page's own bars, desktop and small window. */
const NO_GROUND =
	/^(menu-bar|window\.header|desktop\.text)\||^scroll-bar\.small\|\w+-normal$/;

/** The two pages of controls: the pairs of scroll arrows have one of their own. */
const PAGES = [
	{
		query: "?show=controls",
		shows: (part: string) => part !== "scroll-bar.double",
		some: ["button.push", "checkbox", "slider.down", "menu"],
		/**
		 * What the page cannot show here: the core has no disabled front tab, and
		 * marks the other when it has measured the tabs, which jsdom does not do.
		 * Nor does it measure that the small window's contents overflow, so that
		 * window has no bars of its own.
		 */
		notShown: [
			"scroll-bar.small|horizontal-normal",
			"scroll-bar.small|vertical-normal",
			...["large", "small"].flatMap((size) => [
				`tabs.${size}|rearDisabled`,
				`tabs.${size}|frontDisabled`,
			]),
		],
		/** How many states there are, at least. */
		atLeast: 101,
	},
	{
		query: "?show=controls&arrows=double",
		shows: (part: string) => part === "scroll-bar.double",
		some: ["scroll-bar.double"],
		notShown: [
			"scroll-bar.double|small-horizontal-normal",
			"scroll-bar.double|small-vertical-normal",
		],
		atLeast: 24,
	},
];

let shot: Element[];

describe.each(PAGES)("the controls page of the check host, $query", ({
	query,
	shows,
	some,
	notShown,
	atLeast,
}) => {
	// The import loads the whole core and Platinum from source: over 10 s, the
	// default limit of a hook, on a busy machine.
	beforeAll(async () => {
		vi.resetModules();
		window.history.replaceState(null, "", query);
		document.body.innerHTML = '<div id="root"></div>';
		vi.stubGlobal("innerWidth", VIEWPORT.width);
		vi.stubGlobal("innerHeight", VIEWPORT.height);
		// jsdom has no fonts to wait for, and scrolls nothing.
		Object.defineProperty(document, "fonts", {
			configurable: true,
			value: { ready: Promise.resolve() },
		});
		Element.prototype.scrollTo = () => {};
		await import("../../scripts/host/main.tsx");
		await vi.waitFor(
			() => expect(document.documentElement.dataset.ready).toBe("true"),
			{ timeout: 50_000 },
		);
		shot = [...document.querySelectorAll("[data-check]")];
	}, 60_000);

	afterAll(() => {
		vi.unstubAllGlobals();
		Reflect.deleteProperty(document, "fonts");
		Reflect.deleteProperty(Element.prototype, "scrollTo");
		delete document.documentElement.dataset.ready;
	});

	it("shows the controls", () => {
		const parts = new Set(
			shot.map((element) => element.getAttribute("data-check")?.split("|")[0]),
		);
		for (const part of some) expect(parts).toContain(part);
	});

	it("shows every state that a model draws", () => {
		const names = shot.map((element) => element.getAttribute("data-check"));
		const drawn = Object.entries(inject("modelStates"))
			// A window has a page of its own.
			.filter(([part]) => !/^window\.(?!header$)/.test(part) && shows(part))
			.flatMap(([part, states]) => states.map((state) => `${part}|${state}`));
		expect(drawn.length).toBeGreaterThanOrEqual(atLeast);
		expect(drawn.filter((name) => !names.includes(name))).toEqual(notShown);
	});

	it("lays no window over what another one shows", () => {
		/** The room for a frame around the contents; a scheme's can be wide. */
		const frame = 110;
		const places = [
			...document.querySelectorAll<HTMLElement>(".classicyWindow"),
		].map(({ id, style }) => {
			const [left, top, width, height] = [
				style.left,
				style.top,
				style.width,
				style.height,
			].map(Number.parseFloat);
			return { id, left, top, right: left + width, bottom: top + height };
		});
		expect(places).toHaveLength(3);
		for (const [i, one] of places.entries())
			for (const other of places.slice(i + 1)) {
				const apart =
					one.right + frame <= other.left ||
					other.right + frame <= one.left ||
					one.bottom + frame <= other.top ||
					other.bottom + frame <= one.top;
				expect(apart, `${JSON.stringify([one, other])}`).toBe(true);
			}
	});

	it("puts every control on the ground that shows where a model is clear", () => {
		const without = shot
			.filter((element) => !element.closest("[data-check-ground]"))
			.map((element) => element.getAttribute("data-check") ?? "")
			.filter((name) => !NO_GROUND.test(name));
		expect(without).toEqual([]);
	});
});
