// @vitest-environment node
// (It imports the WebP codec, a build tool, which needs Node's file URLs.)
import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { decodeClassicyWebp } from "../../../../../bin/classicyWebp";

// Re-review finding 7: a Finder window's proxy icon is the item's own 16 px
// small icon, never its 32 px icon scaled (W2), so each browser draws the
// same pixels. Platinum registers the hard disk's and the Trash's from Mac OS
// 8.5's System file ('ics8' -3995, -3993, -3984, platinumAssets.ts); the
// disk's is pinned here against 8.5's Macintosh HD window's proxy.
const ART = path.resolve(import.meta.dirname, "art");
const SHOTS = path.resolve(import.meta.dirname, "../../resources/screenshots");

// A copy: a Buffer's `slice` is a view of Node's shared pool.
const rgba = async (file: string) =>
	decodeClassicyWebp(new Uint8Array(readFileSync(path.join(ART, file))));

describe("Platinum's small icons", () => {
	it("are 16 pixels square, opaque or clear, never blended", async () => {
		for (const file of [
			"disk-small.webp",
			"trash-empty-small.webp",
			"trash-full-small.webp",
		]) {
			const icon = await rgba(file);
			expect([icon.width, icon.height], file).toEqual([16, 16]);
			for (let i = 3; i < icon.data.length; i += 4)
				expect([0, 255], file).toContain(icon.data[i]);
		}
	});

	it("gives the special folders a stored icon names a 16-pixel image (finding 10)", async () => {
		for (const file of [
			"applications-small.webp",
			"extensions-small.webp",
			"control-strip-small.webp",
		]) {
			const icon = await rgba(file);
			expect([icon.width, icon.height], file).toEqual([16, 16]);
		}
		// Extensions and Control Strip Modules: 1-bit masks, as 'ics#'.
		for (const file of ["extensions-small.webp", "control-strip-small.webp"]) {
			const icon = await rgba(file);
			for (let i = 3; i < icon.data.length; i += 4)
				expect([0, 255], file).toContain(icon.data[i]);
		}
		// Applications: drawn over white, it is 8.5's list view's icon.
		const icon = await rgba("applications-small.webp");
		const shot = PNG.sync.read(
			readFileSync(
				path.join(SHOTS, "mac-os-8.5/platinum-85-icons-hd-small.png"),
			),
		);
		for (let y = 0; y < 16; y++)
			for (let x = 0; x < 16; x++) {
				const i = (y * 16 + x) * 4;
				const a = icon.data[i + 3] / 255;
				const over = [0, 1, 2].map((k) =>
					Math.round(icon.data[i + k] * a + 255 * (1 - a)),
				);
				const j = ((93 + y) * shot.width + 21 + x) * 4;
				const want = Array.from(shot.data.slice(j, j + 3));
				for (let k = 0; k < 3; k++)
					expect(Math.abs(over[k] - want[k]), `${x}, ${y}`).toBeLessThanOrEqual(
						1,
					);
			}
	});

	it("registers them for the folders' keys, so the proxy reads them", async () => {
		const source = readFileSync(
			path.join(import.meta.dirname, "platinumAssets.ts"),
			"utf8",
		);
		for (const [key, image] of [
			["applications", "applicationsSmall"],
			["extensions", "extensionsSmall"],
			["controlStrip", "controlStripSmall"],
		])
			expect(source).toMatch(
				new RegExp(
					`${key}: \\{\\s*src: ClassicyIcons\\.system\\.folders\\.${key},\\s*small: ${image},`,
				),
			);
	});

	it("draws the disk's as 8.5 draws Macintosh HD's proxy icon, pixel for pixel", async () => {
		const icon = await rgba("disk-small.webp");
		const shot = PNG.sync.read(
			readFileSync(
				path.join(SHOTS, "mac-os-8.5/platinum-85-finder-document-window.png"),
			),
		);
		// The proxy's box on the window's title bar: x 163, y 27.
		let opaque = 0;
		for (let y = 0; y < 16; y++)
			for (let x = 0; x < 16; x++) {
				const i = (y * 16 + x) * 4;
				if (icon.data[i + 3] === 0) continue;
				opaque++;
				const j = ((27 + y) * shot.width + 163 + x) * 4;
				expect(Array.from(icon.data.slice(i, i + 3)), `${x}, ${y}`).toEqual(
					Array.from(shot.data.slice(j, j + 3)),
				);
			}
		expect(opaque).toBeGreaterThan(80);
	});

	it("draws the Apple menu's apple as 8.1 and 8.5 do, at its own size", async () => {
		// The menu bar's title (`appleMenu`, _MenuBar.scss): 12 x 15, columns
		// 17 to 28 and rows 2 to 16 of both captures, the bar's face clear.
		const apple = await rgba("../art/apple.webp");
		expect([apple.width, apple.height]).toEqual([12, 15]);
		for (const file of [
			"mac-os-8.5/platinum-85-finder-document-window.png",
			"mac-os-8.1/platinum-81-finder-document-window-9500.png",
		]) {
			const shot = PNG.sync.read(readFileSync(path.join(SHOTS, file)));
			for (let y = 0; y < 15; y++)
				for (let x = 0; x < 12; x++) {
					const i = (y * 12 + x) * 4;
					const j = ((2 + y) * shot.width + 17 + x) * 4;
					const seen = Array.from(shot.data.slice(j, j + 3));
					if (apple.data[i + 3] === 0)
						expect(seen, `${file} ${x}, ${y}`).toEqual([221, 221, 221]);
					else
						expect(
							Array.from(apple.data.slice(i, i + 3)),
							`${file} ${x}, ${y}`,
						).toEqual(seen);
				}
		}
	});
});
