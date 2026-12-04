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
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { classicyFinderOpenWithOffered } from "@/SystemFolder/Finder/FinderContext";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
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
 * Finder's open-with routing can hand a document
 * (`classicyFinderOpenWithOffered`, the reducer's own list), read once, when
 * the dialog opens.
 */
const openWithAppIds = (): string[] =>
	classicyFinderOpenWithOffered(useAppManager.getState());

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
 * Command-period opens nothing. The application remembered for the
 * document's kind, when the Finder asks anyway ('Always show dialog box'),
 * is selected (`selected`), Open enabled. With no application to offer,
 * Easy Open's own stop alert, in its white box, with its second paragraph
 * (8.1 with Easy Open on); with Easy Open's translation off
 * (`finderAlert`), the Finder's own stop alert instead. The 8.1 captures it
 * follows are in `packages/appearance/platinum/resources/screenshots/easy-open/`
 * (the dialog, a selection, the arrow keys, Tab and Shift-Tab, Escape, the
 * application chosen in front, the remembered application selected, both
 * alerts, the control panel).
 */
export const FinderOpenWith: FunctionalComponent<{
	path: string;
	/** The application remembered for the document's kind: selected on open. */
	selected?: string;
	/** Easy Open's translation is off: the Finder's own stop alert. */
	finderAlert?: boolean;
}> = ({ path, selected: remembered, finderAlert = false }) => {
	const dispatch = useAppManagerDispatch();
	const player = useSoundDispatch();
	const overrides = useClassicyAppIdentityOverrides();
	const caution = useClassicyAsset("icons", "system.warn") ?? "";
	const stop = useClassicyAsset("icons", "system.error") ?? "";
	const [ids] = useState(openWithAppIds);
	const choices = useMemo(
		() => openWithChoices(ids, overrides),
		[ids, overrides],
	);
	const name = path.slice(path.lastIndexOf(":") + 1);

	// The remembered application, when it is among the choices, is selected
	// and Open enabled (8.1 with 'Always show dialog box' on).
	const [initialSelected] = useState(() =>
		remembered !== undefined && ids.includes(remembered)
			? remembered
			: undefined,
	);
	const [selected, setSelected] = useState<string | undefined>(initialSelected);
	// Read by the list's activation, which can follow its click in the same
	// gesture (a double-click), before a render.
	const selectedRef = useRef<string | undefined>(initialSelected);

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
	const okRef = useRef<HTMLButtonElement | null>(null);
	const messageId = useId();
	const promptId = useId();

	// The list holds the keyboard on open, as 8.1's did (typing selects), on
	// the remembered application when one is selected (in view).
	useLayoutEffect(() => {
		listFocusRef.current =
			contentRef.current?.querySelector<HTMLElement>(
				'[role="option"][aria-selected="true"]',
			) ??
			contentRef.current?.querySelector<HTMLElement>(
				'[role="option"][tabindex="0"]',
			) ??
			null;
	}, []);
	// The dialog's own keys, and Easy Open's alert's (no application to
	// offer: Return is OK); the Finder's alert has its own.
	const asking = !finderAlert && choices.length > 0;
	const easyOpenAlert = !finderAlert && choices.length === 0;
	useKeyboardEquivalents({
		onDefault: () => (asking ? open(selectedRef.current) : cancel()),
		onCancel: asking ? cancel : undefined,
		enabled: !finderAlert,
		targetRef: contentRef,
	});
	useFocusTrap({
		ref: contentRef,
		enabled: !finderAlert,
		autoFocus: true,
		initialFocusRef: asking ? listFocusRef : okRef,
	});
	// An alert sounds as it opens, as the Finder's does (its error window).
	useEffect(() => {
		if (easyOpenAlert) player({ type: "ClassicySoundPlayError" });
	}, [easyOpenAlert, player]);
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

	const couldNotOpen = `The document “${name}” could not be opened, because the application program that created it could not be found.`;

	if (finderAlert) {
		// Mac OS 8.1 with Easy Open's translation off: the Finder's own stop
		// alert, its first sentence alone
		// (resources/screenshots/easy-open/81-easy-open-translation-off-alert.png).
		return (
			<ClassicyAlert
				id={FINDER_OPEN_WITH_WINDOW_ID}
				appId={FINDER_APP_ID}
				alertType={"stop"}
				label={couldNotOpen}
				buttons={[{ id: "ok", label: "OK", role: "default" }]}
				onClose={cancel}
			/>
		);
	}

	if (easyOpenAlert) {
		// Mac OS 8.1 with Easy Open on and no application to offer: Easy
		// Open's own stop alert, in the white box its dialog uses (380 x 170,
		// `dialog.openWithAlertWidth`), the 1-bit stop sign, both paragraphs
		// in the system font, and OK
		// (resources/screenshots/easy-open/81-easy-open-no-application-alert.png;
		// finder round 3, finder 3).
		return (
			<ClassicyWindow
				id={FINDER_OPEN_WITH_WINDOW_ID}
				appId={FINDER_APP_ID}
				className={"finderOpenWithAlertWindow"}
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
						className={"finderOpenWith finderOpenWithAlert"}
						role="alertdialog"
						aria-modal="true"
						aria-labelledby={messageId}
						aria-describedby={promptId}
					>
						<div className={"finderOpenWithTop"}>
							<div className={"finderOpenWithIcon"}>
								<img src={stop} alt="Stop" />
							</div>
							<div className={"finderOpenWithText"}>
								<p id={messageId}>{couldNotOpen}</p>
								<p id={promptId}>
									Could not find a translation extension with appropriate
									translators.
								</p>
							</div>
						</div>
						<div className={"finderOpenWithButtons"}>
							<ClassicyButton ref={okRef} isDefault={true} onClickFunc={cancel}>
								OK
							</ClassicyButton>
						</div>
					</div>
				</ClassicyWindowSelfPadding>
			</ClassicyWindow>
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
