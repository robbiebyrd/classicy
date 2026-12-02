import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchAnimationEnd } from "@/__tests__/animationEnd";
import {
	losePointerStream,
	POINTER_STREAM_LOSSES,
	trackPointerStreamListeners,
} from "@/__tests__/losePointerStream";
import {
	act,
	fireEvent,
	render,
	screen,
	userEvent,
	waitFor,
} from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { ClassicyBevelButton } from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButton";
import { ClassicyBevelButtonPopup } from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButtonPopup";
import { classicyBevelPopupShownItems } from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButtonPopupItems.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	resetClassicyMenuStatusTextForTests,
	useClassicyMenuStatusText,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuStatusText.internal";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";
// The Windows-layout package below needs a sound pack registered.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

vi.mock(
	"@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics",
	() => ({
		useClassicyAnalytics: () => ({ track: vi.fn() }),
	}),
);

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({
		useSoundDispatch: () => vi.fn(),
	}),
);

// ClassicyMenu runs a leaf item's action only once its click-flash animation
// ends.
const completeMenuItemFlash = (id: string) =>
	dispatchAnimationEnd(document.getElementById(id));

const lassoItems = (onPick: (id: string) => void): ClassicyMenuItem[] => [
	{
		id: "shrink",
		title: "Shrink",
		checked: true,
		onClickFunc: () => onPick("shrink"),
	},
	{
		id: "no-shrink",
		title: "No Shrink",
		checked: false,
		onClickFunc: () => onPick("no-shrink"),
	},
	{ id: "disabled", title: "Unavailable", disabled: true },
];

/** A mouse click: press, release and the click it produces, on one element. */
const quickClick = (el: Element) => {
	fireEvent.mouseDown(el, { button: 0 });
	fireEvent.mouseUp(el, { button: 0 });
	fireEvent.click(el, { detail: 1 });
};

