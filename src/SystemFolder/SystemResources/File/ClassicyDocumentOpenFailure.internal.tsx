import { type ReactNode, useCallback, useState } from "react";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";

/**
 * What an application says when a document it was handed cannot be read:
 * "The document “…” could not be opened." (the finder fix round's findings 8
 * and 27, C6). Never the browser's exception text.
 */
export const classicyDocumentCouldNotBeOpened = (name: string): string =>
	`The document “${name}” could not be opened.`;

/**
 * An application's own stop alert for documents it could not open, as Mac
 * OS 8.1's applications reported a document they were handed and could not
 * read (Easy Open hands any document to the application chosen): `report`
 * the document's name, with the application's own sentence when it has one
 * (else `classicyDocumentCouldNotBeOpened`), and render `alert` inside the
 * application's `ClassicyApp`. The alert is the application's own modal
 * window, so the application is in front while it shows; one shows at a
 * time, in order, a document already waiting not added twice.
 */
export const useClassicyDocumentOpenFailureAlert = (
	appId: string,
): { report: (name: string, label?: string) => void; alert: ReactNode } => {
	const [waiting, setWaiting] = useState<{ name: string; label: string }[]>([]);
	const report = useCallback(
		(name: string, label?: string) =>
			setWaiting((shown) =>
				shown.some((entry) => entry.name === name)
					? shown
					: [
							...shown,
							{ name, label: label ?? classicyDocumentCouldNotBeOpened(name) },
						],
			),
		[],
	);
	const first = waiting[0];
	const alert =
		first === undefined ? null : (
			<ClassicyAlert
				key={first.name}
				id={`${appId}_open_failed`}
				appId={appId}
				alertType="stop"
				label={first.label}
				buttons={[{ id: "ok", label: "OK", role: "default" }]}
				onClose={() => setWaiting((shown) => shown.slice(1))}
			/>
		);
	return { report, alert };
};
