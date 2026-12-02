import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
// Registers Platinum's sound pack, which the core default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { withElementsFromPoint } from "@/__tests__/withElementsFromPoint";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import {
	registerClassicySelectedIconImages,
	registerClassicySystemArt,
	resetClassicyAssets,
} from "@/Appearance/ClassicyAssetRegistry";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyContextualMenuProvider } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import { ClassicyFileBrowserViewTable } from "@/SystemFolder/SystemResources/File/ClassicyFileBrowserViewTable";
import { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";
import { resetClassicySelectedIconImagesForTests } from "@/SystemFolder/SystemResources/Icon/ClassicySelectedIconImage.internal";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((r) => {
		resolve = r;
	});
	return { promise, resolve };
}

describe("ClassicyFileBrowserViewTable size column", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("shows Calculating… then the resolved size once size() resolves", async () => {
		const cfs = new ClassicyFileSystem("test-table-calculating", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"a.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/a.pdf",
				},
			},
		});
		const { promise, resolve } = deferred<number>();
		vi.spyOn(cfs, "size").mockReturnValue(promise);

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		expect(await screen.findByText("Calculating…")).toBeInTheDocument();

		resolve(2048);

		await waitFor(() => expect(screen.getByText("2 KB")).toBeInTheDocument());
	});

	it("shows — when size() resolves to -1", async () => {
		const cfs = new ClassicyFileSystem("test-table-unknown", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"a.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/a.pdf",
				},
			},
		});
		vi.spyOn(cfs, "size").mockResolvedValue(-1);

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await waitFor(() => expect(screen.getByText("—")).toBeInTheDocument());
	});

	it("sorts rows by resolved size once all sizes settle", async () => {
		const cfs = new ClassicyFileSystem("test-table-sort", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"big.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/big.pdf",
				},
				"small.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/small.pdf",
				},
			},
		});
		vi.spyOn(cfs, "size").mockImplementation(async (entryOrPath) => {
			const entry =
				typeof entryOrPath === "string"
					? cfs.resolve(entryOrPath)
					: entryOrPath;
			return entry._url?.endsWith("big.pdf") ? 9000 : 100;
		});

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await waitFor(() =>
			expect(screen.getByText("8.79 KB")).toBeInTheDocument(),
		);

		fireEvent.click(screen.getByText("Size"));

		const rows = screen.getAllByRole("row").slice(1); // drop header row
		expect(rows[0]).toHaveTextContent("small.pdf");
		expect(rows[1]).toHaveTextContent("big.pdf");
	});
});

describe("ClassicyFileBrowserViewTable disclosure tree", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	const makeNestedFs = () =>
		new ClassicyFileSystem("test-table-disclosure", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				Reports: {
					_type: ClassicyFileSystemEntryFileType.Directory,
					"q1.pdf": {
						_type: ClassicyFileSystemEntryFileType.Pdf,
						_url: "https://example.com/q1.pdf",
					},
				},
				"top.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/top.pdf",
				},
			},
		});

	it("shows a disclosure triangle for folders and none for files", async () => {
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("Reports");
		// Only the single folder (Reports) at this level owns a triangle.
		expect(screen.getAllByRole("button")).toHaveLength(1);
	});

	it("renders the disclosure triangle inside the Filename column, not its own column", async () => {
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("Reports");
		// Exactly three columns: Filename, File Type, Size — no leading
		// disclosure-only column.
		expect(container.querySelectorAll("thead th")).toHaveLength(3);
		// The folder's triangle shares the Filename cell with its label.
		const nameCell = screen.getByText("Reports").closest("td") as HTMLElement;
		expect(nameCell).toContainElement(screen.getByRole("button"));
	});

	it("expands a folder inline when its triangle is clicked and collapses again", async () => {
		const user = userEvent.setup();
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("Reports");
		expect(screen.queryByText("q1.pdf")).not.toBeInTheDocument();

		const triangle = screen.getByRole("button");
		await user.click(triangle);

		expect(await screen.findByText("q1.pdf")).toBeInTheDocument();

		await user.click(screen.getByRole("button"));
		await waitFor(() =>
			expect(screen.queryByText("q1.pdf")).not.toBeInTheDocument(),
		);
	});

	it("keeps the column header sticky after a folder is expanded (#271)", async () => {
		const user = userEvent.setup();
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("Reports");
		await user.click(screen.getByRole("button"));
		await screen.findByText("q1.pdf");

		// The header pins to the window contents box now that the Finder
		// container no longer scrolls itself — it must still be sticky.
		expect(container.querySelector("thead")).toHaveClass(
			"classicyTableHeaderSticky",
		);
	});

	it("indents disclosed children by --window-control-size per level", async () => {
		const user = userEvent.setup();
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("Reports");
		await user.click(screen.getByRole("button"));

		const childRow = (await screen.findByText("q1.pdf")).closest(
			".classicyFileBrowserViewTableRowContainer",
		) as HTMLElement;
		expect(childRow.style.paddingLeft).toBe(
			"calc(var(--window-control-size) * 1)",
		);
	});
});

