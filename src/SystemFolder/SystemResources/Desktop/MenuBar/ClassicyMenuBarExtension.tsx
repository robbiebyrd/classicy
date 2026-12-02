import "./ClassicyMenuBarExtension.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { ClassicyContextualMenu } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenu";
import { useClassicyModalMenuState } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyModalMenus";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	keepClassicyKeyboardOnPress,
	useClassicyMenuKeyboardReturn,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuKeyboardReturn.internal";

export interface ClassicyMenuBarExtensionProps {
	/** Unique id; also names the item's dropdown menu. */
	id: string;
	/** CSS flex `order` among the menu bar's extension items. Defaults to `0`. */
	order?: number;
	/** Icon drawn in the menu bar when no `children` are given. */
	icon?: string;
	/** Accessible name of the item's button (and the icon's alt text). */
	title?: string;
	/** Menu dropped down below the item when it is clicked. */
	menuItems?: ClassicyMenuItem[];
	/** Called on every click, whether or not the item has a menu. */
	onClick?: () => void;
	/** Custom item content, drawn instead of `icon`. */
	children?: ReactNode;
	/** Extra class names, merged onto the item's `<li>` after the component's own. */
	className?: string;
	/** Inline style, merged onto the item's `<li>` after the component's own (`order`). */
	style?: CSSProperties;
}

/**
 * Adds an item to the right-hand side of the menu bar, to the left of the
 * clock — the place for an app's status icon or account menu. Use it instead of
 * a raw `<menu>` for menu-bar items.
 *
 * Render it anywhere inside a `ClassicyDesktop` (typically inside your
 * `ClassicyApp`): it portals into the menu bar's `#classicyDesktopMenuExtensions`
 * region, and renders nothing when that region is not in the document — as
 * under an Appearance Package whose `layout.menuBar.placement` is `"window"`,
 * which draws no screen bar. It looks the region up again whenever the
 * package layout's placement changes, so it reappears when the bar does; a
 * bar forced to `placement="screen"` under a window-placement package is not
 * re-queried. The item
 * is a real `<button>`, so Enter and Space activate it. With `menuItems`, a
 * click drops a Platinum menu below the item, which closes on a selection or a
 * click outside. The menu hangs from the item's left side, or, where that
 * would pass the desktop's right edge, with its right side under the item's
 * right side, as a menu bar title's pull-down does; one still too wide is
 * pinned inside the desktop. Under a fixed modal (an alert, or a dialog the
 * user cannot move) the item is dimmed and does nothing, as the Apple and
 * Application menus are (Mac OS 8.1; HIGOS7 1995 p. 191); under a movable
 * one it stays, as the system's Keyboard menu does (p. 187).
 *
 * ```tsx
 * <ClassicyMenuBarExtension id="myapp_menu" order={1} title={appName} menuItems={items}>
 *   <img src={appIcon} alt={appName} />
 * </ClassicyMenuBarExtension>
 * ```
 */
export const ClassicyMenuBarExtension: FunctionalComponent<
	ClassicyMenuBarExtensionProps
> = ({
	id,
	order = 0,
	icon,
	title,
	menuItems,
	onClick,
	children,
	className,
	style,
}) => {
	const [regionNode, setRegionNode] = useState<HTMLElement | null>(null);
	const itemRef = useRef<HTMLLIElement>(null);
	const [open, setOpen] = useState(false);
	// A menu never has the keyboard: when the pull-down closes, the active
	// window takes its focus back from the page or the item.
	useClassicyMenuKeyboardReturn(open, itemRef);
	// The item's box when it opened its menu: the menu hangs from its left
	// side, or with its right side under the item's right side where that
	// would pass the desktop's edge, as a menu bar title's pull-down does.
	const [anchor, setAnchor] = useState({ left: 0, bottom: 0, right: 0 });

	const hasMenu = !!menuItems && menuItems.length > 0;

	// Dimmed while a fixed modal is up (an open menu goes with it).
	const dimmed = useClassicyModalMenuState()?.fixed === true;
	useEffect(() => {
		if (dimmed) setOpen(false);
	}, [dimmed]);

	// The region is the screen bar's: a package with menus in each window
	// removes it, and a switch back renders a new one. Look it up again
	// whenever the placement changes (effects run after the bar's commit), so
	// the item never stays portaled into a detached region.
	const placement = useClassicyAppearanceLayout().menuBar.placement;
	// biome-ignore lint/correctness/useExhaustiveDependencies: placement is the trigger; the lookup reads the DOM the bar just committed
	useEffect(() => {
		setRegionNode(document.getElementById("classicyDesktopMenuExtensions"));
	}, [placement]);

	const activate = () => {
		if (dimmed) return;
		if (hasMenu) {
			const rect = itemRef.current?.getBoundingClientRect();
			if (rect)
				setAnchor({ left: rect.left, bottom: rect.bottom, right: rect.right });
			// Open (not toggle): ClassicyContextualMenu owns outside-click /
			// selection close via onClose.
			setOpen(true);
		}
		onClick?.();
	};

	if (!regionNode) return null;

	const item = (
		<li
			ref={itemRef}
			className={classNames(
				"classicyMenuItem",
				"classicyDesktopMenuExtension",
				classicyStateClasses({ disabled: dimmed }),
				className,
			)}
			style={{ order, ...style }}
			// Portaled into the bar from outside its React tree, so the bar's
			// own handler never hears this press: a press on the button moves
			// no focus either (the menu bar never has the keyboard). Its
			// keyboard path, Tab then Return or Space, is unchanged.
			onMouseDown={keepClassicyKeyboardOnPress}
		>
			{/* A real <button> gives native Enter/Space activation and a clean
			    accessible name without an interactive role on the <li>. */}
			<button
				type="button"
				className={"classicyDesktopMenuExtensionTrigger"}
				aria-label={title}
				disabled={dimmed}
				onClick={activate}
			>
				{children ??
					(icon ? (
						<ClassicyIconImage src={icon} alt={title ?? ""} dimmed={dimmed} />
					) : null)}
			</button>
		</li>
	);

	const desktop = document.getElementById("classicyDesktop") ?? document.body;

	return (
		<>
			{createPortal(item, regionNode)}
			{open &&
				hasMenu &&
				!dimmed &&
				createPortal(
					<ClassicyContextualMenu
						name={`menubar-ext-${id}`}
						menuItems={menuItems as ClassicyMenuItem[]}
						position={[anchor.left, anchor.bottom]}
						flipLeftTo={anchor.right}
						onClose={() => setOpen(false)}
					/>,
					desktop,
				)}
		</>
	);
};
