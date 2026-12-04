import { registerAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";

/**
 * The Date & Time control panel's help topic, which its Help button opens
 * (Mac OS 8.5's panel has a Help button at its lower left; 8.1's had none).
 * Each line kept to one row (`appleGuideLine`), so each page fits the
 * guide's panel, the last with its "- End -" marker, as About Help does.
 */
export const DATE_AND_TIME_HELP_TOPIC_ID = "date-and-time";

registerAppleGuideTopic({
	id: DATE_AND_TIME_HELP_TOPIC_ID,
	title: "Date & Time",
	// The panel as Mac OS 8.5 draws it (the finder track's Date & Time):
	// two pages of one-row lines, the last with room for "- End -".
	pages: [
		<ul key="clock">
			<li className={"appleGuideLine"}>
				To set the clock, click a part and type.
			</li>
			<li className={"appleGuideLine"}>Date Formats sets how dates look.</li>
			<li className={"appleGuideLine"}>Time Formats sets how times look.</li>
		</ul>,
		<ul key="zone-server">
			<li className={"appleGuideLine"}>
				Set Time Zone chooses a city in your zone.
			</li>
			<li className={"appleGuideLine"}>
				Server Options sets the clock from a server.
			</li>
			<li className={"appleGuideLine"}>
				Clock Options sets the menu bar&rsquo;s clock.
			</li>
		</ul>,
	],
});
