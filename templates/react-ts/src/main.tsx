import { Classicy } from "@classicy/classicy";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// The Appearance Packages: Classicy draws no desktop without one. Every one
// imported is offered in the Appearance control panel. A first visit starts
// in Platinum when it is imported, else in the first one imported; to start
// in another, seed it: <Classicy defaultState={{ System: { Manager: {
// Appearance: { packageId: "windows98" } } } }}>.
import "@classicy/appearance-platinum";
import "./main.css";
import { HelloApp } from "./HelloApp/HelloApp";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element not found");

createRoot(rootElement).render(
	<StrictMode>
		<Classicy>
			<HelloApp />
		</Classicy>
	</StrictMode>,
);
