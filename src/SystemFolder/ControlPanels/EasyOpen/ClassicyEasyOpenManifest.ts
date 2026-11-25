import { registerApp } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";

export const EASY_OPEN_APP_ID = "EasyOpen.app";
export const EASY_OPEN_APP_NAME = "Mac OS Easy Open";

// Description-only manifest: the Mac OS Easy Open control panel edits the
// Finder's Easy Open settings (Finder.app's data) through
// ClassicyAppFinderSetEasyOpenOption and
// ClassicyAppFinderDeleteEasyOpenPreferences, so it has no reducer of its
// own; every bundled app registers a description (the balloon-help copy
// ClassicyApp falls back to).
registerApp({
	id: EASY_OPEN_APP_ID,
	description:
		"Control panel for Mac OS Easy Open: whether the Finder asks which application opens a document none opens, whether it asks even when it remembers one, whether it opens at once with only one application, and Delete Preferences… to forget the applications it remembers.",
	// Not an application: Recent Applications never lists it.
	controlPanel: true,
});
