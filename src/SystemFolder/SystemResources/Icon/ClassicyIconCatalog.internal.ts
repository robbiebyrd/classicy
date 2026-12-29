// The list behind Storybook's page "Appearance/Icons": the registry's icon
// tree as rows. It serves that page alone, so its name keeps it out of the
// generated barrel.
import type {
	ClassicyAssetTree,
	ClassicyIconLeaf,
} from "@/Appearance/ClassicyAssetRegistry";

export interface ClassicyIconCatalogRow {
	/** The icon's dotted path, such as `system.folders.directory`. */
	key: string;
	src: string;
	/** The icon's own small image, or `null` when the full-size one scales. */
	small: string | null;
	/** The active package supplies the picture itself. */
	own: boolean;
}

/**
 * One row for each icon of `tree`, in the tree's order. `resolve` alone says
 * which node is an icon: the registry keeps an icon that has a small image as
 * an object, which by its shape is a group of two keys.
 */
export function classicyIconCatalogRows(
	tree: ClassicyAssetTree,
	resolve: (key: string) => ClassicyIconLeaf | undefined,
	isOwn: (key: string) => boolean,
): ClassicyIconCatalogRow[] {
	const rows: ClassicyIconCatalogRow[] = [];
	const visit = (group: ClassicyAssetTree, trail: string) => {
		for (const [name, node] of Object.entries(group)) {
			const key = trail ? `${trail}.${name}` : name;
			const leaf = resolve(key);
			if (leaf)
				rows.push({
					key,
					src: leaf.src,
					small: leaf.small ?? null,
					own: isOwn(key),
				});
			else if (typeof node === "object" && node !== null) visit(node, key);
		}
	};
	visit(tree, "");
	return rows;
}

/**
 * The rows by group, a key without its last segment, in the order of each
 * group's first row.
 */
export function classicyIconCatalogGroups(
	rows: readonly ClassicyIconCatalogRow[],
): { group: string; rows: ClassicyIconCatalogRow[] }[] {
	const groups = new Map<string, ClassicyIconCatalogRow[]>();
	for (const row of rows) {
		const group = row.key.split(".").slice(0, -1).join(".");
		const grouped = groups.get(group);
		if (grouped) grouped.push(row);
		else groups.set(group, [row]);
	}
	return [...groups].map(([group, grouped]) => ({ group, rows: grouped }));
}