describe("ClassicyFileBrowserViewTable keyboard navigation", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	const makeFs = () =>
		new ClassicyFileSystem("test-table-keyboard", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"apple.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/apple.pdf",
				},
				"banana.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/banana.pdf",
				},
			},
		});

	const dataRow = (name: string) =>
		screen
			.getByText(name)
			.closest("tr.classicyFileBrowserViewTableRow") as HTMLElement;

	it("moves the selection with the Down arrow key", async () => {
		const user = userEvent.setup();
		const cfs = makeFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("apple.pdf");
		const listbox = container.querySelector(
			".classicyFileBrowserViewTableContainer",
		) as HTMLElement;
		listbox.focus();
		await user.keyboard("{ArrowDown}");
		expect(dataRow("apple.pdf")).toHaveClass("selected");

		await user.keyboard("{ArrowDown}");
		expect(dataRow("banana.pdf")).toHaveClass("selected");
	});

	it("selects a row by typing its leading characters", async () => {
		const user = userEvent.setup();
		const cfs = makeFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);

		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
			/>,
		);

		await screen.findByText("banana.pdf");
		const listbox = container.querySelector(
			".classicyFileBrowserViewTableContainer",
		) as HTMLElement;
		listbox.focus();
		await user.keyboard("b");
		expect(dataRow("banana.pdf")).toHaveClass("selected");
	});

	it("opens the selected item on Enter", async () => {
		const user = userEvent.setup();
		const cfs = makeFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);
		const fileOnClickFunc = vi.fn();

		const { container } = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				fileOnClickFunc={fileOnClickFunc}
			/>,
		);

		await screen.findByText("apple.pdf");
		const listbox = container.querySelector(
			".classicyFileBrowserViewTableContainer",
		) as HTMLElement;
		listbox.focus();
		await user.keyboard("{ArrowDown}{Enter}");

		expect(fileOnClickFunc).toHaveBeenCalledWith("Documents:apple.pdf");
	});
});

describe("ClassicyFileBrowserViewTable opening disclosed rows", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	// Documents/Reports/q1.pdf — q1.pdf is only reachable by disclosing Reports,
	// so its real path is two levels below the table's `path` prop.
	const makeNestedFs = () =>
		new ClassicyFileSystem("test-table-open-nested", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				Reports: {
					_type: ClassicyFileSystemEntryFileType.Directory,
					"q1.pdf": {
						_type: ClassicyFileSystemEntryFileType.Pdf,
						_url: "https://example.com/q1.pdf",
					},
				},
				"top.pdf": {
					_type: ClassicyFileSystemEntryFileType.Pdf,
					_url: "https://example.com/top.pdf",
				},
			},
		});

	const discloseReports = async (
		user: ReturnType<typeof userEvent.setup>,
		fileOnClickFunc: (path: string) => void,
		dirOnClickFunc: (path: string) => void,
	) => {
		const cfs = makeNestedFs();
		vi.spyOn(cfs, "size").mockResolvedValue(100);
		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				fileOnClickFunc={fileOnClickFunc}
				dirOnClickFunc={dirOnClickFunc}
			/>,
		);
		await screen.findByText("Reports");
		await user.click(screen.getByRole("button"));
		await screen.findByText("q1.pdf");
	};

	it("double-clicking a top-level row opens its full path", async () => {
		const user = userEvent.setup();
		const fileOnClickFunc = vi.fn();
		const dirOnClickFunc = vi.fn();
		await discloseReports(user, fileOnClickFunc, dirOnClickFunc);

		await user.dblClick(screen.getByText("top.pdf"));

		expect(fileOnClickFunc).toHaveBeenCalledWith("Documents:top.pdf");
	});

	it("double-clicking a disclosed child opens its real path, not one rebuilt from the table root", async () => {
		const user = userEvent.setup();
		const fileOnClickFunc = vi.fn();
		const dirOnClickFunc = vi.fn();
		await discloseReports(user, fileOnClickFunc, dirOnClickFunc);

		await user.dblClick(screen.getByText("q1.pdf"));

		expect(fileOnClickFunc).toHaveBeenCalledWith("Documents:Reports:q1.pdf");
	});

	it("opens a disclosed child's real path on Enter too", async () => {
		const user = userEvent.setup();
		const fileOnClickFunc = vi.fn();
		const dirOnClickFunc = vi.fn();
		await discloseReports(user, fileOnClickFunc, dirOnClickFunc);

		await user.click(screen.getByText("q1.pdf"));
		await user.keyboard("{Enter}");

		expect(fileOnClickFunc).toHaveBeenCalledWith("Documents:Reports:q1.pdf");
	});
});

