import "../../index";
import fs from "node:fs";
import path from "node:path";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
	resolveClassicyAsset,
	useClassicyAssetVars,
} from "@/Appearance/ClassicyAssetRegistry";
import { isClassicyAssetSource } from "@/Appearance/ClassicyAssetSource";

const dir = import.meta.dirname;
const read = (file: string): string =>
	fs.readFileSync(path.join(dir, file), "utf8");

/**
 * Art that is not a mask. The title-bar stripes and the windoid texture are
 * images in their original colors (owner ruling E20: a mask cannot blend
 * their row boundaries as the one image does); the grip, the control boxes'
 * faces and the strikes stay images (their grays are the art), as do the
 * QuickTime controller's two-tone thumbs; the arrow cursor is a cursor. (The
 * four title-bar cap SVGs are gone: the Phase 0 cap measurement found them
 * never drawn, Ruling E13.)
 */
const NOT_MASKS = [
	"title-bar-center.svg",
	"title-bar-center-red.svg",
	"title-bar-utility.svg",
	"resizer.svg",
	"control-box.svg",
	"control-box-pressed.svg",
	"control-box-utility.svg",
	"control-box-utility-pressed.svg",
	"slider-strikes.svg",
	"cursor-arrow.svg",
	"quicktime-thumb-slider.svg",
	"quicktime-volume-slider.svg",
];

