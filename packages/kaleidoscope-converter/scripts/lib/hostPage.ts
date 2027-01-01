import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import type { AddressInfo } from "node:net";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "playwright";
import { PNG } from "pngjs";
import { build, preview } from "vite";
import {
	launchParityBrowser,
	loadPlaywright,
	shootUntilStable,
} from "../../../../bin/parity/parityBrowser.ts";
import { type Conversion, convertSource } from "../../src/convert.ts";
import { assembleSheet, scopeOf } from "../../src/emit/sheet.ts";
import { INHERITED_PLACEHOLDER } from "../../src/inherited.ts";
import { WINDOW_ROWS, type WindowRow } from "../../src/parts.ts";
import { fromPixels, type Image, type Rect } from "../../src/pixels.ts";
import { readScheme, type SchemeSource } from "../../src/read.ts";
import {
	BOX_ROLES,
	type BoxRole,
	type FrameSamples,
	sampleAnyWindow,
	type WindowStateName,
} from "../../src/sample.ts";
import { compileInherited } from "../buildInherited.ts";
import { VIEWPORT } from "../host/viewport.ts";

export type BrowserName = "chromium" | "firefox";

const PACKAGE = fileURLToPath(new URL("../../", import.meta.url));
const HOST_CONFIG = join(PACKAGE, "scripts/host/vite.config.ts");

/**
 * Where the checks keep what they build and shoot. Git ignores it. Two checks
 * that run at once each need a `CHECK_WORK` of their own.
 */
export const WORK = join(PACKAGE, ".work", process.env.CHECK_WORK ?? "pixels");

/** The scheme that is checked when none is named. */
export const REFERENCE_SCHEME = join(
	PACKAGE,
	"test/fixtures/scriptoscope-reference/scheme.rsrc",
);

/** Reads and converts a scheme file. The caller disposes of the source. */
export async function convertFile(
	file: string,
): Promise<{ source: SchemeSource; conversion: Conversion }> {
	writeFileSync(join(PACKAGE, "src/inherited.css"), compileInherited());
	const source = await readScheme(new Uint8Array(readFileSync(file)));
	try {
		const conversion = await convertSource(source, {
			fileName: basename(file),
		});
		return { source, conversion };
	} catch (error) {
		source.dispose();
		throw error;
	}
}

function writeFiles(
	directory: string,
	files: ReadonlyMap<string, string | Uint8Array>,
): void {
	rmSync(directory, { recursive: true, force: true });
	for (const [name, content] of files) {
		const path = join(directory, name);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}
}

/** The same package under the id `<id>-bare`, without Platinum's rules. */
function bareFiles({ id, files, rules }: Conversion) {
	const bareId = `${id}-bare`;
	const rescope = (css: string) =>
		css.replaceAll(scopeOf(id), () => scopeOf(bareId));
	const sheet = assembleSheet(
		`@layer classicy.package {\n  @layer inherited {\n    .classicyDesktop[data-classicy-appearance=${INHERITED_PLACEHOLDER}] {}\n  }\n}`,
		bareId,
		{ reset: rescope(rules.reset), scheme: rescope(rules.scheme) },
	);
	const registration = String(files.get("index.js"))
		.replaceAll(`"${id}"`, () => `"${bareId}"`)
		.replaceAll(`"${id}-default"`, () => `"${bareId}-default"`);
	return new Map(files)
		.set("index.js", registration)
		.set("styles.js", `export default ${JSON.stringify(sheet)};\n`);
}

async function launch(browser: BrowserName) {
	if (browser === "chromium") return launchParityBrowser();
	return (await loadPlaywright()).firefox.launch();
}

/**
 * Builds the check host around a converted package, serves it on a free port of
 * this machine and starts one browser. `page` opens a page of the host for a
 * query and gives it when it can be shot; each has a context of its own, which
 * its caller closes. Close the host in a `finally`: it stops the browser and
 * the server.
 */
export async function openHost(
	conversion: Conversion,
	options: { browser: BrowserName },
): Promise<{ page(query: string): Promise<Page>; close(): Promise<void> }> {
	writeFiles(join(WORK, "package"), conversion.files);
	writeFiles(join(WORK, "package-bare"), bareFiles(conversion));
	await build({ configFile: HOST_CONFIG });
	const server = await preview({
		configFile: HOST_CONFIG,
		preview: { host: "127.0.0.1", port: 0 },
	});
	const stopServer = () => server.close();
	const { port } = server.httpServer.address() as AddressInfo;
	const browser = await launch(options.browser).catch(async (error) => {
		await stopServer();
		throw error;
	});

	return {
		async page(query) {
			const context = await browser.newContext({
				viewport: VIEWPORT,
				deviceScaleFactor: 1,
			});
			const page = await context.newPage();
			const errors: string[] = [];
			page.on("pageerror", (error) => errors.push(String(error)));
			await page.goto(`http://127.0.0.1:${port}/?${query}`);
			await page
				.waitForSelector("html[data-ready]", {
					state: "attached",
					timeout: 60_000,
				})
				.catch((error) => errors.push(String(error)));
			if (errors.length > 0) {
				await context.close();
				throw new Error(`the page "${query}" failed: ${errors.join("; ")}`);
			}
			return page;
		},
		async close() {
			try {
				await browser.close();
			} finally {
				await stopServer();
			}
		},
	};
}

export type Host = Awaited<ReturnType<typeof openHost>>;