const OPTIONS_BASE = {
	useRelativeDate: true,
	calculateFolderSizes: false,
	iconSize: "medium" as const,
	columns: {
		modified: false,
		created: false,
		size: false,
		kind: false,
		label: false,
		comments: false,
		version: false,
	},
};

const makeFs = (key: string) =>
	new ClassicyFileSystem(key, {
		_type: "directory",
		Documents: {
			_type: ClassicyFileSystemEntryFileType.Directory,
			"a.pdf": {
				_type: ClassicyFileSystemEntryFileType.Pdf,
				_url: "https://example.com/a.pdf",
				_size: 2048,
				// Seeded as an ISO string on purpose: the tree round-trips through
				// JSON, so this is the shape the component actually receives.
				_modifiedOn: "2001-09-11T12:46:00.000Z",
				_label: "Hot",
				_comments: "A note",
				_version: "1.0.1",
			},
		},
	});

describe("ClassicyFileBrowserViewTable configurable columns", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("shows only the columns the options enable", () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-cols-modified-only")}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					columns: { ...OPTIONS_BASE.columns, modified: true },
				}}
				now={new Date(2001, 8, 11, 9, 3)}
			/>,
		);
		// Filename is unconditional; everything else follows the flags.
		expect(screen.getByText("Filename")).toBeInTheDocument();
		expect(screen.getByText("Date Modified")).toBeInTheDocument();
		expect(screen.queryByText("Size")).not.toBeInTheDocument();
		expect(screen.queryByText("Kind")).not.toBeInTheDocument();
		expect(screen.queryByText("Label")).not.toBeInTheDocument();
		expect(screen.queryByText("Date Created")).not.toBeInTheDocument();
		expect(screen.queryByText("Comments")).not.toBeInTheDocument();
		expect(screen.queryByText("Version")).not.toBeInTheDocument();
		// Only Filename (unconditional) + Date Modified (the one enabled flag).
		expect(screen.getAllByRole("columnheader")).toHaveLength(2);
	});

	it("renders Kind rather than the old File Type header", () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-cols-kind")}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					columns: { ...OPTIONS_BASE.columns, kind: true },
				}}
			/>,
		);
		expect(screen.getByText("Kind")).toBeInTheDocument();
		expect(screen.queryByText("File Type")).not.toBeInTheDocument();
	});

	it("renders the label, comments, and version columns when enabled", () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-cols-extras")}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					columns: {
						...OPTIONS_BASE.columns,
						label: true,
						comments: true,
						version: true,
					},
				}}
			/>,
		);
		expect(screen.getByText("Hot")).toBeInTheDocument();
		expect(screen.getByText("A note")).toBeInTheDocument();
		expect(screen.getByText("1.0.1")).toBeInTheDocument();
	});

	it("does not compute folder sizes when the option is off", async () => {
		const cfs = makeFs("test-sizes-off");
		const sizeSpy = vi.spyOn(cfs, "size");
		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					calculateFolderSizes: false,
					columns: { ...OPTIONS_BASE.columns, size: true },
				}}
			/>,
		);
		await waitFor(() =>
			expect(screen.getByText("Filename")).toBeInTheDocument(),
		);
		expect(sizeSpy).not.toHaveBeenCalled();
		// And the size cell must not sit on a permanent "Calculating…".
		expect(screen.queryByText("Calculating…")).not.toBeInTheDocument();
	});

	it("computes folder sizes when the option is on", async () => {
		const cfs = new ClassicyFileSystem("test-sizes-on", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				Nested: { _type: ClassicyFileSystemEntryFileType.Directory },
			},
		});
		const sizeSpy = vi.spyOn(cfs, "size").mockResolvedValue(4096);
		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					calculateFolderSizes: true,
					columns: { ...OPTIONS_BASE.columns, size: true },
				}}
			/>,
		);
		await waitFor(() => expect(sizeSpy).toHaveBeenCalled());
	});

	it("formats the modified column against the supplied in-world now", async () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-relative-date")}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					useRelativeDate: true,
					columns: { ...OPTIONS_BASE.columns, modified: true },
				}}
				// Same in-world day as the fixture's _modifiedOn, in UTC.
				now={new Date("2001-09-11T14:03:00.000Z")}
			/>,
		);
		// The fixture seeds an ISO STRING, so this also proves the component
		// revives it rather than calling Date methods on a string.
		expect(
			await screen.findByText(/^Today, \d{1,2}:\d{2} (AM|PM)$/),
		).toBeInTheDocument();
	});

	it("renders an absolute date when relative dates are off", async () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-absolute-date")}
				path="Documents"
				appId="Finder.app"
				listViewOptions={{
					...OPTIONS_BASE,
					useRelativeDate: false,
					columns: { ...OPTIONS_BASE.columns, modified: true },
				}}
				now={new Date("2001-09-11T14:03:00.000Z")}
			/>,
		);
		expect(await screen.findByText(/Sep 11, 2001/)).toBeInTheDocument();
	});

	it("keeps today's three columns when no options are passed", () => {
		render(
			<ClassicyFileBrowserViewTable
				fs={makeFs("test-cols-default")}
				path="Documents"
				appId="Finder.app"
			/>,
		);
		expect(screen.getByText("Filename")).toBeInTheDocument();
		expect(screen.getByText("Size")).toBeInTheDocument();
		expect(screen.getByText("Kind")).toBeInTheDocument();
		expect(screen.queryByText("Date Modified")).not.toBeInTheDocument();
		expect(screen.queryByText("Date Created")).not.toBeInTheDocument();
		expect(screen.queryByText("Label")).not.toBeInTheDocument();
		expect(screen.queryByText("Comments")).not.toBeInTheDocument();
		expect(screen.queryByText("Version")).not.toBeInTheDocument();
		// Filename, Size, Kind — no more, no fewer.
		expect(screen.getAllByRole("columnheader")).toHaveLength(3);
	});
});

