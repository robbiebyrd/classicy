import { registerAppleGuideTopic } from "@/SystemFolder/Extensions/AppleGuide/AppleGuideTopics";

/**
 * The Date & Time control panel's help topic, which its Help button opens
 * (Mac OS 8.5's panel has a Help button at its lower left; 8.1's had none).
 * One page, each line kept to one row (`appleGuideLine`), so it fits the
 * guide's panel with its "- End -" marker, as About Help does.
 */
export const DATE_AND_TIME_HELP_TOPIC_ID = "date-and-time";

registerAppleGuideTopic({
	id: DATE_AND_TIME_HELP_TOPIC_ID,
	title: "Date & Time",
	pages: [
		<>
			<p className={"appleGuideLine"}>
				Type the date and time in their fields.
			</p>
			<ul>
				<li className={"appleGuideLine"}>Choose your time zone in Timezone.</li>
				<li className={"appleGuideLine"}>Choose a 12- or 24-hour clock.</li>
			</ul>
		</>,
	],
});
