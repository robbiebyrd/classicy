import {
	type FC as FunctionalComponent,
	useEffect,
	useRef,
	useState,
} from "react";
import { ClassicyEmptyTrashAlert } from "@/SystemFolder/SystemResources/Desktop/ClassicySpecialMenu";
import { useClassicyFileSystemAccessor } from "@/SystemFolder/SystemResources/File/ClassicyFileSystemContext";
import {
	classicyTrashItemCount,
	classicyTrashSize,
} from "@/SystemFolder/SystemResources/File/ClassicyTrashSize.internal";

type ClassicyEmptyTrashDialogProps = {
	/** Remove the Trash's contents for good (after OK). */
	onEmpty: () => void;
	/** Close the dialog (after either button, or with nothing to empty). */
	onClose: () => void;
};

/**
 * Special ▸ Empty Trash…'s alert, as `ClassicyDesktop` draws it: the items
 * in the Trash counted (`classicyTrashItemCount`) and their size added up
 * when it opens, then the
 * caution alert (`ClassicyEmptyTrashAlert`) over the desktop's scrim, drawn
 * once, with its text complete. With nothing in the Trash (the command is
 * dimmed then, but a host may dispatch the dialog) it closes at once and
 * draws nothing.
 */
export const ClassicyEmptyTrashDialog: FunctionalComponent<
	ClassicyEmptyTrashDialogProps
> = ({ onEmpty, onClose }) => {
	const getFileSystem = useClassicyFileSystemAccessor();
	// Every item in it, those inside its folders included (8.1 counts so).
	const [itemCount] = useState(() => classicyTrashItemCount(getFileSystem()));
	const [size, setSize] = useState<number | null>(null);
	const onCloseRef = useRef(onClose);
	onCloseRef.current = onClose;
	useEffect(() => {
		if (itemCount === 0) {
			onCloseRef.current();
			return;
		}
		let live = true;
		void classicyTrashSize(getFileSystem()).then((bytes) => {
			if (live) setSize(bytes);
		});
		return () => {
			live = false;
		};
	}, [itemCount, getFileSystem]);
	if (itemCount === 0 || size === null) return null;
	return (
		<div className={"classicyDesktopDialogOverlay"}>
			<ClassicyEmptyTrashAlert
				itemCount={itemCount}
				size={size}
				onEmpty={onEmpty}
				onClose={onClose}
			/>
		</div>
	);
};