describe("ClassicyBevelButton pop-up menu (HIGOS8 p.32)", () => {
	it("opens a sticky menu on a click, with the current choice checked", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		expect(button).toHaveAttribute("aria-haspopup", "menu");
		expect(button).toHaveAttribute("aria-expanded", "false");

		quickClick(button);

		const menu = screen.getByRole("menu", { name: "Marquee" });
		expect(button).toHaveAttribute("aria-expanded", "true");
		expect(button).toHaveAttribute("aria-controls", menu.id);
		// The button reads as pressed while its menu is down.
		expect(button).toHaveClass("open", "pressed");
		expect(button).not.toHaveAttribute("data-state");
		const shrink = screen.getByRole("menuitemcheckbox", { name: "Shrink" });
		expect(shrink).toHaveAttribute("aria-checked", "true");
		// The ✓ is package CSS on `.classicyMenuItemCheck.checked::before`.
		expect(shrink.querySelector(".classicyMenuItemCheck")).toHaveClass(
			"checked",
		);
	});

	it("keeps describing its own pop-up even when a caller passes disclosure ARIA", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				aria-expanded={true}
				aria-controls="somewhere-else"
				aria-haspopup="listbox"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		// The button owns this menu, so its real state wins over the caller's.
		expect(button).toHaveAttribute("aria-haspopup", "menu");
		expect(button).toHaveAttribute("aria-expanded", "false");
		expect(button).not.toHaveAttribute("aria-controls");

		quickClick(button);

		const menu = screen.getByRole("menu", { name: "Marquee" });
		expect(button).toHaveAttribute("aria-expanded", "true");
		expect(button).toHaveAttribute("aria-controls", menu.id);
	});

	it("runs the chosen item and closes", async () => {
		const onPick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(onPick)}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Marquee" }));
		await userEvent.setup().click(screen.getByText("No Shrink"));
		completeMenuItemFlash("no-shrink");
		await waitFor(() => expect(onPick).toHaveBeenCalledWith("no-shrink"));
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});

	it("chooses the item a held press is released over (standard menu)", async () => {
		const onPick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(onPick)}
				popupHoldDelayMs={0}
			/>,
		);
		fireEvent.mouseDown(screen.getByRole("button", { name: "Marquee" }), {
			button: 0,
		});
		// Dragged down onto "No Shrink" and released there.
		fireEvent.mouseUp(screen.getByText("No Shrink"));
		completeMenuItemFlash("no-shrink");
		await waitFor(() => expect(onPick).toHaveBeenCalledWith("no-shrink"));
	});

	it("closes without choosing when a held press is released elsewhere", () => {
		const onPick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(onPick)}
				popupHoldDelayMs={0}
			/>,
		);
		fireEvent.mouseDown(screen.getByRole("button", { name: "Marquee" }), {
			button: 0,
		});
		fireEvent.mouseUp(document.body);
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(onPick).not.toHaveBeenCalled();
	});

	it("ignores a release over a disabled item", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={0}
			/>,
		);
		fireEvent.mouseDown(screen.getByRole("button", { name: "Marquee" }), {
			button: 0,
		});
		fireEvent.mouseUp(screen.getByText("Unavailable"));
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});

	it("closes a sticky menu on a second press of the button, a press outside, or Escape", () => {
		render(
			<>
				<ClassicyBevelButton
					mode="popup"
					aria-label="Marquee"
					menuItems={lassoItems(vi.fn())}
					popupHoldDelayMs={10_000}
				/>
				<p>elsewhere</p>
			</>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });

		quickClick(button);
		expect(screen.getByRole("menu")).toBeInTheDocument();
		quickClick(button);
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();

		quickClick(button);
		fireEvent.mouseDown(screen.getByText("elsewhere"));
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();

		quickClick(button);
		fireEvent.keyDown(document, { key: "Escape" });
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});

	it("opens from the keyboard with the first item focused, and arrows walk the items", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		button.focus();
		// Enter/Space produce a click with no pointer behind it (detail 0).
		fireEvent.click(button, { detail: 0 });
		// Both items are checkable, so they are menuitemcheckbox items, and
		// keyboard navigation must still reach them.
		const [shrink, noShrink] = screen.getAllByRole("menuitemcheckbox");
		expect(shrink).toHaveFocus();
		fireEvent.keyDown(shrink, { key: "ArrowDown" });
		expect(noShrink).toHaveFocus();
		// The disabled item is skipped: Down from the last enabled item wraps.
		fireEvent.keyDown(noShrink, { key: "ArrowDown" });
		expect(shrink).toHaveFocus();

		fireEvent.keyDown(document, { key: "Escape" });
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(button).toHaveFocus();
	});

	it("marks the pop-up focused while the arrows moved last, until the pointer itself moves", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Marquee" }));
		const surface = screen.getByRole("menu");
		const [shrink, noShrink] = screen.getAllByRole("menuitemcheckbox");
		// The pointer opened it: the pointer tracks.
		expect(surface).not.toHaveClass("focused");
		fireEvent.mouseMove(noShrink, { clientX: 10, clientY: 10 });
		// The first arrow, with no item focused, takes the first item.
		fireEvent.keyDown(surface, { key: "ArrowDown" });
		expect(shrink).toHaveFocus();
		expect(surface).toHaveClass("focused");
		// A re-dispatch over a resting pointer keeps the keyboard's tracking.
		fireEvent.mouseMove(noShrink, { clientX: 10, clientY: 10 });
		expect(surface).toHaveClass("focused");
		// The pointer itself moving hands the tracking back.
		fireEvent.mouseMove(noShrink, { clientX: 12, clientY: 10 });
		expect(surface).not.toHaveClass("focused");
	});

	it("opens with Down Arrow", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
			/>,
		);
		fireEvent.keyDown(screen.getByRole("button", { name: "Marquee" }), {
			key: "ArrowDown",
		});
		expect(screen.getByRole("menu")).toBeInTheDocument();
	});

	it("reveals arbitrary content instead of a menu (Figure 2-16)", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Volume"
				popupDirection="horizontal"
				popupContent={<input type="range" aria-label="Level" />}
				popupHoldDelayMs={10_000}
			/>,
		);
		const button = screen.getByRole("button", { name: "Volume" });
		expect(button).toHaveAttribute("aria-haspopup", "dialog");
		quickClick(button);
		const panel = screen.getByRole("dialog", { name: "Volume" });
		expect(panel).toHaveClass("classicyBevelButtonPopupPanel");
		expect(screen.getByRole("slider", { name: "Level" })).toBeInTheDocument();
	});

	it("does nothing while disabled", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				disabled
				menuItems={lassoItems(vi.fn())}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		quickClick(button);
		fireEvent.keyDown(button, { key: "ArrowDown" });
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});
});

