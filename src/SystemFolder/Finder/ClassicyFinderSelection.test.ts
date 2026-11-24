// The Finder selection Find File reads ("in the Finder selection"): the
// selection of the place acted in last, a Finder window or the desktop,
// that still selects something; session only.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearClassicyFinderWindowSelection,
	getClassicyFinderSelection,
	resetClassicyFinderSelectionForTests,
	setClassicyFinderDesktopSelection,
	setClassicyFinderWindowSelection,
	subscribeClassicyFinderSelection,
	touchClassicyFinderDesktopSelection,
	touchClassicyFinderWindowSelection,
} from "@/SystemFolder/Finder/ClassicyFinderSelection.internal";

beforeEach(() => resetClassicyFinderSelectionForTests());

describe("the Finder selection", () => {
	it("is empty with nothing selected anywhere", () => {
		expect(getClassicyFinderSelection()).toEqual([]);
		setClassicyFinderWindowSelection("HD", []);
		setClassicyFinderDesktopSelection([]);
		expect(getClassicyFinderSelection()).toEqual([]);
	});

	it("is the selection changed last, a window's or the desktop's", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		expect(getClassicyFinderSelection()).toEqual(["HD:Games"]);
		setClassicyFinderDesktopSelection(["Backup"]);
		expect(getClassicyFinderSelection()).toEqual(["Backup"]);
		setClassicyFinderWindowSelection("HD", ["HD:Games", "HD:Apps"]);
		expect(getClassicyFinderSelection()).toEqual(["HD:Games", "HD:Apps"]);
	});

	// 8.1: a folder opened from its window stays the selection while its new
	// window, with nothing selected, comes forward (Find File then searched
	// Mac OS Read Me Files, Infinite Mac).
	it("stays with a window behind when the window in front selects nothing", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Read Me Files"]);
		setClassicyFinderWindowSelection("HD:Read Me Files", []);
		expect(getClassicyFinderSelection()).toEqual(["HD:Read Me Files"]);
	});

	it("passes to the selection changed before when the last one empties", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		setClassicyFinderDesktopSelection(["Backup"]);
		setClassicyFinderDesktopSelection([]);
		expect(getClassicyFinderSelection()).toEqual(["HD:Games"]);
	});

	it("goes with its window", () => {
		setClassicyFinderDesktopSelection(["Backup"]);
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		clearClassicyFinderWindowSelection("HD");
		expect(getClassicyFinderSelection()).toEqual(["Backup"]);
	});

	it("does not count the same selection again as a change", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		setClassicyFinderDesktopSelection(["Backup"]);
		// The Finder publishing the window's unchanged selection again does
		// not make it the newer one.
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		expect(getClassicyFinderSelection()).toEqual(["Backup"]);
	});

	// 8.1 had one selection, so the place acted in last is the one searched:
	// a click on the item already selected, or the place made active again
	// (its window focused, the desktop clicked), makes its selection the
	// Finder selection again.
	it("returns to a window whose selection is touched", () => {
		setClassicyFinderWindowSelection("HD:One", ["HD:One:A"]);
		setClassicyFinderWindowSelection("HD:Two", ["HD:Two:B"]);
		touchClassicyFinderWindowSelection("HD:One");
		expect(getClassicyFinderSelection()).toEqual(["HD:One:A"]);
		touchClassicyFinderWindowSelection("HD:Two");
		expect(getClassicyFinderSelection()).toEqual(["HD:Two:B"]);
	});

	it("returns to the desktop when its selection is touched", () => {
		setClassicyFinderDesktopSelection(["HD:Folder"]);
		setClassicyFinderWindowSelection("HD:Folder", ["HD:Folder:F"]);
		touchClassicyFinderDesktopSelection();
		expect(getClassicyFinderSelection()).toEqual(["HD:Folder"]);
	});

	it("leaves a touched place that selects nothing aside", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Read Me Files"]);
		setClassicyFinderWindowSelection("HD:Read Me Files", []);
		touchClassicyFinderWindowSelection("HD:Read Me Files");
		touchClassicyFinderDesktopSelection();
		touchClassicyFinderWindowSelection("HD:Never Opened");
		expect(getClassicyFinderSelection()).toEqual(["HD:Read Me Files"]);
	});

	it("tells listeners when a touch changes it, and only then", () => {
		setClassicyFinderWindowSelection("HD:One", ["HD:One:A"]);
		setClassicyFinderDesktopSelection(["Backup"]);
		const listener = vi.fn();
		const stop = subscribeClassicyFinderSelection(listener);
		touchClassicyFinderDesktopSelection();
		expect(listener).not.toHaveBeenCalled();
		touchClassicyFinderWindowSelection("HD:One");
		expect(listener).toHaveBeenCalledTimes(1);
		touchClassicyFinderWindowSelection("HD:One");
		expect(listener).toHaveBeenCalledTimes(1);
		stop();
	});

	it("tells listeners when it changes, and only then, keeping its array", () => {
		const listener = vi.fn();
		const stop = subscribeClassicyFinderSelection(listener);
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		const first = getClassicyFinderSelection();
		expect(listener).toHaveBeenCalledTimes(1);
		setClassicyFinderWindowSelection("HD", ["HD:Games"]);
		setClassicyFinderDesktopSelection([]);
		expect(listener).toHaveBeenCalledTimes(1);
		expect(getClassicyFinderSelection()).toBe(first);
		setClassicyFinderDesktopSelection(["Backup"]);
		expect(listener).toHaveBeenCalledTimes(2);
		stop();
		setClassicyFinderDesktopSelection(["Trash"]);
		expect(listener).toHaveBeenCalledTimes(2);
	});

	it("is never in the store or localStorage", () => {
		setClassicyFinderWindowSelection("HD", ["HD:Secret Plans"]);
		expect(JSON.stringify({ ...localStorage })).not.toContain("Secret Plans");
	});
});