// Story 0197-s0z, fix round 3: the Finder list view draws a selected item's
// icon selected: the active package's selected image when it registers one
// (once loaded), marked so the stylesheet's darkening stands down.
describe("ClassicyFileBrowserViewTable selected icon", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		resetClassicySelectedIconImagesForTests();
		resetClassicyAssets();
	});

	it("draws a selected row's icon as its selected image, marked, and the others plain", async () => {
		vi.stubGlobal(
			"Image",
			class {
				onload: (() => void) | null = null;
				set src(_value: string) {
					queueMicrotask(() => this.onload?.());
				}
			},
		);
		registerClassicySelectedIconImages("platinum", {
			"/doc.png": "/doc-selected.png",
		});
		const cfs = new ClassicyFileSystem("test-table-selected-icon", {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"a.txt": {
					_type: ClassicyFileSystemEntryFileType.TextFile,
					_icon: "/doc.png",
				},
				"b.txt": {
					_type: ClassicyFileSystemEntryFileType.TextFile,
					_icon: "/doc.png",
				},
			},
		});
		vi.spyOn(cfs, "size").mockResolvedValue(1);
		render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				selectedPaths={["Documents:a.txt"]}
			/>,
		);
		const icon = (alt: string) => screen.getByAltText(alt) as HTMLImageElement;
		await waitFor(() =>
			expect(icon("Documents:a.txt").getAttribute("src")).toBe(
				"/doc-selected.png",
			),
		);
		expect(icon("Documents:a.txt")).toHaveClass("classicyIconSelectedImage");
		expect(icon("Documents:b.txt").getAttribute("src")).toBe("/doc.png");
		expect(icon("Documents:b.txt")).not.toHaveClass(
			"classicyIconSelectedImage",
		);
	});
});

