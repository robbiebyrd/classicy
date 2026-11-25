import { useCallback, useSyncExternalStore } from "react";
import { subscribeClassicyFileSystem } from "@/SystemFolder/SystemResources/File/ClassicyFileSystem";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import { listClassicyTrashItems } from "@/SystemFolder/SystemResources/File/ClassicyTrash";

/**
 * Whether the desktop's Trash holds nothing, kept live: it re-renders its
 * caller only when that changes (Special ▸ Empty Trash… is dimmed while it
 * does, as Mac OS 8.1 dims it).
 */
export function useClassicyTrashEmpty(): boolean {
	const getFileSystem = useClassicyFileSystemAccessor();
	const subscribe = useCallback(
		(listener: () => void) =>
			subscribeClassicyFileSystem(getFileSystem().storageKey, listener),
		[getFileSystem],
	);
	const isEmpty = useCallback(
		() => listClassicyTrashItems(getFileSystem()).length === 0,
		[getFileSystem],
	);
	return useSyncExternalStore(subscribe, isEmpty, () => true);
}
