import { desktopParameters, StoryApp } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { useActiveClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import {
	resolveClassicyIcon,
	resolveClassicyOwnAsset,
	useClassicyAssetTree,
} from "@/Appearance/ClassicyAssetRegistry";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import {
	classicyIconCatalogGroups,
	classicyIconCatalogRows,
} from "./ClassicyIconCatalog.internal";

// Each story draws a desktop: only there does a story's own
// `appearancePackage` reach the store, which the asset registry reads the
// active package from. A plain story's frame switches the package's CSS alone.
/**
 * Every icon key with the picture the Appearance Package draws for it. Use
 * the list to see which icons a package draws itself and which it takes from
 * the default package, and to find a key by its picture.
 *
 * Each row shows the picture at 32 pixels, the icon's own small picture at 16
 * where it has one, and the key. "own" marks a picture the package supplies
 * itself, "default" one that comes from the default package.
 */
const meta = {
	title: "Appearance/Icons",
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: {
		...desktopParameters,
		classicy: { desktop: true, controlStrip: false },
		docs: { ...desktopParameters.docs },
	},
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const page: CSSProperties = {
	padding: "0.5em",
	fontFamily: "var(--ui-font)",
	fontSize: "var(--ui-font-size)",
};
const cell: CSSProperties = {
	padding: "0.25em 0.5em",
	textAlign: "left",
	verticalAlign: "middle",
};
const keyCell: CSSProperties = {
	...cell,
	fontFamily: "var(--mono-font), monospace",
	fontSize: "var(--mono-font-size)",
	fontWeight: "normal",
};
const picture: CSSProperties = {
	display: "block",
	imageRendering: "pixelated",
};

function IconCatalog() {
	const packageId = useActiveClassicyAppearancePackage().id;
	const rows = classicyIconCatalogRows(
		useClassicyAssetTree("icons"),
		(key) => resolveClassicyIcon(key),
		(key) => resolveClassicyOwnAsset("icons", key) !== undefined,
	);
	const own = rows.filter((row) => row.own).length;
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="icon-catalog"
				appId="storybook.app"
				title="Icons"
				initialSize={[620, 440]}
				initialPosition={[10, 30]}
				scrollable
			>
				<div style={page}>
					<p>
						Package {packageId}: {rows.length} keys, {own} own pictures,{" "}
						{rows.length - own} from the default package.
					</p>
					{classicyIconCatalogGroups(rows).map(({ group, rows: grouped }) => (
						<section key={group}>
							<h3>{group}</h3>
							<table>
								<thead>
									<tr>
										<th style={cell}>32</th>
										<th style={cell}>16</th>
										<th style={cell}>Key</th>
										<th style={cell}>Picture</th>
									</tr>
								</thead>
								<tbody>
									{grouped.map((row) => (
										<tr key={row.key}>
											<td style={cell}>
												<img
													src={row.src}
													width={32}
													height={32}
													alt=""
													style={picture}
												/>
											</td>
											<td style={cell}>
												{row.small && (
													<img
														src={row.small}
														width={16}
														height={16}
														alt=""
														style={picture}
													/>
												)}
											</td>
											<th scope="row" style={keyCell}>
												{row.key}
											</th>
											<td style={cell}>{row.own ? "own" : "default"}</td>
										</tr>
									))}
								</tbody>
							</table>
						</section>
					))}
				</div>
			</ClassicyWindow>
		</StoryApp>
	);
}

const pinned = (appearancePackage: string) => ({
	classicy: { desktop: true, controlStrip: false, appearancePackage },
});

/** The icons of the package chosen in the toolbar's Package menu. */
export const ActivePackage: Story = {
	render: () => <IconCatalog />,
};

/**
 * Platinum's icons. Platinum is the default package, so every picture is its
 * own.
 */
export const Platinum: Story = {
	parameters: pinned("platinum"),
	render: () => <IconCatalog />,
};

/** System 7's icons, and the ones it takes from the default package. */
export const System7: Story = {
	parameters: pinned("system7"),
	render: () => <IconCatalog />,
};

/**
 * Windows 98's icons, with the keys the package adds, and the ones it takes
 * from the default package.
 */
export const Windows98: Story = {
	parameters: pinned("windows98"),
	render: () => <IconCatalog />,
};
