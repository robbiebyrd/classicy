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
 * their row boundaries as the one image does); the grip, dither and strikes
 * stay images (their grays are the art), as do the zoom glyph (its `#231f20`)
 * and the QuickTime controller's two-tone thumbs; the arrow cursor is a
 * cursor. (The
 * four title-bar cap SVGs are gone: the Phase 0 cap measurement found them
 * never drawn, Ruling E13.)
 */
const NOT_MASKS = [
	"title-bar-center.svg",
	"title-bar-center-red.svg",
	"title-bar-utility.svg",
	"resizer.svg",
	"corner-dither.svg",
	"slider-strikes.svg",
	"zoom.svg",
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
			"zoomGlyph",
			"collapseGlyph",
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

	// The zoom glyph is an image (E 6.1), so it keeps the Illustrator rich black
	// it was always drawn in: a `currentColor` fill would draw it pure black, a
	// visible change confined to the zoom box (the retired named change (b)).
	it("pins the zoom glyph's #231f20", () => {
		const z = read("zoom.svg");
		expect(z).toContain('viewBox="0 0 10 10"');
		const fills = [...z.matchAll(/<rect\b[^>]*>/g)].map(
			([rect]) => /fill:\s*(#[0-9a-f]+)/i.exec(rect)?.[1],
		);
		expect(fills).toEqual(["#231f20", "#231f20"]);
		expect(z).not.toMatch(/currentColor/);
	});

	// The windoid texture is one raised dot of a floating window's drag bar
	// (HIGOS8 Figure 5-4, Mac OS 8.1's About Help window): a white pixel and
	// #555555 a pixel down and to the right of it, in a three-by-three cell.
	// Platinum's own stylesheet draws the dots from the theme's colors (so
	// it can stop at whole dots); the registered art is the same dot, for a
	// package or host that tiles it.
	it("pins the windoid texture", () => {
		const u = read("title-bar-utility.svg");
		expect(u).toContain('viewBox="0 0 3 3"');
		expect(u.match(/<path\b[^>]*>/g)).toEqual([
			'<path d="M0 0h1v1H0z" fill="#fff"/>',
			'<path d="M1 1h1v1H1z" fill="#555"/>',
		]);
		expect(u).not.toMatch(/<svg[^>]*\s(width|height)=/);
	});
});
