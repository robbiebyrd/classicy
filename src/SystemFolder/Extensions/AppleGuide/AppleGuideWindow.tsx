import "./AppleGuide.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type ReactNode,
	useCallback,
	useMemo,
	useState,
	useSyncExternalStore,
} from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { getAppWindow } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppWindows";
import {
	APPLE_GUIDE_APP_ID,
	isAppleGuideData,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import {
	appleGuideWindowId,
	getAppleGuideTopic,
	type HelpTopic,
	subscribeAppleGuideTopics,
} from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import { appleGuideWindowPlacement } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideWindowPlacement.internal";
import {
	ClassicyAssistant,
	type ClassicyAssistantPage,
} from "@/SystemFolder/SystemResources/Assistant/ClassicyAssistant";
import {
	ClassicyWindow,
	type ClassicyWindowPositionX,
	type ClassicyWindowPositionY,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

// Module-level, so the window's size memos keep one identity.
const CONTENT_SIZED: [number, number] = [0, 0];

// A topic's pages, live ones (`usePages`) read through the hook each render.
const useNoLivePages = (): ReactNode[] | undefined => undefined;

// A key per registered topic object: a topic re-registered under its id is a
// new object, so its pages (and the hooks a live topic's `usePages` runs)
// mount afresh rather than run another topic's hooks in the same component.
const topicKeys = new WeakMap<HelpTopic, number>();
let lastTopicKey = 0;
const topicKey = (topic: HelpTopic): number => {
	let key = topicKeys.get(topic);
	if (key === undefined) {
		lastTopicKey += 1;
		key = lastTopicKey;
		topicKeys.set(topic, key);
	}
	return key;
};

type AppleGuideTopicPagesProps = {
	topic: HelpTopic;
	/** The stored page, clamped to the pages there are. */
	page: number;
	onPageChange: (page: number) => void;
};

/**
 * One topic's pages in the assistant. Keyed by the topic object
 * (`topicKey`), so one mount runs one topic's hooks: its `usePages`, read
 * once as it mounts, is the hook called on every render of this mount.
 */
const AppleGuideTopicPages: FunctionalComponent<AppleGuideTopicPagesProps> = ({
	topic,
	page: storedPage,
	onPageChange,
}) => {
	const [usePages] = useState(() => topic.usePages ?? useNoLivePages);
	const livePages = usePages();
	const topicPages: HelpTopic["pages"] = livePages ?? topic.pages;
	const lastIndex = topicPages.length - 1;
	// A live topic can lose pages while it is open (its list got shorter):
	// the stored page is then its last.
	const page = Math.max(0, Math.min(storedPage, lastIndex));
	// Apple Guide names the whole TOPIC, not each page: the header band reads
	// the same all the way through, unlike an assistant's per-step titles.
	// The end marker only closes out the final page.
	const assistantPages: ClassicyAssistantPage[] = topicPages.map(
		(body, index) => ({
			title: topic.title,
			content: (
				<>
					{body}
					{index === lastIndex && <p className="appleGuideEnd">- End -</p>}
				</>
			),
		}),
	);
	return (
		<ClassicyAssistant
			pages={assistantPages}
			page={page}
			onPageChange={onPageChange}
		/>
	);
};

type AppleGuideWindowProps = {
	/**
	 * Id of a topic registered with `registerAppleGuideTopic`. Also derives the
	 * window id (`apple_guide_<topicId>`). Unknown ids render nothing.
	 */
	topicId: string;
	/** Extra class names, forwarded to the topic's `ClassicyWindow` root. */
	className?: string;
	/** Inline style, forwarded to the topic's `ClassicyWindow` root. */
	style?: CSSProperties;
};

/**
 * One Apple Guide help topic in its own window: the Mac OS 8 step-by-step
 * help system behind the Help menu (its "About Balloon Help…" item opens the
 * built-in topic). The topic's `title` heads every page, its `pages` are
 * paged with the assistant's arrows, and the last page ends with "- End -".
 *
 * You normally do not render this yourself: `ClassicyDesktop` mounts the
 * `AppleGuide` extension, which renders one of these per open topic. Register
 * a topic at module scope and open it by dispatching
 * `APPLE_GUIDE_SHOW_TOPIC_EVENT`:
 *
 * ```tsx
 * registerAppleGuideTopic({ id: "my-app-basics", title: "My App Basics",
 *   pages: [<p>Step one…</p>, <p>Step two…</p>] });
 * dispatch({ type: APPLE_GUIDE_SHOW_TOPIC_EVENT, topicId: "my-app-basics" });
 * ```
 *
 * Under the hood it is a `ClassicyAssistant` driven in controlled mode: the
 * page index lives in the AppManager store (`AppleGuide.app`'s `data.pages`,
 * so the position in a topic survives a reload), the assistant renders the
 * stored page and reports arrow clicks back as `ClassicyAppAppleGuideSetPage`.
 * Showing a topic again restarts it at page 1; the close box dispatches
 * `ClassicyAppAppleGuideCloseTopic`.
 */
export const AppleGuideWindow: FunctionalComponent<AppleGuideWindowProps> = ({
	topicId,
	className,
	style,
}) => {
	const dispatch = useAppManagerDispatch();
	const rawData = useAppManager(
		(s) => s.System.Manager.Applications.apps[APPLE_GUIDE_APP_ID]?.data,
	);
	// Live: a topic registered or replaced while its window is open shows.
	const readTopic = useCallback(() => getAppleGuideTopic(topicId), [topicId]);
	const topic = useSyncExternalStore(
		subscribeAppleGuideTopics,
		readTopic,
		readTopic,
	);
	// Small, in the lower-left corner of the desktop it opens in, as 8.1
	// opens a guide (`appleGuideWindowPlacement`): placed by its bottom edge,
	// since the window is sized by its content (AppleGuide.scss) inside
	// whatever windoid the package draws.
	const theme = useAppManager((s) => s.System.Manager.Appearance?.activeTheme);
	// A topic's window reopens where it was left, as 8.1's does: its record
	// (kept while the topic is closed) holds the place, and the window is
	// then given that place as plain numbers, so it is never put back in the
	// corner. Read once, as the window mounts.
	const [leftAt] = useState(() =>
		// A store-mocking test has no `getState`: the topic is then new.
		typeof useAppManager.getState === "function"
			? getAppWindow(
					useAppManager.getState().System.Manager.Applications.apps[
						APPLE_GUIDE_APP_ID
					],
					appleGuideWindowId(topicId),
				)?.position
			: undefined,
	);
	const position = useMemo<
		[ClassicyWindowPositionX, ClassicyWindowPositionY]
	>(() => {
		if (leftAt) return [leftAt[0], leftAt[1]];
		const { left, bottom } = appleGuideWindowPlacement(theme);
		return [left, { bottom }];
	}, [theme, leftAt]);

	const normalizedData = rawData ?? {};
	const data = isAppleGuideData(normalizedData) ? normalizedData : {};

	if (!topic) return null;

	return (
		<ClassicyWindow
			id={appleGuideWindowId(topicId)}
			appId={APPLE_GUIDE_APP_ID}
			className={classNames("appleGuideWindowFrame", className)}
			style={style}
			// A windoid, as 8.1 draws a guide: the thin drag bar with no title,
			// its close box at the left, its zoom and collapse boxes at the
			// right. It floats over every app's windows (the floating layer).
			windowType="utility"
			alwaysOnTop={true}
			hideIcon={true}
			closable={true}
			zoomable={true}
			collapsable={true}
			resizable={false}
			scrollable={false}
			// Sized by its content: the topic's content area is the theme's
			// 341 × 146 (AppleGuide.scss), the windoid around it the package's.
			initialSize={CONTENT_SIZED}
			initialPosition={position}
			onCloseFunc={() =>
				dispatch({
					type: "ClassicyAppAppleGuideCloseTopic",
					app: { id: APPLE_GUIDE_APP_ID },
					topicId,
				})
			}
		>
			<div className="appleGuideWindow">
				<AppleGuideTopicPages
					key={topicKey(topic)}
					topic={topic}
					page={data.pages?.[topicId] ?? 0}
					onPageChange={(next) =>
						dispatch({
							type: "ClassicyAppAppleGuideSetPage",
							app: { id: APPLE_GUIDE_APP_ID },
							topicId,
							page: next,
						})
					}
				/>
			</div>
		</ClassicyWindow>
	);
};
