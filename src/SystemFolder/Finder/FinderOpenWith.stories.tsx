import { desktopParameters } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

/**
 * What the Finder shows when a person opens a document that no application is
 * registered for: a dialog offering the applications that can open it.
 *
 * This is Easy Open, which Platinum and System 7 use. Windows 98 shows its
 * Open With dialog instead.
 */
const meta = {
	title: "Desktop/Finder/Easy Open",
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A document no application registered its type for. */
const DOCUMENT = "Macintosh HD:Documents:Apple Menu Options Prefs";

/** Writes the document and opens it, as a double-click in the Finder does. */
const OpenDocument = () => {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		const fs = new ClassicyFileSystem();
		fs.writeFile(DOCUMENT, "prefs", {
			_type: ClassicyFileSystemEntryFileType.File,
			_creator: "Storybook",
		});
		dispatch({
			type: "ClassicyAppFinderOpenFile",
			file: fs.resolve(DOCUMENT),
			path: DOCUMENT,
		});
	}, [dispatch]);
	return null;
};

/**
 * Mac OS Easy Open's dialog, as Mac OS 8.1 shows it for a document no
 * application opens (Apple Menu Options Prefs): the caution icon, its two
 * paragraphs, the applications that open documents, the dimmed "Show only
 * recommended choices", Cancel and Open. Under Platinum the box is 8.1's
 * 437 x 278 (`bin/check-list-geometry.ts` measures it). Choose an
 * application and Open: the next document of that kind opens in it at once.
 */
export const Dialog: Story = {
	render: () => <OpenDocument />,
};

/**
 * With no application to offer (every bundled one off this desktop), Easy
 * Open's own stop alert, as Mac OS 8.1 with Easy Open on shows it: the white
 * box (380 wide under Platinum), the stop sign, both paragraphs in the
 * system font, and OK.
 */
export const NoApplication: Story = {
	parameters: { classicy: { desktop: false }, layout: "fullscreen" },
	render: () => (
		<div style={{ height: "100vh" }}>
			<ClassicyAppManagerProvider
				disableSimpleText
				disablePDFViewer
				disableMoviePlayer
				disablePictureViewer
				disableHyperCard
				disableWebViewer
				disableCalculator
			>
				<ClassicyDesktop controlStrip={false}>
					<OpenDocument />
				</ClassicyDesktop>
			</ClassicyAppManagerProvider>
		</div>
	),
};
