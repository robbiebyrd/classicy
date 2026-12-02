import { type FC as FunctionalComponent, useState } from "react";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import type { ClassicyFileDialogLocation } from "./ClassicyFileDialogMemory.internal";

/**
 * Navigation Services' Favorites ▸ Remove From Favorites… (Mac OS 8.5): a
 * movable modal dialog that removes one favorite, chosen in a pop-up, from
 * the menu. (8.5 opened its Favorites folder in the Finder instead; Classicy
 * keeps favorites in the dialogs' memory, not in a folder, so it asks here.)
 */
export const ClassicyFileDialogRemoveFavorite: FunctionalComponent<{
	id: string;
	appId: string;
	favorites: ClassicyFileDialogLocation[];
	onRemove: (location: ClassicyFileDialogLocation) => void;
	onClose: () => void;
}> = ({ id, appId, favorites, onRemove, onClose }) => {
	const [index, setIndex] = useState(0);
	const chosen = favorites[index];
	return (
		<ClassicyWindow
			id={id}
			appId={appId}
			title={"Remove From Favorites"}
			modal={true}
			hideIcon={true}
			closable={false}
			resizable={false}
			zoomable={false}
			collapsable={false}
			scrollable={false}
			initialSize={[0, 0]}
			initialPosition={["center", "center"]}
			analyticsExclude
		>
			<div className={"classicyFileDialogRemoveFavorite"}>
				<ClassicyPopUpMenu
					id={`${id}-favorite`}
					label={"Remove:"}
					labelPosition={"left"}
					options={favorites.map((f, i) => ({
						value: String(i),
						label: f.name,
					}))}
					selected={String(index)}
					onChangeFunc={(e) => setIndex(Number(e.target.value))}
				/>
				<div className={"classicyFileDialogRemoveFavoriteButtons"}>
					<ClassicyButton onClickFunc={onClose}>Cancel</ClassicyButton>
					<ClassicyButton
						isDefault={true}
						disabled={chosen === undefined}
						onClickFunc={() => {
							if (chosen) onRemove(chosen);
							onClose();
						}}
					>
						Remove
					</ClassicyButton>
				</div>
			</div>
		</ClassicyWindow>
	);
};