describe("ClassicyBevelButton press-and-hold options (HIGOS8 p.33)", () => {
	it("a click turns the tool on and opens nothing", () => {
		const onChange = vi.fn();
		render(
			<ClassicyBevelButton
				mode="radio"
				aria-label="Lasso"
				popupArrow="small"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
				onChangeFunc={onChange}
			/>,
		);
		const tool = screen.getByRole("radio", { name: "Lasso" });
		// The arrow advertises the options even on a radio-mode tool.
		expect(tool.querySelector(".classicyBevelButtonArrow")).not.toBeNull();
		quickClick(tool);
		expect(onChange).toHaveBeenCalledWith(true);
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});

	it("holding past the double-click interval opens the options and swallows the click", async () => {
		const onClick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="push"
				aria-label="Lasso"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={20}
				onClickFunc={onClick}
			/>,
		);
		const tool = screen.getByRole("button", { name: "Lasso" });
		fireEvent.mouseDown(tool, { button: 0 });
		await screen.findByRole("menu");
		// Released back over the button: the click that follows is part of the
		// hold gesture, not a use of the tool.
		fireEvent.mouseUp(tool);
		fireEvent.click(tool, { detail: 1 });
		expect(onClick).not.toHaveBeenCalled();
		// A later keyboard press of the button is not swallowed.
		fireEvent.click(tool, { detail: 0 });
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it("does not swallow a later click after a hold released over a menu item", async () => {
		const onClick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="push"
				aria-label="Lasso"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={20}
				onClickFunc={onClick}
			/>,
		);
		const tool = screen.getByRole("button", { name: "Lasso" });
		fireEvent.mouseDown(tool, { button: 0 });
		await screen.findByRole("menu");
		fireEvent.mouseUp(screen.getByText("No Shrink"));
		fireEvent.click(tool, { detail: 0 });
		expect(onClick).toHaveBeenCalledTimes(1);
	});
});

describe("ClassicyBevelButton press-and-hold ending before its delay", () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	const renderHold = (onClick = vi.fn(), onPick = vi.fn()) => {
		vi.useFakeTimers();
		const view = render(
			<ClassicyBevelButton
				mode="push"
				aria-label="Lasso"
				menuItems={lassoItems(onPick)}
				popupHoldDelayMs={500}
				onClickFunc={onClick}
			/>,
		);
		const tool = screen.getByRole("button", { name: "Lasso" });
		return { ...view, tool, onClick, onPick };
	};
	const pastTheDelay = () => act(() => vi.advanceTimersByTime(1_000));

	const pressEnds: [string, (tool: HTMLElement) => void][] = [
		[
			"let go elsewhere",
			(tool) => {
				// A browser reports the pointer leaving before the release.
				fireEvent.mouseLeave(tool);
				fireEvent.mouseUp(document.body);
			},
		],
		...POINTER_STREAM_LOSSES.map(
			(loss): [string, (tool: HTMLElement) => void] => [
				`lost on a ${loss}`,
				() => losePointerStream(loss),
			],
		),
	];

	it.each(pressEnds)("never opens the options of a press %s", (_, end) => {
		const { tool, onClick } = renderHold();
		fireEvent.mouseDown(tool, { button: 0 });
		act(() => vi.advanceTimersByTime(200));
		end(tool);
		// The hold is canceled with the press, not left to fire.
		expect(vi.getTimerCount()).toBe(0);
		pastTheDelay();
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(tool).not.toHaveClass("pressed");
		// A later release anywhere opens nothing either.
		fireEvent.mouseUp(document.body);
		pastTheDelay();
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(onClick).not.toHaveBeenCalled();
	});

	it("never opens the options of a press let go over the button, which clicks it", () => {
		const { tool, onClick } = renderHold();
		fireEvent.mouseDown(tool, { button: 0 });
		fireEvent.mouseUp(tool, { button: 0 });
		fireEvent.click(tool, { detail: 1 });
		expect(vi.getTimerCount()).toBe(0);
		pastTheDelay();
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(onClick).toHaveBeenCalledOnce();
	});

	it("never opens the options of a press whose button unmounts", () => {
		const { tool, unmount } = renderHold();
		fireEvent.mouseDown(tool, { button: 0 });
		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});

	it("still opens the options of a press held past the delay", () => {
		const { tool, onClick, onPick } = renderHold();
		fireEvent.mouseDown(tool, { button: 0 });
		// Dragging off toward the menu is part of the gesture.
		fireEvent.mouseLeave(tool);
		act(() => vi.advanceTimersByTime(499));
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		act(() => vi.advanceTimersByTime(1));
		expect(screen.getByRole("menu")).toBeInTheDocument();
		fireEvent.mouseUp(screen.getByText("No Shrink"));
		act(() => completeMenuItemFlash("no-shrink"));
		pastTheDelay();
		expect(onPick).toHaveBeenCalledExactlyOnceWith("no-shrink");
		expect(onClick).not.toHaveBeenCalled();
	});

	it("leaves a click trigger's quick click, here or let go elsewhere, sticky", () => {
		vi.useFakeTimers();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={500}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		quickClick(button);
		pastTheDelay();
		expect(screen.getByRole("menu")).toBeInTheDocument();
		fireEvent.keyDown(document, { key: "Escape" });
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		fireEvent.mouseDown(button, { button: 0 });
		fireEvent.mouseUp(document.body);
		pastTheDelay();
		expect(screen.getByRole("menu")).toBeInTheDocument();
	});
});

