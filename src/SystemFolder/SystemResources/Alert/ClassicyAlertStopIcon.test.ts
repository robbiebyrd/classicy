import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";

// Mac OS 8.5's stop icon, the one Platinum's alerts draw (the core icon
// tree's `system.error`; System 7 registers its own): 8.1's octagon with the
// 16 white pixels outside its lower diagonal edges, (k, 24 + k) and
// (31 - k, 24 + k) for k = 0..7, made transparent, so the alert's face shows
// through them. Measured: the Finder's Put Away alert, 8.1 against 8.5
// (`packages/appearance/platinum/resources/screenshots/mac-os-8.5/`,
// `platinum-81-85-stop-icon-sheet.png`).
describe("the stop alert icon", () => {
	const png = PNG.sync.read(
		readFileSync(
			resolve(__dirname, "../../../../assets/img/icons/system/error.png"),
		),
	);
	const at = (x: number, y: number) => {
		const i = (y * png.width + x) * 4;
		return [...png.data.subarray(i, i + 4)];
	};

	it("is 32 × 32 with no white pixel outside its lower diagonal edges", () => {
		expect([png.width, png.height]).toEqual([32, 32]);
		for (let k = 0; k < 8; k++) {
			expect(at(k, 24 + k)[3]).toBe(0);
			expect(at(31 - k, 24 + k)[3]).toBe(0);
		}
	});

	it("draws no white at all, as 8.5's does", () => {
		for (let y = 0; y < 32; y++)
			for (let x = 0; x < 32; x++) {
				const [r, g, b, a] = at(x, y);
				expect(a > 0 && r === 255 && g === 255 && b === 255).toBe(false);
			}
	});
});