// Story 0216-1im F9: a package's `layout.fileBrowser.listColumnTitles:
// "aboveList"` (System 7, HIG p.218) puts the list view's column titles
// above its window's scrolling region, in the scroll area's head.
describe("ClassicyFileBrowserViewTable's column titles", () => {
	afterEach(() => resetClassicyAppearancePackagesForTests());

	const fsWithDocument = (key: string) =>
		new ClassicyFileSystem(key, {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"a.txt": { _type: ClassicyFileSystemEntryFileType.TextFile },
			},
		});

	const inScrollArea = (cfs: ClassicyFileSystem) =>
		render(
			<ClassicyScrollArea>
				<ClassicyFileBrowserViewTable
					fs={cfs}
					path="Documents"
					appId="Finder.app"
				/>
			</ClassicyScrollArea>,
		);

	it("keeps them in the list by default", () => {
		const { container } = inScrollArea(fsWithDocument("test-titles-in-list"));
		expect(container.querySelector(".classicyScrollAreaHead")).toBeNull();
		// Its rows keep clear of the sticky header there (the stylesheet's
		// scroll margin, keyed on this class).
		expect(
			container.querySelector(
				".classicyFileBrowserViewTableContainer.classicyFileBrowserViewTableHeaderInList",
			),
		).not.toBeNull();
	});

	it("puts them above the list under a package that says so", () => {
		registerClassicyAppearancePackage({
			id: "test-titles-above",
			name: "Titles Above",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-titles-above-default",
				package: "test-titles-above",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				fileBrowser: { listColumnTitles: "aboveList" },
			},
		});
		const { container } = inScrollArea(fsWithDocument("test-titles-above"));
		const head = container.querySelector(".classicyScrollAreaHead");
		expect(
			[
				...(head?.querySelectorAll(".classicyTableDetachedHeader th") ?? []),
			].map((th) => th.textContent),
		).toEqual(["Filename", "Size", "Kind"]);
		// No header in the list's scroller: its rows carry no scroll margin
		// (round 3, round 2's finding 1).
		expect(
			container.querySelector(".classicyFileBrowserViewTableContainer"),
		).not.toBeNull();
		expect(
			container.querySelector(".classicyFileBrowserViewTableHeaderInList"),
		).toBeNull();
	});
});