describe("ClassicyBevelButton pop-up placement", () => {
	const at = { top: 100, bottom: 120, left: 50, right: 90 };
	const mockButtonRect = () =>
		vi
			.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect")
			.mockReturnValue({
				...at,
				width: 40,
				height: 20,
				x: at.left,
				y: at.top,
				toJSON: () => ({}),
			} as DOMRect);

	it("opens where the arrow points by default", () => {
		const spy = mockButtonRect();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="More"
				popupDirection="horizontal"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "More" }));
		const menu = screen.getByRole("menu");
		expect(menu.style.left).toBe("90px"); // to the right
		expect(menu.style.top).toBe("100px");
		spy.mockRestore();
	});

	it("popupPlacement overrides it — a right arrow can open below", () => {
		const spy = mockButtonRect();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Module"
				popupDirection="horizontal"
				popupPlacement="below"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Module" }));
		const menu = screen.getByRole("menu");
		expect(menu.style.left).toBe("50px"); // left edges aligned
		expect(menu.style.top).toBe("120px"); // under the button
		spy.mockRestore();
	});

	it("popupAnchorInset moves the edges the surface is placed against", () => {
		const spy = mockButtonRect();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Module"
				popupPlacement="below"
				popupAnchorInset={{ top: 3, left: -1 }}
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Module" }));
		const menu = screen.getByRole("menu");
		expect(menu.style.left).toBe("49px"); // onto the left separator
		expect(menu.style.top).toBe("120px"); // the bottom edge is unchanged
		spy.mockRestore();
	});

	// H 6.1: an inset read from the theme is computed when the surface opens,
	// from the button, once per opening, never per render.
	it("popupAnchorInset may be computed from the button as the surface opens", () => {
		const spy = mockButtonRect();
		const inset = vi.fn((button: HTMLElement) => ({
			top: 3,
			left: button.getAttribute("aria-label") === "Module" ? -2 : 0,
		}));
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Module"
				popupPlacement="below"
				popupAnchorInset={inset}
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		expect(inset).not.toHaveBeenCalled();
		quickClick(screen.getByRole("button", { name: "Module" }));
		const menu = screen.getByRole("menu");
		expect(menu.style.left).toBe("48px");
		expect(menu.style.top).toBe("120px");
		expect(inset).toHaveBeenCalledTimes(1);
		spy.mockRestore();
	});

	it("popupAlign centers a surface on the button", () => {
		const spy = mockButtonRect();
		// The panel measures itself: 20 x 10.
		const panelRect = vi
			.spyOn(HTMLDivElement.prototype, "getBoundingClientRect")
			.mockReturnValue({
				top: 0,
				bottom: 10,
				left: 0,
				right: 20,
				width: 20,
				height: 10,
				x: 0,
				y: 0,
				toJSON: () => ({}),
			} as DOMRect);
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Volume"
				popupPlacement="below"
				popupAlign="center"
				popupContent={<span>slider</span>}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Volume" }));
		const panel = screen.getByRole("dialog");
		expect(panel.style.left).toBe("60px"); // 50 + (40 - 20) / 2
		panelRect.mockRestore();
		spy.mockRestore();
	});
});

