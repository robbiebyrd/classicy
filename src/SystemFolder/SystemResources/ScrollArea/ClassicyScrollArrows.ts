import {
	CLASSICY_SCROLL_ARROWS,
	type ClassicyScrollArrows,
} from "@/Appearance/ClassicyAppearanceDefaults";

const PACKAGE_WITHOUT_ARROWS: readonly ClassicyScrollArrows[] = ["single"];

/**
 * The person's scroll arrow layout: the stored `scrollArrows` when it is one
 * of `CLASSICY_SCROLL_ARROWS`. Otherwise, as in a state saved before the
 * preference, Smart Scrolling decides: `"single"` when it is off, else
 * `"together"`. It also decides where the two disagree (`"single"` goes with
 * off, the other two with on): both actions write both fields, and a host's
 * `defaultState` that names the arrows alone gets the boolean with them, so
 * it is an older version, which knows the boolean alone, that leaves them
 * apart, and its boolean is the later answer. A host that sets both, or the
 * store itself, must keep them in step.
 */
export function classicyScrollArrowsChoice(appearance: {
	scrollArrows?: unknown;
	smartScrolling?: boolean;
}): ClassicyScrollArrows {
	const stored = CLASSICY_SCROLL_ARROWS.find(
		(arrows) => arrows === appearance.scrollArrows,
	);
	const { smartScrolling } = appearance;
	const agrees =
		smartScrolling === undefined || smartScrolling === (stored !== "single");
	if (stored && agrees) return stored;
	return smartScrolling !== false ? "together" : "single";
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
