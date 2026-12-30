import { afterAll, beforeAll, describe, expect, inject, it, vi } from "vitest";

/** The parts that stand on the page's own bars and desktop. */
const NO_GROUND = /^(menu-bar|window\.header|desktop\.text)\|/;

/**
 * What the page cannot show here: the core has no disabled front tab, and marks
 * the other when it has measured the tabs, which jsdom does not do.
 */
const NOT_SHOWN = ["large", "small"].flatMap((size) => [
	`tabs.${size}|rearDisabled`,
	`tabs.${size}|frontDisabled`,
]);

let shot: Element[];

describe("the controls page of the check host", () => {
	// The import loads the whole core and Platinum from source: over 10 s, the
	// default limit of a hook, on a busy machine.
	beforeAll(async () => {
		window.history.replaceState(null, "", "?show=controls");
		document.body.innerHTML = '<div id="root"></div>';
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
		Reflect.deleteProperty(document, "fonts");
		Reflect.deleteProperty(Element.prototype, "scrollTo");
		delete document.documentElement.dataset.ready;
	});

	it("shows the controls", () => {
		const parts = new Set(
			shot.map((element) => element.getAttribute("data-check")?.split("|")[0]),
		);
		for (const part of ["button.push", "checkbox", "slider.down", "menu"])
			expect(parts).toContain(part);
	});

	it("shows every state that a model draws", () => {
		const names = shot.map((element) => element.getAttribute("data-check"));
		const drawn = Object.entries(inject("modelStates"))
			// A window has a page of its own.
			.filter(([part]) => !/^window\.(?!header$)/.test(part))
			.flatMap(([part, states]) => states.map((state) => `${part}|${state}`));
		expect(drawn.length).toBeGreaterThan(100);
		expect(drawn.filter((name) => !names.includes(name))).toEqual(NOT_SHOWN);
	});

	it("puts every control on the ground that shows where a model is clear", () => {
		const without = shot
			.filter((element) => !element.closest("[data-check-ground]"))
			.map((element) => element.getAttribute("data-check") ?? "")
			.filter((name) => !NO_GROUND.test(name));
		expect(without).toEqual([]);
	});
});