describe("ClassicyBevelButton when a press loses its pointer stream", () => {
	afterEach(() => vi.restoreAllMocks());

	it.each(
		POINTER_STREAM_LOSSES,
	)("closes a menu a held press is tracking, choosing nothing, on a %s", (loss) => {
		const onPick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(onPick)}
				popupHoldDelayMs={0}
			/>,
		);
		const button = screen.getByRole("button", { name: "Marquee" });
		fireEvent.mouseDown(button, { button: 0 });
		expect(screen.getByRole("menu")).toBeInTheDocument();
		losePointerStream(loss);
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(button).not.toHaveClass("pressed");
		fireEvent.mouseUp(document.body);
		expect(onPick).not.toHaveBeenCalled();
	});

	it.each(
		POINTER_STREAM_LOSSES,
	)("never opens the options of a press-and-hold lost before the delay, on a %s", async (loss) => {
		const onClick = vi.fn();
		render(
			<ClassicyBevelButton
				mode="push"
				aria-label="Lasso"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={20}
				onClickFunc={onClick}
			/>,
		);
		const tool = screen.getByRole("button", { name: "Lasso" });
		fireEvent.mouseDown(tool, { button: 0 });
		losePointerStream(loss);
		expect(tool).not.toHaveClass("pressed");
		await new Promise((resolve) => setTimeout(resolve, 40));
		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
	});

	it("leaves a sticky menu open: a click that ended is no gesture", () => {
		render(
			<ClassicyBevelButton
				mode="popup"
				aria-label="Marquee"
				menuItems={lassoItems(vi.fn())}
				popupHoldDelayMs={10_000}
			/>,
		);
		quickClick(screen.getByRole("button", { name: "Marquee" }));
		expect(screen.getByRole("menu")).toBeInTheDocument();
		losePointerStream("blur");
		expect(screen.getByRole("menu")).toBeInTheDocument();
	});

	it("watches the pointer stream only while a press lasts", async () => {
		const live = trackPointerStreamListeners();
		const { unmount } = render(
			<>
				<ClassicyBevelButton
					mode="popup"
					aria-label="Marquee"
					menuItems={lassoItems(vi.fn())}
					popupHoldDelayMs={10_000}
				/>
				<ClassicyBevelButton
					mode="push"
					aria-label="Lasso"
					menuItems={lassoItems(vi.fn())}
					popupHoldDelayMs={20}
				/>
			</>,
		);
		const marquee = screen.getByRole("button", { name: "Marquee" });
		const lasso = screen.getByRole("button", { name: "Lasso" });
		expect(live.size).toBe(0);
		// A click-trigger press, released: the menu stays open, unwatched.
		fireEvent.mouseDown(marquee, { button: 0 });
		expect(live.size).toBe(3);
		fireEvent.mouseUp(marquee, { button: 0 });
		expect(live.size).toBe(0);
		fireEvent.keyDown(document, { key: "Escape" });
		// A hold-trigger press released before the delay.
		fireEvent.mouseDown(lasso, { button: 0 });
		expect(live.size).toBe(3);
		fireEvent.mouseUp(lasso, { button: 0 });
		expect(live.size).toBe(0);
		// A hold that opens its options, released elsewhere.
		fireEvent.mouseDown(lasso, { button: 0 });
		await screen.findByRole("menu");
		expect(live.size).toBe(3);
		fireEvent.mouseUp(document.body);
		expect(live.size).toBe(0);
		// A hold released over an item, which then flashes before it runs.
		fireEvent.mouseDown(lasso, { button: 0 });
		await screen.findByRole("menu");
		fireEvent.mouseUp(screen.getByText("No Shrink"));
		expect(live.size).toBe(0);
		completeMenuItemFlash("no-shrink");
		// Lost, then unmounted mid-press.
		fireEvent.mouseDown(lasso, { button: 0 });
		losePointerStream("hidden");
		expect(live.size).toBe(0);
		fireEvent.mouseDown(lasso, { button: 0 });
		unmount();
		expect(live.size).toBe(0);
	});
});