// Under a package that selects at the press (`selection.selectOn` "press",
// the audit's 5.5 / A.2; WIG App. A Table A.1, p.349: "Drag. Unselected
// object: ... selects the object"), a row dragged before it was selected is
// drawn selected at the press, and the drag carries the selection as the
// press left it, read when the drag begins (comctl32 begins a drag from the
// selection its button-down made). A double-click opens the whole selection
// through `openItemsFunc` under `selection.modifiers` "windows" (A.9).
describe("ClassicyFileBrowserViewTable — a row dragged and opened under the Windows layout", () => {
	afterEach(() => resetClassicyAppearancePackagesForTests());
	const useWindowsLayout = () =>
		registerClassicyAppearancePackage({
			id: "test-windows-list-drag",
			name: "Windows list drag",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-windows-list-drag-default",
				package: "test-windows-list-drag",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				selection: {
					selectOn: "press",
					dragRange: true,
					modifiers: "windows",
				},
			},
		});
	const PLAN = "Documents:Plan.txt";
	const ARCHIVE = "Documents:Archive";
	const renderList = (
		key: string,
		props: { openItemsFunc?: (paths: string[]) => void } = {},
	) => {
		const cfs = new ClassicyFileSystem(key, {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"Plan.txt": {
					_type: ClassicyFileSystemEntryFileType.File,
					_data: "plan",
				},
				Archive: { _type: ClassicyFileSystemEntryFileType.Directory },
			},
		});
		const onMoveItems = vi.fn();
		const fileOnClickFunc = vi.fn();
		const view = render(
			<ClassicyFileBrowserViewTable
				fs={cfs}
				path="Documents"
				appId="Finder.app"
				onMoveItems={onMoveItems}
				fileOnClickFunc={fileOnClickFunc}
				{...props}
			/>,
		);
		const cell = (path: string) =>
			view.container.querySelector(
				`[data-classicy-file-path="${path}"]`,
			) as HTMLElement;
		const row = (path: string) => cell(path).closest("tr") as HTMLElement;
		return { ...view, cell, row, onMoveItems, fileOnClickFunc };
	};
	const elsewhere = () => {
		const el = document.createElement("div");
		el.setAttribute("data-classicy-drop-folder", "Macintosh HD:Elsewhere");
		return el;
	};
	const dragFrom = (
		cell: HTMLElement,
		init: { ctrlKey?: boolean; shiftKey?: boolean } = {},
		whilePressed: () => void = () => {},
	) =>
		withElementsFromPoint([elsewhere()], () => {
			fireEvent.mouseDown(cell, {
				button: 0,
				detail: 1,
				clientX: 10,
				clientY: 10,
				...init,
			});
			whilePressed();
			fireEvent.mouseMove(document, { clientX: 60, clientY: 50 });
			fireEvent.mouseUp(document, { clientX: 60, clientY: 50 });
		});

	it("selects an unselected row at the press, and its drag carries that row alone", () => {
		useWindowsLayout();
		const { cell, row, onMoveItems } = renderList("test-press-drag-one");
		fireEvent.click(row(ARCHIVE));
		dragFrom(cell(PLAN), {}, () => {
			expect(row(PLAN)).toHaveClass("selected");
			expect(row(ARCHIVE)).not.toHaveClass("selected");
		});
		expect(onMoveItems).toHaveBeenCalledTimes(1);
		expect(onMoveItems.mock.calls[0][0]).toEqual([PLAN]);
	});

	it("carries the whole selection a Control press added the row to", () => {
		useWindowsLayout();
		const { cell, row, onMoveItems } = renderList("test-press-drag-ctrl");
		fireEvent.click(row(ARCHIVE));
		dragFrom(cell(PLAN), { ctrlKey: true });
		expect(onMoveItems.mock.calls[0][0]).toEqual([ARCHIVE, PLAN]);
	});

	it("carries the whole selection from a selected row, the press keeping it", () => {
		useWindowsLayout();
		const { cell, row, onMoveItems } = renderList("test-press-drag-kept");
		fireEvent.click(row(ARCHIVE));
		fireEvent.click(row(PLAN), { metaKey: true });
		dragFrom(cell(PLAN));
		expect(onMoveItems.mock.calls[0][0]).toEqual([ARCHIVE, PLAN]);
	});

	it("leaves the selection as it was at the press without the key", () => {
		const { cell, row, onMoveItems } = renderList("test-click-drag");
		fireEvent.click(row(ARCHIVE));
		dragFrom(cell(PLAN), { ctrlKey: true }, () => {
			expect(row(PLAN)).not.toHaveClass("selected");
		});
		expect(onMoveItems.mock.calls[0][0]).toEqual([PLAN]);
	});

	it("opens the whole selection at a double-click through openItemsFunc", () => {
		useWindowsLayout();
		const openItemsFunc = vi.fn();
		const { row, fileOnClickFunc } = renderList("test-open-selection", {
			openItemsFunc,
		});
		fireEvent.click(row(ARCHIVE));
		fireEvent.click(row(PLAN), { metaKey: true });
		fireEvent.doubleClick(row(PLAN));
		expect(openItemsFunc).toHaveBeenCalledWith(
			expect.arrayContaining([ARCHIVE, PLAN]),
		);
		expect(fileOnClickFunc).not.toHaveBeenCalled();
	});

	it("opens the double-clicked row alone without openItemsFunc, or without the key", () => {
		useWindowsLayout();
		const first = renderList("test-open-row");
		fireEvent.click(first.row(ARCHIVE));
		fireEvent.click(first.row(PLAN), { metaKey: true });
		fireEvent.doubleClick(first.row(PLAN));
		expect(first.fileOnClickFunc).toHaveBeenCalledWith(PLAN);
		first.unmount();
		resetClassicyAppearancePackagesForTests();
		const openItemsFunc = vi.fn();
		const second = renderList("test-open-row-mac", { openItemsFunc });
		fireEvent.click(second.row(ARCHIVE));
		fireEvent.click(second.row(PLAN), { metaKey: true });
		fireEvent.doubleClick(second.row(PLAN));
		expect(openItemsFunc).not.toHaveBeenCalled();
		expect(second.fileOnClickFunc).toHaveBeenCalledWith(PLAN);
	});
});

