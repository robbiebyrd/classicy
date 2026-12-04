import type { ClassicyPathDisplayDeclaration } from "@/Appearance/ClassicyAppearancePackage";
import { getRegisteredClassicyAppearancePackageOrDefault } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { getClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import type { ClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { ClassicyFileSystemEntryFileType } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemModel";

// Store-free, as `ClassicyStartupDiskName.ts` is: shared by the drives'
// shown names (a drive's letter in "Zip 100 (D:)") and the shown paths
// (`ClassicyDisplayPath.ts`), which import each other's halves otherwise.

const CORE_DECLARATION: Readonly<ClassicyPathDisplayDeclaration> =
	Object.freeze({});

/**
 * The active (or given) package's `pathDisplay`, else the core's (none: the
 * file system's separator and the drive's shown name).
 */
export const getClassicyPathDisplayDeclaration = (
	packageId?: string,
): Readonly<ClassicyPathDisplayDeclaration> =>
	getRegisteredClassicyAppearancePackageOrDefault(
		packageId ?? getClassicyAssetPackageSource()?.getId(),
	)?.pathDisplay ?? CORE_DECLARATION;

/** The drives at the root of the tree, in the order it lists them (the startup disk first). */
export const classicyDriveKeys = (fs: ClassicyFileSystem): string[] =>
	Object.keys(fs.filterByType("", ClassicyFileSystemEntryFileType.Drive));

/** The first letter a drive takes: Windows' first hard disk is C:. */
const FIRST_DRIVE_LETTER = "C".charCodeAt(0);
const LAST_DRIVE_LETTER = "Z".charCodeAt(0);

/**
 * The letter `drive` (a drive's key) is written with under a package whose
 * `pathDisplay.root` is `"driveLetter"`: the startup disk (the first drive)
 * `C:`, each other the next letter in the order the tree lists them, none
 * past `Z:`. Undefined for a key that is no drive at the root, or past `Z:`.
 */
export const classicyDriveLetter = (
	fs: ClassicyFileSystem,
	drive: string,
): string | undefined => {
	const index = classicyDriveKeys(fs).indexOf(drive);
	if (index < 0) return undefined;
	const code = FIRST_DRIVE_LETTER + index;
	return code > LAST_DRIVE_LETTER ? undefined : `${String.fromCharCode(code)}:`;
};

/**
 * The drive (its key) written with `letter` (`"d:"` or `"D:"`), or
 * undefined when no drive takes it.
 */
export const classicyDriveForLetter = (
	fs: ClassicyFileSystem,
	letter: string,
): string | undefined => {
	const wanted = letter.toUpperCase();
	return classicyDriveKeys(fs).find(
		(drive) => classicyDriveLetter(fs, drive) === wanted,
	);
};

/** Whether `packageId`'s package (the active one by default) writes drives by letter. */
export const classicyWritesDriveLetters = (packageId?: string): boolean =>
	getClassicyPathDisplayDeclaration(packageId).root === "driveLetter";
