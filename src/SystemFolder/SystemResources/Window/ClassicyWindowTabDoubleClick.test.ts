import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { takeClassicyTabDoubleClick } from "@/SystemFolder/SystemResources/Window/ClassicyWindowTabDoubleClick.internal";

const MOUSE = ["mousedown", "mouseup", "click", "dblclick"];
const POINTER = ["pointerdown", "pointerup", "pointercancel"];

describe("takeClassicyTabDoubleClick", () => {
	let page: HTMLElement;
	let heard: string[];

	beforeEach(() => {
		heard = [];
		page = document.createElement("div");
		document.body.append(page);
		for (const type of [...MOUSE, ...POINTER])
			page.addEventListener(type, (e) => heard.push(e.type));
	});
	afterEach(() => {
		// A plain press ends whatever a test left listening.
		send("mousedown", { detail: 1 });
		page.remove();
	});

	/** Sends `type` to the page and says whether its default was prevented. */
	const send = (
		type: string,
		{ at, ...init }: MouseEventInit & { at?: number } = {},
	) => {
		const event = new MouseEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: 100,
			clientY: 50,
			...init,
		});
		if (at !== undefined)
			Object.defineProperty(event, "timeStamp", { value: at });
		page.dispatchEvent(event);
		return event.defaultPrevented;
	};
	/** A click at (100, 50) whose press was at 1000 ms. */
	const take = () =>
		takeClassicyTabDoubleClick(
			new MouseEvent("mouseup", { clientX: 100, clientY: 50 }),
			1000,
		);

	it("keeps the second press and its clicks from the page", () => {
		take();
		expect(send("mousedown", { detail: 2 })).toBe(true);
		expect(send("mouseup", { detail: 2 })).toBe(true);
		expect(send("click", { detail: 2 })).toBe(true);
		expect(send("dblclick", { detail: 2 })).toBe(true);
		expect(send("mousedown", { detail: 3 })).toBe(true);
		expect(heard).toEqual([]);
	});

	it("leaves the first click's own click alone", () => {
		take();
		expect(send("click", { detail: 1 })).toBe(false);
		expect(heard).toEqual(["click"]);
		send("mousedown", { detail: 2 });
		expect(heard).toEqual(["click"]);
	});

	it("ends at the next press that is no part of it", () => {
		take();
		expect(send("mousedown", { detail: 1 })).toBe(false);
		// The double click that press begins is the page's own.
		expect(send("mousedown", { detail: 2 })).toBe(false);
		send("dblclick", { detail: 2 });
		expect(heard).toEqual(["mousedown", "mousedown", "dblclick"]);
	});

	it("keeps that press's pointer events, and leaves their default", () => {
		take();
		// Preventing it would take the mouse events of the press.
		expect(send("pointerdown", { at: 1500, clientX: 105, clientY: 45 })).toBe(
			false,
		);
		send("pointerup", { at: 1600 });
		expect(heard).toEqual([]);
	});

	it.each<[string, MouseEventInit & { at: number }]>([
		["later", { at: 1501 }],
		["further across", { at: 1200, clientX: 106 }],
		["further down", { at: 1200, clientY: 56 }],
		["by another button", { at: 1200, button: 2 }],
	])("leaves a pointer press %s", (_, init) => {
		take();
		send("pointerdown", init);
		send("pointerup", init);
		expect(heard).toEqual(["pointerdown", "pointerup"]);
	});

	it("counts from the last tab clicked", () => {
		take();
		takeClassicyTabDoubleClick(
			new MouseEvent("mouseup", { clientX: 300, clientY: 50 }),
			2000,
		);
		send("pointerdown", { at: 1200 });
		send("pointerdown", { at: 2200, clientX: 300 });
		expect(heard).toEqual(["pointerdown"]);
		// One plain press ends both.
		send("mousedown", { detail: 1 });
		send("mousedown", { detail: 2 });
		expect(heard).toEqual(["pointerdown", "mousedown", "mousedown"]);
	});
});
