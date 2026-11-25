import "./FinderOpenWith.scss";
import {
	type FC as FunctionalComponent,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	type ClassicyAppIdentityOverrides,
	classicyAppIdentityFrom,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { classicyFinderCanOpenWith } from "@/SystemFolder/Finder/FinderContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { isClassicyAppMounted } from "@/SystemFolder/SystemResources/App/ClassicyMountedApps";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import {
	useFocusTrap,
	useKeyboardEquivalents,
} from "@/SystemFolder/SystemResources/Keyboard/useKeyboardEquivalents";
import { ClassicyListBox } from "@/SystemFolder/SystemResources/ListBox/ClassicyListBox";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyWindowSelfPadding } from "@/SystemFolder/SystemResources/Window/ClassicyWindowSelfPadding";

const FINDER_APP_ID = "Finder.app";
/** The dialog's window id, and its alert's when no application can open. */
export const FINDER_OPEN_WITH_WINDOW_ID = "finder_open_with";

/**
 * The applications offered to open a document, by id: every mounted one the
 * Finder's open-with routing can hand a document (`classicyFinderCanOpenWith`),
 * read once, when the dialog opens.
 */
const openWithAppIds = (): string[] => {
	const ds = useAppManager.getState();
	return Object.keys(ds.System.Manager.Applications.apps).filter(
		(id) => isClassicyAppMounted(id) && classicyFinderCanOpenWith(ds, id),
	);
};

/** Each application as the active package shows it, by name, as 8.1's list. */
const openWithChoices = (
	ids: string[],
	overrides: ClassicyAppIdentityOverrides,
) => {
	const apps = useAppManager.getState().System.Manager.Applications.apps;
	return ids
		.filter((id) => apps[id] !== undefined)
		.map((id) => {
			const shown = classicyAppIdentityFrom(overrides, id, {
				name: apps[id].name,
				icon: apps[id].icon,
			});
			return { value: id, label: shown.name, icon: shown.icon };
		})
		.sort((a, b) =>
			a.label.localeCompare(b.label, undefined, { sensitivity: "base" }),
		);
};

/**
 * The Finder's answer to a document no application opens
 * (`data.openWith`), as Mac OS 8.1's Mac OS Easy Open put it (Infinite Mac,
 * fix round 3 of the feature-review integration, re-review 2, R2-2): a
 * non-movable modal dialog box with the caution icon, "Could not find the
 * application program that created the document named “…” ." (a space
 * before the period, as 8.1 sets it), a list of
 * the applications that can open it, "Show only recommended choices"
 * (checked and dimmed: no application is recommended for a document none
 * opens) and Cancel / Open, Open the default and dimmed until a choice.
 * A choice opens on Open, Return or a double-click; Cancel, Escape or
 * Command-period opens nothing. With no application to offer, the Finder's
 * own stop alert, as 8.1 showed with Easy Open's translation off. The 8.1
 * captures it follows are in
 * `packages/appearance/platinum/resources/screenshots/easy-open/` (the
 * dialog, a selection, the arrow keys, Tab and Shift-Tab, Escape, the
 * application chosen in front, the Finder's alert).
 */
