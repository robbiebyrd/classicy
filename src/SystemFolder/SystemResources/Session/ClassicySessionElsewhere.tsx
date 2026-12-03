import "./ClassicySessionElsewhere.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useMemo,
	useState,
} from "react";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { getThemeVars } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	ClassicySessionTakeoverError,
	takeOverClassicySession,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";

interface ClassicySessionElsewhereProps {
	/** Extra class names, merged onto the screen's root after its own. */
	className?: string;
	/** Inline style, merged onto the screen's root after the core theme variables. */
	style?: CSSProperties;
	/** What "Use Here" runs; `takeOverClassicySession` unless a test passes
	 * one. A rejection puts the button back with the reason. */
	onUseHere?: () => Promise<void>;
}

/**
 * What `ClassicyDesktop` draws in place of the desktop while another tab of
 * the same site holds it (`ClassicySessionLock`): one tab at a time saves the
 * desktop and its files, so two never overwrite each other. "Use Here" moves
 * the desktop to this tab: the other tab saves what it has and shows this
 * screen, and this one reloads with what it saved. Styled from the core
 * default theme's variables, which it sets on its own root, as
 * `ClassicyNoAppearancePackage` is.
 */
export const ClassicySessionElsewhere: FunctionalComponent<
	ClassicySessionElsewhereProps
> = ({ className, style, onUseHere = () => takeOverClassicySession() }) => {
	const [moving, setMoving] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const rootStyle = useMemo(
		() =>
			({
				...getThemeVars(CLASSICY_CORE_DEFAULT_THEME),
				...style,
			}) as CSSProperties,
		[style],
	);
	return (
		<div
			className={classNames("classicySessionElsewhere", className)}
			style={rootStyle}
		>
			<div className={"classicySessionElsewhereMessage"} role={"alert"}>
				<h1 className={"classicySessionElsewhereHeading"}>
					This desktop is open in another tab
				</h1>
				<p className={"classicySessionElsewhereBody"}>
					Only one tab can use it at a time, so neither tab overwrites the
					other's changes. Use it here to move it to this tab; the other tab
					saves its changes and stops.
				</p>
				<button
					type={"button"}
					className={"classicySessionElsewhereButton"}
					disabled={moving}
					onClick={() => {
						setMoving(true);
						setProblem(null);
						onUseHere().catch((error: unknown) => {
							setMoving(false);
							setProblem(
								error instanceof ClassicySessionTakeoverError &&
									error.reason === "refused"
									? "The other tab could not save its changes, so it kept the desktop. Try again, or close that tab."
									: "The desktop could not be moved to this tab. Try again.",
							);
						});
					}}
				>
					{moving ? "Moving the desktop here…" : "Use Here"}
				</button>
				{problem && (
					<p className={"classicySessionElsewhereProblem"} role={"status"}>
						{problem}
					</p>
				)}
			</div>
		</div>
	);
};
