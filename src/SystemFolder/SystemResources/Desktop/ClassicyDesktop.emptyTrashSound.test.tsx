// Special ▸ Empty Trash plays `ClassicyTrashEmpty` (Windows 98's Empty
// Recycle Bin event) once something is removed, interrupting the alert's own
// sound, as Windows' PlaySound did. The sprite is optional: the reducer plays
// it only from a pack that defines it (ClassicySoundStateEventReducer.test.ts,
// "optional sprites"), so under Platinum and System 7 the dispatch is silent.
import "@/__tests__/withPlatinum";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	emptyClassicyTrash,
	ensureClassicyTrash,
	listClassicyTrashItems,
	trashClassicyFileSystemItems,
} from "@/SystemFolder/SystemResources/File/ClassicyTrash";

const mockPlayer = vi.hoisted(() => vi.fn());

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	async (importOriginal) => ({
		...(await importOriginal<
			typeof import("@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext")
		>()),
		useSoundDispatch: () => mockPlayer,
	}),
);

const trashSounds = () =>
	mockPlayer.mock.calls
		.map(([action]) => action as { type: string; sound?: string })
		.filter((action) => action.sound === "ClassicyTrashEmpty");

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop startupScreen={false} />
		</ClassicyAppManagerProvider>,
	);

const openEmptyTrash = () =>
	act(() => {
		dispatch({ type: "ClassicyDesktopShowSystemDialog", dialog: "emptyTrash" });
	});

beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(DefaultAppManagerState, true);
	mockPlayer.mockClear();
});

afterEach(cleanup);

describe("Special ▸ Empty Trash's sound", () => {
	it("plays ClassicyTrashEmpty, interrupting, once the Trash's items are gone", async () => {
		renderDesktop();
		act(() => {
			const fs = new ClassicyFileSystem();
			fs.writeFile("Macintosh HD:Old Note.txt", "");
			trashClassicyFileSystemItems(fs, ["Macintosh HD:Old Note.txt"]);
		});
		openEmptyTrash();
		expect(trashSounds()).toEqual([]);
		// The alert draws once the Trash's size is added up.
		const ok = await screen.findByText("OK");
		act(() => {
			fireEvent.click(ok);
		});
		expect(listClassicyTrashItems(new ClassicyFileSystem())).toEqual([]);
		expect(trashSounds()).toEqual([
			{ type: "ClassicySoundPlayInterrupt", sound: "ClassicyTrashEmpty" },
		]);
	});

	it("plays nothing when the user cancels", async () => {
		renderDesktop();
		act(() => {
			const fs = new ClassicyFileSystem();
			fs.writeFile("Macintosh HD:Kept.txt", "");
			trashClassicyFileSystemItems(fs, ["Macintosh HD:Kept.txt"]);
		});
		openEmptyTrash();
		const cancel = await screen.findByText("Cancel");
		act(() => {
			fireEvent.click(cancel);
		});
		expect(listClassicyTrashItems(new ClassicyFileSystem())).toHaveLength(1);
		expect(trashSounds()).toEqual([]);
	});

	// Empty Trash… is dimmed while the Trash is empty (Mac OS 8.1); the
	// dialog dispatched anyway draws nothing and closes.
	it("plays nothing for an empty Trash, whose dialog closes at once", () => {
		renderDesktop();
		act(() => {
			const fs = new ClassicyFileSystem();
			ensureClassicyTrash(fs);
			emptyClassicyTrash(fs);
		});
		openEmptyTrash();
		expect(screen.queryByText("OK")).not.toBeInTheDocument();
		expect(
			useAppManager.getState().System.Manager.Desktop.systemDialog ?? null,
		).toBeNull();
		expect(trashSounds()).toEqual([]);
	});
});