/** Every `fill`, `stroke` and `stop-color` attribute: [, name, value]. */
const PAINT = /\s(fill|stroke|stop-color)=["']([^"']*)["']/g;
const ALLOWED_PAINT = /^(currentColor|none|url\(#[\w-]+\))$/;
/** Every painted shape element. */
const SHAPE = /<(rect|path|polygon|polyline|circle|ellipse|line)\b[^>]*>/g;

describe("Platinum window, menu, slider and tab art", () => {
	it("registers every Part E key as an asset source", () => {
		for (const key of [
			"windowStripes",
			"windowStripesRed",
			"windowUtilityTexture",
			"windowGrip",
			"windowDither",
			"windowControlBoxPressed",
			"windowUtilityControlBox",
			"windowUtilityControlBoxPressed",
			"submenuArrow",
			"popupArrows",
			"sliderThumb",
			"sliderThumbRect",
			"sliderStrikes",
			"tabOutline",
			"halftone",
			"quickTimeThumbSlider",
			"quickTimeVolumeSlider",
		])
			expect(
				isClassicyAssetSource(
					resolveClassicyAsset("systemArt", key, "platinum"),
				),
			).toBe(true);
	});

	it("exposes the art as --classicy-art-* url() variables", () => {
		const vars = renderHook(() => useClassicyAssetVars()).result.current;
		expect(vars["--classicy-art-window-stripes"]).toMatch(/^url\("/);
		expect(vars["--classicy-art-slider-thumb-rect"]).toMatch(/^url\("/);
	});

	it("mask files carry no baked color and no intrinsic size", () => {
		const masks = fs
			.readdirSync(dir)
			.filter((n) => n.endsWith(".svg") && !NOT_MASKS.includes(n));
		expect(masks.length).toBeGreaterThan(0);
		for (const f of masks) {
			const svg = read(f);
			expect(svg, f).not.toMatch(/#[0-9a-f]{3,6}/i);
			expect(svg, f).toMatch(/currentColor/);
			expect(svg, f).not.toMatch(/<svg[^>]*\s(width|height)=/);
			// No color can hide in CSS: no `style` attribute or element.
			expect(svg, f).not.toMatch(/\sstyle=|<style/);
			// Every paint is currentColor, none or a local gradient: no named
			// color (`stroke='black'`), no rgb().
			for (const [, attr, value] of svg.matchAll(PAINT)) {
				expect(value, `${f} ${attr}`).toMatch(ALLOWED_PAINT);
			}
			// No shape falls back to the implicit black fill.
			for (const [shape] of svg.matchAll(SHAPE)) {
				expect(shape, f).toMatch(/\s(fill|stroke)=/);
			}
		}
	});

	// The stripes are drawn as images: one ridge, a white row over a dark one
	// (Mac OS 8.1 draws #777777), in a two-by-two box the bands lay as a
	// tile two pixels square, so a row is a pixel whatever the band's
	// height. The red art (story 0236-2f8, HIGOS8 Figures 3-6 and 3-8) is the
	// white row alone, over the dark red the alert's bands draw from the
	// theme. The rows' places against 8.1 are checked in
	// styles/windowChrome.css.test.ts.
	it("pins the stripe art", () => {
		const s = read("title-bar-center.svg");
		expect(s).toContain('viewBox="0 0 2 2"');
		expect(s).not.toMatch(/<svg[^>]*\s(width|height|preserveAspectRatio)=/);
		expect(s.match(/<path\b[^>]*>/g)).toEqual([
			'<path d="M0 0h2v1H0z" fill="#fff"/>',
			'<path d="M0 1h2v1H0z" fill="#777"/>',
		]);
		const r = read("title-bar-center-red.svg");
		expect(r).toContain('viewBox="0 0 2 2"');
		expect(r.match(/<path\b[^>]*>/g)).toEqual([
			'<path d="M0 0h2v1H0z" fill="#fff"/>',
		]);
	});

	// The control boxes' faces are Mac OS 8.1's and 8.5's (their Finder
	// windows and floating windows, resources/screenshots/; pressed, HIGOS8
	// Figure 5-7's pressed zoom box), a pixel a cell in their own grays, the
	// glyphs being the stylesheet's lines over them; windowChrome.css.test.ts
	// lays them on the captures.
	it("pins the control boxes' faces", () => {
		const rows = (file: string) => {
			const svg = read(file);
			const box = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
			const n = Number(box?.[1]);
			expect(Number(box?.[2])).toBe(n);
			expect(svg).toMatch(/shape-rendering="crispEdges"/);
			expect(svg).not.toMatch(/<svg[^>]*\s(width|height)=/);
			const at = Array.from({ length: n }, () => Array(n).fill("?"));
			for (const [, d, ink] of svg.matchAll(
				/<path d="([^"]+)" fill="#([0-9a-f]{3})"\/>/g,
			))
				for (const [, x, y, w] of d.matchAll(/M(\d+) (\d+)h(\d+)v1H\d+z/g))
					for (let i = 0; i < Number(w); i++)
						at[Number(y)][Number(x) + i] = ink[0].toUpperCase();
			return at.map((row) => row.join(""));
		};
		expect(rows("control-box.svg")).toEqual([
			"FCCCCCCCC",
			"C99AABBC8",
			"C9AABBCC8",
			"CAABBCCD8",
			"CABBCCDD8",
			"CBBCCDDE8",
			"CBCCDDEE8",
			"CCCDDEEF8",
			"C88888888",
		]);
		expect(rows("control-box-pressed.svg")).toEqual([
			"445566778",
			"455667788",
			"556677889",
			"566778899",
			"667788999",
			"6778899A9",
			"778899AA9",
			"78899AAB9",
			"889999999",
		]);
		expect(rows("control-box-utility.svg")).toEqual([
			"FCCCCC",
			"C99AC8",
			"C9ACD8",
			"CACDE8",
			"CCDEF8",
			"C88888",
		]);
		expect(rows("control-box-utility-pressed.svg")).toHaveLength(6);
	});

	// The windoid texture is the white pixel of a floating window's raised
	// dot (HIGOS8 Figure 5-4, Mac OS 8.1's About Help window, 8.5's floating
	// windows), in a three-by-three cell, clear elsewhere: Platinum's
	// stylesheet lays it as the cell's tile, a cell three border widths
	// square, over the theme's shade a pixel down and to the right (#777777,
	// as 8.5 draws it; 8.1 drew #555555), as the red stripes' art is the
	// white rows alone over the theme's red.
	it("pins the windoid texture", () => {
		const u = read("title-bar-utility.svg");
		expect(u).toContain('viewBox="0 0 3 3"');
		expect(u.match(/<path\b[^>]*>/g)).toEqual([
			'<path d="M0 0h1v1H0z" fill="#fff"/>',
		]);
		expect(u).not.toMatch(/<svg[^>]*\s(width|height)=/);
	});
});