// A row's transfers under Windows 98's `layout.transfer` (the remaining
// chapters' audit's 5.33 and 5.34; WIG Ch.5 "Nondefault Drag and Drop",
// pp.62-63; "Shortcut Keys for Transfer Operations", pp.67-68): a button-2
// drag ends in the transfer menu, Control at the release copies, and a
// copy let go in the list's own folder is made there.
describe("ClassicyFileBrowserViewTable — a row's transfers under the Windows layout", () => {
	afterEach(() => resetClassicyAppearancePackagesForTests());
	const useWindowsLayout = () =>
		registerClassicyAppearancePackage({
			id: "test-windows-list-transfer",
			name: "Windows list transfer",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-windows-list-transfer-default",
				package: "test-windows-list-transfer",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				transfer: { secondaryButton: "menu", copyModifier: "ctrl" },
			},
		});
	const PLAN = "Documents:Plan.txt";
	const renderList = (key: string) => {
		const cfs = new ClassicyFileSystem(key, {
			_type: "directory",
			Documents: {
				_type: ClassicyFileSystemEntryFileType.Directory,
				"Plan.txt": { _type: ClassicyFileSystemEntryFileType.File },
			},
		});
		const onMoveItems = vi.fn();
		const view = render(
			<ClassicyContextualMenuProvider>
				<ClassicyFileBrowserViewTable
					fs={cfs}
					path="Documents"
					appId="Finder.app"
					onMoveItems={onMoveItems}
				/>
			</ClassicyContextualMenuProvider>,
		);
		const cell = view.container.querySelector(
			`[data-classicy-file-path="${PLAN}"]`,
		) as HTMLElement;
		return { cell, onMoveItems };
	};
	const folder = (path: string) => {
		const el = document.createElement("div");
		el.setAttribute("data-classicy-drop-folder", path);
		return el;
	};
	const drag = (
		cell: HTMLElement,
		target: Element,
		{
			button = 0,
			ctrlKey = false,
		}: { button?: number; ctrlKey?: boolean } = {},
	) =>
		withElementsFromPoint([target], () => {
			fireEvent.mouseDown(cell, { button, clientX: 10, clientY: 10 });
			fireEvent.mouseMove(document, { clientX: 60, clientY: 50, ctrlKey });
			fireEvent.mouseUp(document, {
				button,
				clientX: 60,
				clientY: 50,
				ctrlKey,
			});
		});
	const menuText = () =>
		document.querySelector(".classicyContextMenuWrapper")?.textContent ?? null;

	it("ends a button-2 drag in the transfer menu, and does what is chosen", async () => {
		useWindowsLayout();
		const { cell, onMoveItems } = renderList("test-list-transfer-menu");
		drag(cell, folder("Elsewhere"), { button: 2 });
		expect(onMoveItems).not.toHaveBeenCalled();
		expect(menuText()).toContain("Move Here");
		expect(menuText()).toContain("Copy Here");
		fireEvent.click(
			document.getElementById("classicy_file_drop_copy") as HTMLElement,
		);
		await waitFor(() => expect(onMoveItems).toHaveBeenCalledTimes(1));
		expect(onMoveItems.mock.calls[0][0]).toEqual([PLAN]);
		expect(onMoveItems.mock.calls[0][1]).toEqual({
			kind: "folder",
			path: "Elsewhere",
		});
		expect(onMoveItems.mock.calls[0][4]).toBe("copy");
	});

	it("copies with Control held at the release, also into the list's own folder", () => {
		useWindowsLayout();
		const { cell, onMoveItems } = renderList("test-list-transfer-copy");
		drag(cell, folder("Elsewhere"), { ctrlKey: true });
		expect(onMoveItems.mock.calls[0][4]).toBe("copy");
		// Let go in its own folder: a copy is made there, a move nothing.
		drag(cell, folder("Documents"), { ctrlKey: true });
		expect(onMoveItems).toHaveBeenCalledTimes(2);
		expect(onMoveItems.mock.calls[1][1]).toEqual({
			kind: "folder",
			path: "Documents",
		});
		drag(cell, folder("Documents"));
		expect(onMoveItems).toHaveBeenCalledTimes(2);
	});

	it("drags on button 1 alone and always moves without the keys", () => {
		const { cell, onMoveItems } = renderList("test-list-transfer-none");
		drag(cell, folder("Elsewhere"), { button: 2 });
		expect(onMoveItems).not.toHaveBeenCalled();
		expect(menuText()).toBeNull();
		drag(cell, folder("Elsewhere"), { ctrlKey: true });
		expect(onMoveItems.mock.calls[0][4]).toBe("move");
	});
});

