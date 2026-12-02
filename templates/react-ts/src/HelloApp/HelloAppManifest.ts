import { registerApp } from "@classicy/classicy";

// The app's manifest. Its description is the balloon help for the app's
// desktop icon. Add a reducer, actions and a state schema here as the app
// grows (docs/BUILDING-APPS.md in the Classicy repository, "Manifests").
registerApp({
	id: "Hello.app",
	description:
		"A starter Classicy application. Edit src/HelloApp to make it yours.",
});
