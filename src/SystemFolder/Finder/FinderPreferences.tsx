import "./FinderPreferences.scss";
import type { CSSProperties, FC as FunctionalComponent } from "react";
import { useMemo } from "react";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { APPLE_GUIDE_SHOW_TOPIC_EVENT } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideContext";
import { registerAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";
import {
	FINDER_PREFERENCES_WINDOW_ID,
	type FinderData,
	resolveStandardViews,
} from "@/SystemFolder/Finder/FinderContext";
import { useFinderViewsTab } from "@/SystemFolder/Finder/useFinderViewsTab";
import { ClassicyHelpButton } from "@/SystemFolder/SystemResources/HelpButton/ClassicyHelpButton";
import { ClassicyTabs } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const appId = "Finder.app";

/** The Apple Guide topic Preferences' Help button opens. */
export const FINDER_PREFERENCES_HELP_TOPIC_ID = "finder-preferences";

registerAppleGuideTopic({
	id: FINDER_PREFERENCES_HELP_TOPIC_ID,
	title: "Finder Preferences",
	pages: [
		<ul key="views">
			<li>
				Standard View Options for: choose Icons or List to set how folders that
				use standard views look.
			</li>
			<li>
				List: Use relative date shows "Today" and "Yesterday"; Calculate folder
				sizes shows each folder's size; Icon Size sets the size of the icons;
				Show Columns chooses the list's columns.
			</li>
			<li>
				Changes are applied to all folders that are set to Standard views. Other
				folders are not affected.
			</li>
		</ul>,
	],
});
type FinderPreferencesProps = {
	/** Extra class names, forwarded to the `ClassicyWindow` root. */
	className?: string;
	/** Inline style, forwarded to the `ClassicyWindow` root. */
	style?: CSSProperties;
};

export const FinderPreferences: FunctionalComponent<FinderPreferencesProps> = ({
	className,
	style,
}) => {
	const dispatch = useAppManagerDispatch();
	const rawData = useAppManager(
		(state) => state.System.Manager.Applications.apps[appId]?.data,
	);
	const standardViews = useMemo(
		() => resolveStandardViews((rawData ?? {}) as FinderData),
		[rawData],
	);
	const viewsTab = useFinderViewsTab(standardViews);
	const tabs = useMemo(() => [viewsTab], [viewsTab]);

	return (
		<ClassicyWindow
			id={FINDER_PREFERENCES_WINDOW_ID}
			appId={appId}
			className={className}
			style={style}
			title={"Preferences"}
			closable={true}
			resizable={false}
			zoomable={false}
			scrollable={false}
			collapsable={false}
			modal={false}
			initialSize={[470, 0]}
			initialPosition={["center", "center"]}
			onCloseFunc={() =>
				dispatch({ type: "ClassicyAppFinderPreferencesClose" })
			}
		>
			<div className={"finderPreferences"}>
				<ClassicyTabs tabs={tabs} />
				{/* Mac OS 8.5's Help button beside the note (the 8.5 audit's
				    F14, 42-prefs-views.png): it opens the Finder Preferences
				    topic. */}
				<div className={"finderPreferencesFooter"}>
					<ClassicyHelpButton
						label={"Finder Preferences Help"}
						onClickFunc={() =>
							dispatch({
								type: APPLE_GUIDE_SHOW_TOPIC_EVENT,
								topicId: FINDER_PREFERENCES_HELP_TOPIC_ID,
							})
						}
					/>
					<p className={"finderPreferencesNote"}>
						Changes are applied to all folders that are set to Standard views.
						Other folders are not affected.
					</p>
				</div>
			</div>
		</ClassicyWindow>
	);
};