// A shortcut's badge in the list view (the audit's 11.2; WIG Ch.11
// "Displaying Objects", p.230): under `layout.icon.aliasBadge` "everywhere"
// a shortcut's row icon and the `aliasBadge` art share a
// `classicyIconImage` box; absent, the row is as before.
describe("ClassicyFileBrowserViewTable — shortcuts' badges (layout.icon.aliasBadge)", () => {
	afterEach(() => {
		resetClassicyAppearancePackagesForTests();
		resetClassicyAssets();
	});
	const BADGE = "data:image/gif;base64,R0lGODlhAQABAAAAACw=#badge";
	const usePackage = (aliasBadge?: "everywhere") => {
		registerClassicyAppearancePackage({
			id: "test-list-badge",
			name: "List badge",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: "test-list-badge-default",
				package: "test-list-badge",
			},
			layout: {
				...CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
				...(aliasBadge ? { icon: { aliasBadge } } : {}),
			},
		});
		registerClassicySystemArt("test-list-badge", { aliasBadge: BADGE });
	};
	const renderList = (key: string) =>
		render(
			<ClassicyFileBrowserViewTable
				fs={
					new ClassicyFileSystem(key, {
						_type: "directory",
						Documents: {
							_type: ClassicyFileSystemEntryFileType.Directory,
							SimpleText: {
								_type: ClassicyFileSystemEntryFileType.AppShortcut,
							},
							"plan.txt": { _type: ClassicyFileSystemEntryFileType.TextFile },
						},
					})
				}
				path="Documents"
				appId="Finder.app"
			/>,
		);
	const rowOf = (name: string) =>
		screen
			.getByText(name)
			.closest(".classicyFileBrowserViewTableRowContainer") as HTMLElement;

	it("puts the badge after a shortcut's row icon under the key", () => {
		usePackage("everywhere");
		renderList("test-list-badge-on");
		const box = rowOf("SimpleText").querySelector(
			":scope > .classicyIconImage",
		);
		expect(box).not.toBeNull();
		const [icon, badge] = Array.from(box?.children ?? []);
		expect(icon).toHaveClass("classicyFileBrowserViewTableRowIcon");
		expect(badge).toHaveClass("classicyIconAliasBadge");
		expect(badge).toHaveAttribute("aria-hidden", "true");
		expect(badge.querySelector("img")?.getAttribute("src")).toBe(BADGE);
		expect(rowOf("plan.txt").querySelector(".classicyIconImage")).toBeNull();
	});

	it("draws no badge without it", () => {
		usePackage();
		renderList("test-list-badge-off");
		expect(document.querySelector(".classicyIconImage")).toBeNull();
		expect(document.querySelector(".classicyIconAliasBadge")).toBeNull();
		expect(
			rowOf("SimpleText").querySelector(
				":scope > .classicyFileBrowserViewTableRowIcon",
			),
		).not.toBeNull();
	});
});