export const FinderOpenWith: FunctionalComponent<{ path: string }> = ({
	path,
}) => {
	const dispatch = useAppManagerDispatch();
	const overrides = useClassicyAppIdentityOverrides();
	const caution = useClassicyAsset("icons", "system.warn") ?? "";
	const [ids] = useState(openWithAppIds);
	const choices = useMemo(
		() => openWithChoices(ids, overrides),
		[ids, overrides],
	);
	const name = path.slice(path.lastIndexOf(":") + 1);

	const [selected, setSelected] = useState<string | undefined>(undefined);
	// Read by the list's activation, which can follow its click in the same
	// gesture (a double-click), before a render.
	const selectedRef = useRef<string | undefined>(undefined);

	// The dialog is answered once: Return reaches both the dialog's own key
	// listener and the list's activation, and where no render falls between
	// them (a script's or an automation's key, jsdom) both opened the
	// document (findings 4 and 26, C5). Each question mounts a new dialog
	// (keyed on its path), so a new one can be answered.
	const answeredRef = useRef(false);
	const open = useCallback(
		(appId: string | undefined) => {
			if (appId === undefined || answeredRef.current) return;
			answeredRef.current = true;
			dispatch({
				type: "ClassicyAppFinderOpenWith",
				path,
				app: { id: appId },
			});
		},
		[dispatch, path],
	);
	const cancel = useCallback(() => {
		if (answeredRef.current) return;
		answeredRef.current = true;
		dispatch({ type: "ClassicyAppFinderOpenWithCancel" });
	}, [dispatch]);

	const contentRef = useRef<HTMLDivElement | null>(null);
	const listFocusRef = useRef<HTMLElement | null>(null);
	const messageId = useId();
	const promptId = useId();

	// The list holds the keyboard on open, as 8.1's did (typing selects).
	useLayoutEffect(() => {
		listFocusRef.current =
			contentRef.current?.querySelector<HTMLElement>(
				'[role="option"][tabindex="0"]',
			) ?? null;
	}, []);
	// The dialog's own keys; the alert (no application to offer) has its own.
	const asking = choices.length > 0;
	useKeyboardEquivalents({
		onDefault: () => open(selectedRef.current),
		onCancel: cancel,
		enabled: asking,
		targetRef: contentRef,
	});
	useFocusTrap({
		ref: contentRef,
		enabled: asking,
		autoFocus: true,
		initialFocusRef: listFocusRef,
	});
	// Tab and Shift-Tab select the first application and keep the keyboard
	// in the list, as 8.1's dialog does (its Tab never moves to a button;
	// finding 5). Caught on the way down, before the list and the focus trap
	// see the key.
	useEffect(() => {
		const node = contentRef.current;
		if (!asking || !node) return;
		const onTab = (e: KeyboardEvent) => {
			if (e.key !== "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
			e.preventDefault();
			e.stopPropagation();
			const first = choices[0];
			if (first === undefined) return;
			selectedRef.current = first.value;
			setSelected(first.value);
			node.querySelector<HTMLElement>('[role="option"]')?.focus();
		};
		node.addEventListener("keydown", onTab, true);
		return () => node.removeEventListener("keydown", onTab, true);
	}, [asking, choices]);

	if (!asking) {
		return (
			<ClassicyAlert
				id={FINDER_OPEN_WITH_WINDOW_ID}
				appId={FINDER_APP_ID}
				alertType={"stop"}
				label={`The document “${name}” could not be opened, because the application program that created it could not be found.`}
				buttons={[{ id: "ok", label: "OK", role: "default" }]}
				onClose={cancel}
			/>
		);
	}

	return (
		<ClassicyWindow
			id={FINDER_OPEN_WITH_WINDOW_ID}
			appId={FINDER_APP_ID}
			// Each package sizes and draws Easy Open's box (Platinum: 8.1's 437 px,
			// white, in its own frame; finding 13). A fixed modal opened at
			// "center", it takes the shared alert and dialog placement.
			className={"finderOpenWithWindow"}
			title={""}
			hideIcon={true}
			closable={false}
			resizable={false}
			zoomable={false}
			collapsable={false}
			scrollable={false}
			modal={true}
			movable={false}
			initialSize={[0, 0]}
			initialPosition={["center", "center"]}
			analyticsExclude
		>
			{/* Pads its own root, so its window is marked self-padded. */}
			<ClassicyWindowSelfPadding rootRef={contentRef}>
				<div
					ref={contentRef}
					className={"finderOpenWith"}
					role="dialog"
					aria-modal="true"
					aria-labelledby={messageId}
					aria-describedby={promptId}
				>
					<div className={"finderOpenWithTop"}>
						<div className={"finderOpenWithIcon"}>
							<img src={caution} alt="Caution" />
						</div>
						<div className={"finderOpenWithText"}>
							<p id={messageId}>
								{/* 8.1 sets a space before the period (finding 15). */}
								{`Could not find the application program that created the document named “${name}” .`}
							</p>
							<p id={promptId}>
								To open the document, select an alternate program, with or
								without translation:
							</p>
						</div>
					</div>
					<ClassicyListBox
						id={`${FINDER_OPEN_WITH_WINDOW_ID}_list`}
						className={"finderOpenWithList"}
						options={choices}
						selected={selected === undefined ? [] : [selected]}
						visibleRows={6}
						onChangeFunc={(values) => {
							selectedRef.current = values[0];
							setSelected(values[0]);
						}}
						// A double-click, or Return on the selected row; Return on a
						// row the keyboard rests on with nothing chosen opens nothing.
						onActivateFunc={(value) => {
							if (selectedRef.current === value) open(value);
						}}
					/>
					<ClassicyCheckbox
						id={`${FINDER_OPEN_WITH_WINDOW_ID}_recommended`}
						label={"Show only recommended choices"}
						checked={true}
						disabled={true}
					/>
					<div className={"finderOpenWithButtons"}>
						<ClassicyButton onClickFunc={cancel}>Cancel</ClassicyButton>
						<ClassicyButton
							isDefault={true}
							disabled={selected === undefined}
							onClickFunc={(e) => {
								// The click has done its work: bubbling on to the
								// Finder's application container, it brought the
								// Finder forward again over the application chosen
								// (findings 6 and 22, C1).
								e.stopPropagation();
								open(selected);
							}}
						>
							Open
						</ClassicyButton>
					</div>
				</div>
			</ClassicyWindowSelfPadding>
		</ClassicyWindow>
	);
};
