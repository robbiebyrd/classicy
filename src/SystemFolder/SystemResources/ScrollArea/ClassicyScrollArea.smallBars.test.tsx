// Small scroll bars (`layout.scrollBar.small`): a scroll area is small when
// it asks (`smallBars`) or when what holds it is small, under a package that
// draws small bars, and nothing is marked under one that does not.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { render } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyScrollArea } from "./ClassicyScrollArea";

const registerSmallBarsPackage = () =>
	registerClassicyAppearancePackage({
		id: "test-small-bars",
		name: "Small Bars",
		css: "",
		defaults: {
			...CLASSICY_CORE_DEFAULT_THEME,
			id: "test-small-bars-default",
			package: "test-small-bars",
		},
		layout: {
			...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
			scrollBar: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT.scrollBar,
				small: true,
			},
		},
	});

const isSmall = (container: HTMLElement, id: string) => {
	const area = container.querySelector(`#${id}`);
	if (!area) throw new Error(`no scroll area #${id}`);
	expect(area.classList.contains("classicyScrollArea")).toBe(true);
	return area.classList.contains("classicyScrollAreaSmall");
};

describe("ClassicyScrollArea small bars", () => {
	beforeEach(() => resetClassicyAppearancePackagesForTests());
	afterEach(() => resetClassicyAppearancePackagesForTests());

	it("is small when it asks", () => {
		const plain = render(<ClassicyScrollArea id="area" smallBars />);
		expect(isSmall(plain.container, "area")).toBe(false);
		plain.unmount();

		registerSmallBarsPackage();
		const { container } = render(<ClassicyScrollArea id="area" smallBars />);
		expect(isSmall(container, "area")).toBe(true);
	});

	it("is normal outside any window", () => {
		registerSmallBarsPackage();
		const { container } = render(<ClassicyScrollArea id="area" />);
		expect(isSmall(container, "area")).toBe(false);
	});

	it("passes small to a scroll area inside it", () => {
		registerSmallBarsPackage();
		const { container } = render(
			<ClassicyScrollArea id="outer" smallBars>
				<ClassicyScrollArea id="inner" />
			</ClassicyScrollArea>,
		);
		expect(isSmall(container, "outer")).toBe(true);
		expect(isSmall(container, "inner")).toBe(true);
	});

	it("cannot ask for normal inside a small one", () => {
		registerSmallBarsPackage();
		const { container } = render(
			<ClassicyScrollArea id="outer" smallBars>
				<ClassicyScrollArea id="inner" smallBars={false} />
			</ClassicyScrollArea>,
		);
		expect(isSmall(container, "inner")).toBe(true);
	});
});
