// One tab uses the desktop: ClassicyDesktop draws the desktop in the tab that
// holds the session, and in another tab a screen saying it is open elsewhere,
// with Use Here.
import "@/__tests__/withPlatinum";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type FakeWebLocks,
	installFakeWebLocks,
	settleClassicySession,
} from "@/__tests__/fakeWebLocks";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { ClassicySessionElsewhere } from "@/SystemFolder/SystemResources/Session/ClassicySessionElsewhere";
import {
	ClassicySessionTakeoverError,
	getClassicySessionStatus,
	resetClassicySessionForTests,
} from "@/SystemFolder/SystemResources/Session/ClassicySessionLock";

vi.mock("howler", () => ({
	Howl: class {
		play = vi.fn();
		stop = vi.fn();
		volume = vi.fn();
		unload = vi.fn();
		playing = vi.fn().mockReturnValue(false);
	},
}));

const LOCK = "classicy-desktop-session";
const ELSEWHERE = "This desktop is open in another tab";

describe("ClassicyDesktop under the session lock", () => {
	let locks: FakeWebLocks;

	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
		resetClassicySessionForTests();
		locks = installFakeWebLocks();
	});

	afterEach(() => {
		resetClassicySessionForTests();
		locks.uninstall();
	});

	const renderDesktop = (sessionLock?: boolean) =>
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop sessionLock={sessionLock} />
			</ClassicyAppManagerProvider>,
		);

	it("draws the desktop in the tab that holds it", async () => {
		const { container } = renderDesktop();
		await act(settleClassicySession);
		expect(getClassicySessionStatus()).toBe("owner");
		expect(container.querySelector("#classicyDesktop")).not.toBeNull();
		expect(screen.queryByText(ELSEWHERE)).toBeNull();
	});

	it("mounts nothing while the answer is pending", () => {
		const { container } = renderDesktop();
		expect(getClassicySessionStatus()).toBe("pending");
		expect(container.querySelector("#classicyDesktop")).toBeNull();
	});

	it("draws the open-elsewhere screen, and no desktop, while another tab holds it", async () => {
		locks.holdElsewhere(LOCK);
		const { container } = renderDesktop();
		await act(settleClassicySession);
		expect(screen.getByRole("alert")).toHaveTextContent(ELSEWHERE);
		expect(container.querySelector("#classicyDesktop")).toBeNull();
		expect(screen.getByRole("button", { name: "Use Here" })).toBeEnabled();
	});

	it("takes the desktop over from the other tab when it lets go", async () => {
		const release = locks.holdElsewhere(LOCK);
		const reload = vi.fn();
		vi.stubGlobal("location", { ...window.location, reload });
		try {
			renderDesktop();
			await act(settleClassicySession);
			fireEvent.click(screen.getByRole("button", { name: "Use Here" }));
			expect(
				screen.getByRole("button", { name: "Moving the desktop here…" }),
			).toBeDisabled();
			release();
			await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("asks for nothing with sessionLock={false}: the desktop draws in every tab", async () => {
		locks.holdElsewhere(LOCK);
		const { container } = renderDesktop(false);
		await act(settleClassicySession);
		expect(getClassicySessionStatus()).toBe("unlocked");
		expect(container.querySelector("#classicyDesktop")).not.toBeNull();
	});
});

describe("ClassicySessionElsewhere", () => {
	it("runs Use Here once, then waits", () => {
		const onUseHere = vi.fn(() => new Promise<void>(() => {}));
		render(<ClassicySessionElsewhere onUseHere={onUseHere} />);
		fireEvent.click(screen.getByRole("button", { name: "Use Here" }));
		fireEvent.click(
			screen.getByRole("button", { name: "Moving the desktop here…" }),
		);
		expect(onUseHere).toHaveBeenCalledTimes(1);
	});

	it("puts Use Here back, with the reason, when the other tab refuses", async () => {
		const onUseHere = vi.fn(() =>
			Promise.reject(new ClassicySessionTakeoverError("refused")),
		);
		render(<ClassicySessionElsewhere onUseHere={onUseHere} />);
		fireEvent.click(screen.getByRole("button", { name: "Use Here" }));
		expect(
			await screen.findByText(/could not save its changes, so it kept/),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Use Here" })).toBeEnabled();
	});

	it("puts Use Here back when the desktop cannot be moved", async () => {
		const onUseHere = vi.fn(() => Promise.reject(new Error("no lock")));
		render(<ClassicySessionElsewhere onUseHere={onUseHere} />);
		fireEvent.click(screen.getByRole("button", { name: "Use Here" }));
		expect(
			await screen.findByText(
				"The desktop could not be moved to this tab. Try again.",
			),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Use Here" })).toBeEnabled();
	});

	it("merges className and style onto its root", () => {
		const { container } = render(
			<ClassicySessionElsewhere className="host" style={{ height: "300px" }} />,
		);
		const root = container.firstElementChild as HTMLElement;
		expect(root).toHaveClass("classicySessionElsewhere", "host");
		expect(root.style.height).toBe("300px");
	});
});