// Plan 0020-w98 §3: the surface's optional `aside` (the Windows Start menu's
// banner), and the keyboard walking only the items a menu shows.
describe("ClassicyBevelButtonPopup", () => {
	const anchor = { top: 100, bottom: 120, left: 10, right: 40 };
	const Surface = (
		props: Partial<Parameters<typeof ClassicyBevelButtonPopup>[0]>,
	) => {
		const buttonRef = { current: null };
		return (
			<ClassicyBevelButtonPopup
				id="surface"
				anchor={anchor}
				side="below"
				buttonRef={buttonRef}
				onClose={vi.fn()}
				label="Surface"
				{...props}
			/>
		);
	};
	const nested: ClassicyMenuItem[] = [
		{ id: "one", title: "One", onClickFunc: vi.fn() },
		{
			id: "more",
			title: "More",
			menuChildren: [
				{ id: "more-a", title: "A", onClickFunc: vi.fn() },
				{ id: "more-b", title: "B", onClickFunc: vi.fn() },
			],
		},
		{ id: "two", title: "Two", onClickFunc: vi.fn() },
	];

	it("draws the same DOM with no aside: the menu, or the panel's content, alone", () => {
		render(<Surface menuItems={lassoItems(vi.fn())} />);
		const menu = screen.getByRole("menu", { name: "Surface" });
		expect(Array.from(menu.children, (el) => el.className)).toEqual([
			"classicyMenuWrapper",
		]);
		const { unmount } = render(
			<Surface id="panel" content={<input aria-label="Level" />} />,
		);
		const panel = screen.getByRole("dialog", { name: "Surface" });
		expect(Array.from(panel.children, (el) => el.tagName)).toEqual(["INPUT"]);
		unmount();
	});

	it("draws an aside as the surface's first child, before a menu or a panel's content", () => {
		const aside = <div className="banner" aria-hidden="true" />;
		render(<Surface menuItems={lassoItems(vi.fn())} aside={aside} />);
		const menu = screen.getByRole("menu", { name: "Surface" });
		expect(Array.from(menu.children, (el) => el.className)).toEqual([
			"banner",
			"classicyMenuWrapper",
		]);
		// The menu's items are still the surface's.
		expect(screen.getByRole("menuitemcheckbox", { name: "Shrink" })).toBe(
			menu.querySelector("#shrink"),
		);
		render(
			<Surface
				id="panel"
				content={<input aria-label="Level" />}
				aside={aside}
			/>,
		);
		const panel = screen.getByRole("dialog", { name: "Surface" });
		expect(
			Array.from(panel.children, (el) => el.className || el.tagName),
		).toEqual(["banner", "INPUT"]);
	});

	it("walks only the items shown: a closed submenu's are passed over", () => {
		render(<Surface menuItems={nested} focusFirstItem />);
		const menu = screen.getByRole("menu", { name: "Surface" });
		expect(classicyBevelPopupShownItems(menu).map((el) => el.id)).toEqual([
			"one",
			"more",
			"two",
		]);
		expect(document.getElementById("one")).toHaveFocus();
		fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
		expect(document.getElementById("more")).toHaveFocus();
		fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
		expect(document.getElementById("two")).toHaveFocus();
		fireEvent.keyDown(document.activeElement as Element, { key: "ArrowUp" });
		// Opened, its items show, so they are walked, in document order.
		fireEvent.keyDown(document.getElementById("more") as Element, {
			key: "Enter",
		});
		expect(classicyBevelPopupShownItems(menu).map((el) => el.id)).toEqual([
			"one",
			"more",
			"more-a",
			"more-b",
			"two",
		]);
		fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
		expect(document.getElementById("more-a")).toHaveFocus();
	});

	it("finds no item outside a surface", () => {
		expect(classicyBevelPopupShownItems(null)).toEqual([]);
	});

	// Plan 0020-w98: the Windows shell's Start menu and tray pop-ups take the
	// keyboard as Windows' menu loop does; every other surface is as before.
	const dimmedFirst: ClassicyMenuItem[] = [
		{ id: "status", title: "Status", disabled: true },
		{ id: "one", title: "One", onClickFunc: vi.fn() },
		{ id: "two", title: "Two", onClickFunc: vi.fn() },
	];

	it("without keyboard: walks the enabled items from inside, and closes after 15 s idle", () => {
		vi.useFakeTimers();
		try {
			const onClose = vi.fn();
			render(
				<Surface menuItems={dimmedFirst} onClose={onClose} focusFirstItem />,
			);
			const menu = screen.getByRole("menu", { name: "Surface" });
			expect(classicyBevelPopupShownItems(menu).map((el) => el.id)).toEqual([
				"one",
				"two",
			]);
			expect(document.getElementById("one")).toHaveFocus();
			fireEvent.keyDown(document.activeElement as Element, {
				key: "ArrowUp",
			});
			expect(document.getElementById("two")).toHaveFocus();
			// From outside the menu the arrows are left alone.
			(document.activeElement as HTMLElement).blur();
			const down = fireEvent.keyDown(document.body, { key: "ArrowDown" });
			expect(down).toBe(true);
			expect(document.body).toHaveFocus();
			act(() => {
				vi.advanceTimersByTime(15_000);
			});
			expect(onClose).toHaveBeenCalled();
		} finally {
			vi.useRealTimers();
		}
	});

	it("with keyboard: walks dimmed items too, from anywhere, and never closes for idleness", () => {
		vi.useFakeTimers();
		try {
			const onClose = vi.fn();
			render(<Surface menuItems={dimmedFirst} onClose={onClose} keyboard />);
			const menu = screen.getByRole("menu", { name: "Surface" });
			expect(
				classicyBevelPopupShownItems(menu, { dimmed: true }).map((el) => el.id),
			).toEqual(["status", "one", "two"]);
			// Nothing is selected until an arrow: Down the first item, dimmed
			// or not, Up the last.
			expect(document.body).toHaveFocus();
			fireEvent.keyDown(document.body, { key: "ArrowDown" });
			expect(document.getElementById("status")).toHaveFocus();
			fireEvent.keyDown(document.activeElement as Element, {
				key: "ArrowDown",
			});
			expect(document.getElementById("one")).toHaveFocus();
			fireEvent.keyDown(document.activeElement as Element, {
				key: "ArrowUp",
			});
			expect(document.getElementById("status")).toHaveFocus();
			(document.activeElement as HTMLElement).blur();
			fireEvent.keyDown(document.body, { key: "ArrowUp" });
			expect(document.getElementById("two")).toHaveFocus();
			act(() => {
				vi.advanceTimersByTime(60_000);
			});
			expect(onClose).not.toHaveBeenCalled();
			fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
			expect(onClose).toHaveBeenCalled();
		} finally {
			vi.useRealTimers();
		}
	});

	it("with keyboard and focusFirstItem: focuses the first item, dimmed or not", () => {
		render(<Surface menuItems={dimmedFirst} keyboard focusFirstItem />);
		expect(document.getElementById("status")).toHaveFocus();
	});

	// Plan 0020-w98 §2: a surface flush on the bounds' bottom (the taskbar
	// band's top edge, where the Windows shell's Start menu and tray pop-ups
	// sit) keeps its menu whole under `menuScrollMargin={0}`; without it the
	// menu's scroll cap keeps the pop-up menus' 4 px off the edge, as before,
	// and a menu that fits there flush scrolls by that much. jsdom lays
	// nothing out: the surface and its list share one stubbed 160 × 200 box.
	describe("menuScrollMargin", () => {
		const MENU = { width: 160, height: 200 };
		// Below the bottom of the viewport (the bounds here): the surface
		// flips above it and is pinned flush on the bounds' bottom.
		const below = () => ({
			top: window.innerHeight + 2,
			bottom: window.innerHeight + 24,
			left: 10,
			right: 40,
		});
		const listOf = (surface: Element) =>
			surface.querySelector(
				":scope > .classicyMenuWrapper > ul",
			) as HTMLElement;

		beforeEach(() => {
			vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
				function (this: Element) {
					const surface = this.closest(".classicyBevelButtonPopup");
					if (
						surface &&
						(this === surface || (this.tagName === "UL" && !this.closest("li")))
					) {
						const { left, top } = (surface as HTMLElement).style;
						return DOMRect.fromRect({
							x: Number.parseFloat(left) || 0,
							y: Number.parseFloat(top) || 0,
							width: MENU.width,
							height: MENU.height,
						});
					}
					return DOMRect.fromRect({ x: 0, y: 0, width: 0, height: 0 });
				},
			);
			const computed = window.getComputedStyle;
			vi.spyOn(window, "getComputedStyle").mockImplementation(
				(el: Element, pseudo?: string | null) =>
					pseudo
						? ({ content: "none" } as unknown as CSSStyleDeclaration)
						: computed.call(window, el),
			);
		});

		afterEach(() => vi.restoreAllMocks());

		it("leaves the pop-up menus' margin without it: a menu flush on the bottom scrolls by it", () => {
			render(<Surface menuItems={lassoItems(vi.fn())} anchor={below()} />);
			const surface = screen.getByRole("menu", { name: "Surface" });
			expect(Number.parseFloat(surface.style.top)).toBe(
				window.innerHeight - MENU.height,
			);
			const list = listOf(surface);
			expect(list).toHaveClass("classicyMenuListScrolls");
			expect(list.style.maxHeight).toBe(`${MENU.height - 4}px`);
		});

		it("keeps the menu whole flush on the bottom under a margin of 0", () => {
			render(
				<Surface
					menuItems={lassoItems(vi.fn())}
					anchor={below()}
					menuScrollMargin={0}
				/>,
			);
			const surface = screen.getByRole("menu", { name: "Surface" });
			expect(Number.parseFloat(surface.style.top)).toBe(
				window.innerHeight - MENU.height,
			);
			const list = listOf(surface);
			expect(list).not.toHaveClass("classicyMenuListScrolls");
			expect(list.style.maxHeight).toBe("");
			// The surface's DOM is the same: the margin is no element.
			expect(Array.from(surface.children, (el) => el.className)).toEqual([
				"classicyMenuWrapper",
			]);
		});
	});
});

