// An application's own alert for documents it could not open shows one alert
// at a time, and a document already waiting is not added twice (finder-fix2
// finding 12, E18: the dedupe had no test; without it a second report of one
// name left an alert up after OK).
import "@/__tests__/withPlatinum";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	classicyDocumentCouldNotBeOpened,
	useClassicyDocumentOpenFailureAlert,
} from "@/SystemFolder/SystemResources/File/ClassicyDocumentOpenFailure.internal";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

afterEach(cleanup);

let report: ((name: string, label?: string) => void) | undefined;
const Probe = () => {
	const failure = useClassicyDocumentOpenFailureAlert("Probe.app");
	useEffect(() => {
		report = failure.report;
	}, [failure.report]);
	return <>{failure.alert}</>;
};
const shown = (name: string) =>
	screen.queryAllByText(classicyDocumentCouldNotBeOpened(name));
const ok = () =>
	act(() => {
		fireEvent.click(screen.getByRole("button", { name: "OK" }));
	});

describe("useClassicyDocumentOpenFailureAlert", () => {
	it("shows one alert for a name reported twice, and none after OK", () => {
		render(<Probe />);
		act(() => {
			report?.("Shared");
			report?.("Shared");
		});
		expect(shown("Shared")).toHaveLength(1);
		ok();
		expect(shown("Shared")).toHaveLength(0);
		expect(screen.queryByRole("button", { name: "OK" })).toBeNull();
	});

	it("shows two names one after the other", () => {
		render(<Probe />);
		act(() => {
			report?.("Shared");
			report?.("Notes");
		});
		expect(shown("Shared")).toHaveLength(1);
		expect(shown("Notes")).toHaveLength(0);
		ok();
		expect(shown("Notes")).toHaveLength(1);
		ok();
		expect(screen.queryByRole("button", { name: "OK" })).toBeNull();
	});
});
