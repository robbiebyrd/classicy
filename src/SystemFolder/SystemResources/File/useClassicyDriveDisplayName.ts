import { useCallback, useContext, useSyncExternalStore } from "react";
import { subscribeClassicyActiveAppearancePackage } from "@/Appearance/ClassicyActiveAppearancePackage.internal";
import { CLASSICY_DEFAULT_FILE_SYSTEM_STORAGE_KEY } from "@/SystemFolder/SystemResources/File/ClassicyDesktopFileSystemKey.internal";
import { subscribeClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import {
	ClassicyDefaultFileSystemContext,
	useClassicyFileSystemAccessor,
} from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { classicyDriveDisplayName } from "@/SystemFolder/SystemResources/File/ClassicyStartupDiskName";

/**
 * The shown name of `drive` (a drive's key) on the desktop's file system,
 * live: `classicyDriveDisplayName` for the active package, re-read when the
 * tree or the package changes, re-rendering only when the name does. For a
 * component that holds no subscribed `fs` (a desktop icon); one that does
 * uses `useClassicyVolumeNames(fs)`. Undefined for an undefined `drive`.
 */
export const useClassicyDriveDisplayName = (
	drive: string | undefined,
): string | undefined => {
	const { storageKey } = useContext(ClassicyDefaultFileSystemContext);
	const key = storageKey ?? CLASSICY_DEFAULT_FILE_SYSTEM_STORAGE_KEY;
	const getFileSystem = useClassicyFileSystemAccessor();
	const subscribe = useCallback(
		(listener: () => void) => {
			const stopTree = subscribeClassicyFileSystem(key, listener);
			const stopPackage = subscribeClassicyActiveAppearancePackage(listener);
			return () => {
				stopTree();
				stopPackage();
			};
		},
		[key],
	);
	const read = useCallback(
		() =>
			drive === undefined
				? undefined
				: classicyDriveDisplayName(getFileSystem(), drive),
		[drive, getFileSystem],
	);
	return useSyncExternalStore(subscribe, read, read);
};