// The remaining chapters' audit's 12.13 (WIG Ch.12 "Status Bar Messages",
// pp.276-277): under `layout.menu.itemHelp` "statusBar" a bevel button's
// pop-up menu gives the menus' status text in a window, whose status bar
// it belongs to, and none outside any (the taskbar's Start menu and tray,
// the Control Strip's pop-ups).
describe("ClassicyBevelButton pop-up menu and the status text", () => {
	afterEach(() => {
		resetClassicyMenuStatusTextForTests();
		resetClassicyAppearancePackagesForTests();
	});
	const Status = () => (
		<output data-testid="status">
			{useClassicyMenuStatusText() ?? "(none)"}
		</output>
	);
	const helpItems: ClassicyMenuItem[] = [
		{ id: "shrink", title: "Shrink", balloon: { content: "Shrinks it." } },
	];

	it.each([
		["in a window", true, "Shrinks it."],
		["outside any window", undefined, "(none)"],
	])("gives the highlighted item's help %s", (_, active, expected) => {
		registerClassicyAppearancePackage({
			id: "windows-popups",
			name: "Windows pop-ups",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "windows-popups-default",
				package: "windows-popups",
			},
			layout: windows98.layout as never,
		});
		render(
			<ClassicyWindowActiveContext.Provider value={active}>
				<Status />
				<ClassicyBevelButton
					mode="popup"
					aria-label="Marquee"
					menuItems={helpItems}
					popupHoldDelayMs={10_000}
				/>
			</ClassicyWindowActiveContext.Provider>,
		);
		quickClick(screen.getByRole("button", { name: "Marquee" }));
		fireEvent.mouseOver(document.getElementById("shrink") as HTMLElement);
		expect(screen.getByTestId("status")).toHaveTextContent(expected);
	});
});
