import { INHERITED_PLACEHOLDER } from "../inherited.ts";
import { dataUri, encodePng, equalImages, type Image } from "../pixels.ts";

/**
 * CSS text for the two sub-layers a conversion writes. Every selector is
 * already written under the package scope (`scopeOf`).
 */
export interface Rules {
	/** Takes away what Platinum paints on a part that the scheme draws. */
	reset: string;
	/** The scheme's own look. */
	scheme: string;
}

const PACKAGE_LAYER = "@layer classicy.package {";

/**
 * The id is quoted: an attribute value without quotes may not start with a
 * digit, and a browser drops a rule whose selector has one.
 */
const appearanceAttribute = (id: string) =>
	`[data-classicy-appearance="${id}"]`;

/** The selector every rule of a package starts with. */
export function scopeOf(id: string): string {
	return `.classicyDesktop${appearanceAttribute(id)}`;
}

/** The rules of several parts as one, in the order given. */
export function mergeRules(list: Rules[]): Rules {
	const join = (layer: keyof Rules) =>
		list
			.map((rules) => rules[layer])
			.filter((css) => css !== "")
			.join("\n");
	return { reset: join("reset"), scheme: join("scheme") };
}

/**
 * A converted package's sheet: one `classicy.package` block that holds the
 * sub-layers `inherited`, `reset` and `scheme`. An empty one is written too, so
 * their order never depends on the scheme. Throws when `inheritedCss` is not
 * the compiled `inherited.css`, and for what a package's sheet may not hold:
 * `!important`, and a character outside ASCII.
 */
export function assembleSheet(
	inheritedCss: string,
	id: string,
	rules: Rules,
): string {
	if (!inheritedCss.startsWith(PACKAGE_LAYER))
		throw new Error(`the inherited rules do not start with "${PACKAGE_LAYER}"`);
	const placeholder = `[data-classicy-appearance=${INHERITED_PLACEHOLDER}]`;
	if (!inheritedCss.includes(placeholder))
		throw new Error(`the inherited rules have no ${placeholder}`);
	const inherited = inheritedCss.replaceAll(placeholder, () =>
		appearanceAttribute(id),
	);
	const layer = (name: keyof Rules) =>
		`  @layer ${name} {\n${rules[name] && `${rules[name]}\n`}  }\n`;
	const sheet = `${inherited.slice(0, inherited.lastIndexOf("}"))}${layer("reset")}${layer("scheme")}}\n`;

	if (/!\s*important/i.test(sheet))
		throw new Error("a package's sheet may not hold !important");
	const foreign = sheet.match(/\P{ASCII}/u)?.[0].codePointAt(0);
	if (foreign !== undefined)
		throw new Error(
			`a package's sheet is ASCII only, and this one has U+${foreign.toString(16).toUpperCase().padStart(4, "0")}`,
		);
	return sheet;
}

/** The pictures of a converted package, each kept once under its name. */
export class ArtStore {
	readonly #images = new Map<string, Image>();

	/**
	 * Keeps `image` and gives it as a CSS `url()` of a data URI. Another picture
	 * under a name that is taken is kept as `<name>-2`, then `<name>-3`. Throws
	 * for an image without pixels, which no PNG file can hold.
	 */
	add(name: string, image: Image): string {
		if (image.width === 0 || image.height === 0)
			throw new RangeError(
				`the picture ${name} is ${image.width} by ${image.height} pixels`,
			);
		let key = name;
		let kept = this.#images.get(key);
		for (let n = 2; kept && !equalImages(kept, image); n++) {
			key = `${name}-${n}`;
			kept = this.#images.get(key);
		}
		if (!kept) this.#images.set(key, image);
		// The kept picture, so that the sheet and the file have the same bytes.
		return `url("${dataUri(kept ?? image)}")`;
	}

	/** `art/<name>.png` and the PNG file, in the order the pictures were added. */
	files(): Map<string, Uint8Array> {
		return new Map(
			[...this.#images].map(([name, image]) => [
				`art/${name}.png`,
				encodePng(image),
			]),
		);
	}
}
