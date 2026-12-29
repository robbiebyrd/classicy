import {
	CLASSICY_SCROLL_ARROWS,
	type ClassicyScrollArrows,
} from "@/Appearance/ClassicyAppearanceDefaults";

const PACKAGE_WITHOUT_ARROWS: readonly ClassicyScrollArrows[] = ["single"];

/**
 * The person's scroll arrow layout: the stored `scrollArrows` when it is one
 * of `CLASSICY_SCROLL_ARROWS`. Otherwise, as in a state saved before the
 * preference, Smart Scrolling decides: `"single"` when it is off, else
 * `"together"`.
 */
export function classicyScrollArrowsChoice(appearance: {
	scrollArrows?: unknown;
	smartScrolling?: boolean;
}): ClassicyScrollArrows {
	const stored = CLASSICY_SCROLL_ARROWS.find(
		(arrows) => arrows === appearance.scrollArrows,
	);
	if (stored) return stored;
	return appearance.smartScrolling !== false ? "together" : "single";
}

/**
 * The scroll arrow layout drawn under a package: the person's choice when the
 * package's `scrollBar.arrows` lists it, else the first one listed. A package
 * without the key draws `"single"`. The stored choice is not changed, so it
 * is drawn again under a package that has it.
 */
export function resolveClassicyScrollArrows(
	appearance: { scrollArrows?: unknown; smartScrolling?: boolean },
	layout: { scrollBar?: { arrows?: readonly ClassicyScrollArrows[] } },
): ClassicyScrollArrows {
	const drawn = layout.scrollBar?.arrows ?? PACKAGE_WITHOUT_ARROWS;
	const choice = classicyScrollArrowsChoice(appearance);
	return drawn.includes(choice) ? choice : drawn[0];
}