/** The states of a window that a page can show. */
export const WINDOW_STATES = [
	"active",
	"inactive",
	"collapsed",
	"collapsed-inactive",
] as const;
export type WindowState = (typeof WINDOW_STATES)[number];

/** Whether the window is rolled up in the state. */
export const isRolledUp = (state: WindowState) => state.startsWith("collapsed");

/** Whether another window is in front in the state. */
export const isBehind = (state: WindowState) => state.endsWith("inactive");

/** The row of a window part; `undefined` for a part that is no window. */
export const windowRow = (part: string): WindowRow | undefined =>
	WINDOW_ROWS.find((row) => row.part === part);

/**
 * Scriptoscope's drawings of a window in one state, or `null` where the core
 * never shows the state or the scheme has no art for it. The core draws every
 * window as active but a document window. One with no form of its own to roll up
 * to is drawn from its open one: Kaleidoscope draws it so. `lacks` are the boxes
 * that the window does not have.
 */
export function windowSamples(
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
	lacks: readonly BoxRole[] = [],
): FrameSamples | null {
	if (isBehind(state) && row.part !== "window.document") return null;
	const collapsed = isRolledUp(state);
	if (collapsed && row.collapsedType === null) return null;
	const shut = collapsed ? row.collapsedType : null;
	const type =
		shut && source.loaded.manifest.windowTypes[shut] ? shut : row.windowType;
	const art: WindowStateName = isBehind(state) ? "inactive" : "active";
	const sampled = sampleAnyWindow(source, type, art, collapsed, lacks);
	return sampled && "samples" in sampled ? sampled.samples : null;
}

/**
 * The boxes that a window's page asks for: those of its active frame, since
 * Scriptoscope names none in an inactive one, and the collapse box that the page
 * rolls it up with, which the sheet hides where the frame has no place for it.
 */
export function boxesOf(
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
): BoxRole[] {
	const shown = isRolledUp(state) ? "collapsed" : "active";
	const widgets = windowSamples(source, row, shown)?.a.widgets ?? [];
	return BOX_ROLES.filter(
		(role) =>
			widgets.some((widget) => widget.role === role) ||
			(isRolledUp(state) && role === "collapse"),
	);
}

/**
 * The query of a window page. The window shows the boxes of `boxesOf` unless
 * `extra` names others, and a grow box only where its row has one.
 */
export function windowQuery(
	source: SchemeSource,
	row: WindowRow,
	state: WindowState,
	[width, height]: readonly [number, number],
	extra: Record<string, string> = {},
): string {
	return new URLSearchParams({
		show: "window",
		part: row.part,
		state,
		w: String(width),
		h: String(height),
		title: "Untitled",
		boxes: boxesOf(source, row, state).join(","),
		...(row.growBox ? {} : { grow: "off" }),
		...extra,
	}).toString();
}

/**
 * The query of the page that shows a control. The pairs of scroll arrows have a
 * page of their own: the desktop draws every bar with one arrow or with a pair.
 */
export const controlsQuery = (part: string): string =>
	part === "scroll-bar.double"
		? "show=controls&arrows=double"
		: "show=controls";

/** The part whose boxes are in the title bars, and so on the windows' pages. */
export const ZOOM_PART = "window.zoom-alternate";

/** The windows that show the zoom boxes of each form of the part. */
const ZOOM_WINDOWS: Readonly<Record<string, readonly string[]>> = {
	document: ["window.document"],
	utility: ["window.utility-titled", "window.utility-untitled"],
	side: ["window.utility-side"],
};

/** A page that shows a state of `ZOOM_PART`; no query where none can. */
export interface ZoomPage {
	/** The window's part. */
	part: string;
	pressed: boolean;
	query: string | null;
}

/** The pages of one state of `ZOOM_PART`: each window that can have its box. */
export function zoomPages(
	source: SchemeSource,
	state: string,
	size: readonly [number, number],
): ZoomPage[] {
	const [form, cell] = state.split("-");
	return ZOOM_WINDOWS[form].map((part) => {
		const row = windowRow(part);
		const samples = row?.kind && windowSamples(source, row, "active");
		const zoom = cell.replace("Pressed", "");
		return {
			part,
			pressed: zoom !== cell,
			query:
				row && samples
					? windowQuery(source, row, "active", size, { zoom })
					: null,
		};
	});
}

/** Shoots a part of the page once it has stopped changing. */
export async function shoot(page: Page, box: Rect): Promise<Image> {
	const clip = { x: box.x, y: box.y, width: box.w, height: box.h };
	const { buffer, stable } = await shootUntilStable({
		screenshot: () => page.screenshot({ clip }),
		waitForTimeout: (time) => page.waitForTimeout(time),
	});
	if (!stable) throw new Error("the page does not stop changing");
	return fromPixels(PNG.sync.read(buffer));
}

/** The parts named on the command line; throws for one the report lacks. */
export function chosenParts(
	conversion: Conversion,
	named: string[] | undefined,
): (part: string) => boolean {
	const known = conversion.report.parts.map(({ part }) => part);
	for (const part of named ?? [])
		if (!known.includes(part))
			throw new Error(`the report has no part "${part}"`);
	return (part) => named === undefined || named.includes(part);
}

/** Throws when what the page loads was never built. */
export function requireBuiltCore(): void {
	const root = join(PACKAGE, "../..");
	for (const file of [
		"dist/classicy.es.js",
		"packages/appearance/platinum/dist/appearance-platinum.es.js",
	])
		if (!existsSync(join(root, file)))
			throw new Error(`${file} is missing: run \`pnpm build:source\` first`);
}
