import {
	ClassicyApp,
	ClassicyButton,
	ClassicyControlGroup,
	ClassicyInput,
	ClassicyWindow,
	quitMenuItemHelper,
	registerClassicyIcons,
} from "@classicy/classicy";
import { useMemo, useState } from "react";
import helloIcon from "./hello.png";
import "./HelloApp.css";
import "./HelloAppManifest";

const appId = "Hello.app";
// The internal name: Classicy builds action types from it, so keep it one word.
const appName = "Hello";

const icons = registerClassicyIcons({ hello: { app: helloIcon } });

export const HelloApp = () => {
	const appIcon = icons.hello.app;
	const [name, setName] = useState("");
	const [greeting, setGreeting] = useState("Hello, world!");

	const appMenu = useMemo(
		() => [
			{
				id: "file",
				title: "File",
				menuChildren: [quitMenuItemHelper(appId, appName, appIcon)],
			},
		],
		[appIcon],
	);

	return (
		<ClassicyApp
			id={appId}
			name={appName}
			icon={appIcon}
			defaultWindow="hello_main"
			showInQuickLaunch
		>
			<ClassicyWindow
				id="hello_main"
				appId={appId}
				title="Hello"
				icon={appIcon}
				appMenu={appMenu}
				initialSize={[420, 260]}
				initialPosition={[80, 80]}
			>
				<div className="helloApp">
					<p>{greeting}</p>
					<ClassicyControlGroup label="Say hello">
						<ClassicyInput
							id="hello_name"
							labelTitle="Your name:"
							onChangeFunc={(event) => setName(event.target.value)}
						/>
						<ClassicyButton
							isDefault
							onClickFunc={() =>
								setGreeting(`Hello, ${name.trim() || "world"}!`)
							}
						>
							Greet
						</ClassicyButton>
					</ClassicyControlGroup>
				</div>
			</ClassicyWindow>
		</ClassicyApp>
	);
};
