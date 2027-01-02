import { CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	type ClassicyAssetTree,
	registerClassicyAssets,
} from "@/Appearance/ClassicyAssetRegistry";

const iconModules = import.meta.glob(
	"../../../../assets/img/icons/**/*.{png,gif,jpg,svg}",
	{ eager: true, import: "default" },
) as Record<string, string>;

const uiModules = import.meta.glob(
	"../../../../assets/img/ui/**/*.{png,gif,jpg,svg,webp}",
	{ eager: true, import: "default" },
) as Record<string, string>;

const icon = (filename: string): string => {
	const key = `../../../../assets/img/icons/${filename}`;
	return iconModules[key] ?? "";
};

const ui = (filename: string): string => {
	const key = `../../../../assets/img/ui/${filename}`;
	return uiModules[key] ?? "";
};

// Alias kept for consumers that typed their icon namespaces with it.
export type ClassicyIconMap = ClassicyAssetTree;

/**
 * Register custom icon namespaces at runtime.
 *
 * Call this once before rendering, typically in your app entry point.
 * Registration deep-merges into the package's icon tree (default: the
 * default package's, `CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID`, which every
 * lookup falls back to), so `registerClassicyIcons({ system: { alias } })`
 * replaces only that one entry. The function returns its argument with full TypeScript types so you
 * can keep a typed local reference for autocomplete:
 *
 * ```ts
 * import appIcon from './icon.png';
 * const MyIcons = registerClassicyIcons({ myApp: { icon: appIcon } });
 * // MyIcons.myApp.icon  — fully typed
 * // useClassicyAsset("icons", "myApp.icon")  — read at render time
 * ```
 */
export function registerClassicyIcons<T extends ClassicyAssetTree>(
	icons: T,
	packageId: string = CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
): T {
	registerClassicyAssets("icons", packageId, icons);
	return icons;
}

export const ClassicyIcons = {
	classicy: {
		logo: ui("classicy-logo.svg"),
		bg: ui("earth.webp"),
	},
	applications: {
		// The EPG icon set (station logos, ratings badges, cc/language marks)
		// moved out of classicy: it is product-lineup-specific, so the
		// consuming app registers it at runtime via registerClassicyIcons
		// under applications.epg.
		internetExplorer: {
			app: icon("applications/internet-explorer/app.png"),
			apple: icon("applications/internet-explorer/apple.png"),
			documentWarn: icon("applications/internet-explorer/document-warn.png"),
			document: icon("applications/internet-explorer/document.png"),
			downloadingFileAnimated: icon(
				"applications/internet-explorer/downloading-file-animated.png",
			),
			downloadingFile: icon(
				"applications/internet-explorer/downloading-file.png",
			),
			forward: icon("applications/internet-explorer/forward.png"),
			forwardOn: icon("applications/internet-explorer/forward-on.png"),
			backward: icon("applications/internet-explorer/backward.png"),
			backwardOn: icon("applications/internet-explorer/backward-on.png"),
			loaderAnimated: icon(
				"applications/internet-explorer/loader-animated.png",
			),
			loader: icon("applications/internet-explorer/loader.png"),
			refresh: icon("applications/internet-explorer/refresh.png"),
			refreshOn: icon("applications/internet-explorer/refresh-on.png"),
			clipboard: icon("applications/internet-explorer/clipboard.png"),
			compass: icon("applications/internet-explorer/compass.png"),
			documentDownload: icon(
				"applications/internet-explorer/document-download.png",
			),
			documentFolder: icon(
				"applications/internet-explorer/document-folder.png",
			),
			documentHome: icon("applications/internet-explorer/document-home.png"),
			documentLink: icon("applications/internet-explorer/document-link.png"),
			documentMoveToFolder: icon(
				"applications/internet-explorer/document-move-to-folder.png",
			),
			documentNews: icon("applications/internet-explorer/document-news.png"),
			documentShortcut: icon(
				"applications/internet-explorer/document-shortcut.png",
			),
			documentShortcutEdit: icon(
				"applications/internet-explorer/document-shortcut-edit.png",
			),
			documentSound: icon("applications/internet-explorer/document-sound.png"),
			documentWarning: icon(
				"applications/internet-explorer/document-warning.png",
			),
			editor: icon("applications/internet-explorer/editor.png"),
			favorites: icon("applications/internet-explorer/compass.png"),
			favoritesOn: icon("applications/internet-explorer/compass.png"),
			find: icon("applications/internet-explorer/find.png"),
			globe: icon("applications/internet-explorer/globe.png"),
			logo: icon("applications/internet-explorer/logo.png"),
			mailbox: icon("applications/internet-explorer/mailbox.png"),
			news: icon("applications/internet-explorer/news.png"),
			preferences: icon("applications/internet-explorer/preferences.png"),
			print: icon("applications/internet-explorer/print.png"),
			search: icon("applications/internet-explorer/search.png"),
		},
		netscape: {
			loaderAnimated: icon("applications/netscape/loader-animated.png"),
			loader: icon("applications/netscape/loader.png"),
		},
		pager: {
			app: icon("applications/pager/app.png"),
		},
		news: {
			app: icon("applications/news/app.png"),
		},
		pictureViewer: {
			app: icon("applications/picture-viewer/app.png"),
		},
		radio: {
			app: icon("applications/radio/app.png"),
		},
		registerWithApple: {
			app: icon("applications/register-with-apple/app.png"),
		},
		setupAssistant: {
			setupAssistant: icon("applications/setup-assistant/setup-assistant.png"),
		},
		stickies: {
			app: icon("applications/stickies/app.png"),
			controlButtonSprites: icon(
				"applications/stickies/control_button_sprites.png",
			),
			notes: icon("applications/stickies/notes.png"),
			stack: icon("applications/stickies/stack.png"),
		},
		stuffit: {
			app: icon("applications/stuffit/app.png"),
			compressing: icon("applications/stuffit/compressing.png"),
			file: icon("applications/stuffit/file.png"),
		},
		usenet: {
			app: icon("applications/usenet/usenet.png"),
			search: icon("applications/usenet/usenet_search.png"),
			server: icon("applications/usenet/usenet_server.png"),
		},
		systemProfiler: {
			app: icon("applications/system-profiler/app.png"),
		},
		simpletext: {
			app: icon("applications/simpletext/app.png"),
		},
		calculator: {
			app: icon("applications/calculator/app.png"),
		},
		findFile: {
			app: icon("applications/find-file/app.png"),
		},
	},
	controlPanels: {
		appearanceManager: {
			app: icon("control-panels/appearance-manager/app.png"),
			backgroundCenter: icon(
				"control-panels/appearance-manager/background-center.png",
			),
			backgroundFill: icon(
				"control-panels/appearance-manager/background-fill.png",
			),
			backgroundScale: icon(
				"control-panels/appearance-manager/background-scale.png",
			),
			backgroundTile: icon(
				"control-panels/appearance-manager/background-tile.png",
			),
			file: icon("control-panels/appearance-manager/file.png"),
			preferences: icon("control-panels/appearance-manager/preferences.png"),
		},
		appleMenuOptions: {
			app: icon("control-panels/apple-menu-options/app.png"),
		},
		controlStripManager: {
			app: icon("control-panels/control-strip/app.png"),
		},
		dateTimeManager: {
			dateTimeManager: icon(
				"control-panels/date-time-manager/date-time-manager.png",
			),
		},
		// Mac OS Easy Open's control panel icon, as Mac OS 8.1 ships it
		// (Infinite Mac's disk, resources/app-icons/control-panels/).
		easyOpen: {
			app: icon("control-panels/easy-open/app.png"),
		},
		keyboard: {
			app: icon("control-panels/keyboard/app.png"),
		},
		location: {
			app: icon("control-panels/location/app.png"),
			map: icon("control-panels/location/map.png"),
		},
		soundManager: {
			app: icon("control-panels/sound-manager/app.png"),
			extension: icon("control-panels/sound-manager/extension.png"),
			preferences: icon("control-panels/sound-manager/preferences.png"),
			sound33: icon("control-panels/sound-manager/sound-33.png"),
			sound66: icon("control-panels/sound-manager/sound-66.png"),
			soundMute: icon("control-panels/sound-manager/sound-mute.png"),
			soundOff: icon("control-panels/sound-manager/sound-off.png"),
			soundOn: icon("control-panels/sound-manager/sound-on.png"),
			stt: icon("control-panels/sound-manager/stt.png"),
			tts: icon("control-panels/sound-manager/tts.png"),
		},
	},
	system: {
		// 16 × 16 Control Strip module icons, lifted pixel-for-pixel from
		// HIGOS8 Figure 6-15.
		controlStrip: {
			// The Appearance module: a window over a palette of theme colors.
			appearance: icon("system/control-strip/appearance.png"),
			cd: icon("system/control-strip/cd.png"),
			fileSharing: icon("system/control-strip/file-sharing.png"),
			// 32 × 32: a module's file in System Folder:Control Strip Modules,
			// for modules that register no `fileIcon` of their own.
			moduleFile: icon("system/control-strip/module-file.png"),
			// The Screen Saver module: a monitor with a starry screen.
			screenSaver: icon("system/control-strip/screen-saver.png"),
			sleep: icon("system/control-strip/sleep.png"),
			sound: icon("system/control-strip/sound.png"),
			// The same speaker with its sound waves removed: sound is off.
			soundOff: icon("system/control-strip/sound-off.png"),
		},
		appleBlackOnWhite: icon("system/apple-black-on-white.png"),
		appleWhiteOnBlack: icon("system/apple-white-on-black.png"),
		bigSwitchOff: icon("system/big-switch-off.png"),
		bigSwitchOn: icon("system/big-switch-on.png"),
		// The shell's Shut Down dialog (the Windows shell's, under a package's
		// `layout.taskbar`): the power switch, as its own file so the key has
		// its own URL.
		shutDown: icon("system/shut-down.png"),
		clipboard: icon("system/clipboard.png"),
		comport1: icon("system/comport1.png"),
		comport2: icon("system/comport2.png"),
		error: icon("system/error.png"),
		extension: icon("system/extension.png"),
		help: icon("system/help.png"),
		info: icon("system/info.png"),
		internet: icon("system/internet.png"),
		macClassic: icon("system/mac-classic.png"),
		macWink: icon("system/mac-wink.png"),
		mac: icon("system/mac.png"),
		macos: icon("system/macos.png"),
		macosSvg: icon("system/macos.svg"),
		pig: icon("system/pig.png"),
		printer: icon("system/printer.png"),
		question: icon("system/question.png"),
		shockwave: icon("system/shockwave.png"),
		systemResources: icon("system/system-resources.png"),
		warn: icon("system/warn.png"),
		windows: icon("system/windows.png"),
		colors: {
			extension: icon("system/colors/extension.png"),
			pickerCmyk: icon("system/colors/picker-cmyk.png"),
			pickerCrayon: icon("system/colors/picker-crayon.png"),
			pickerHex: icon("system/colors/picker-hex.png"),
			pickerHls: icon("system/colors/picker-hls.png"),
			pickerHsv: icon("system/colors/picker-hsv.png"),
			pickerRgb: icon("system/colors/picker-rgb.png"),
		},
		desktop: {
			desktop: icon("system/desktop/desktop.png"),
		},
		display: {
			brightness: icon("system/display/brightness.png"),
			contrast: icon("system/display/contrast.png"),
		},
		drives: {
			cdrom: icon("system/drives/cdrom.png"),
			disk: icon("system/drives/disk.png"),
			driveExternal: icon("system/drives/drive-external.png"),
			dvdAudio: icon("system/drives/dvd-audio.png"),
			dvdVideo: icon("system/drives/dvd-video.png"),
			dvd: icon("system/drives/dvd.png"),
			floppyMac: icon("system/drives/floppy-mac.png"),
			floppyPc: icon("system/drives/floppy-pc.png"),
			floppy: icon("system/drives/floppy.png"),
			internetDrive: icon("system/drives/internet-drive.png"),
			networkDrive: icon("system/drives/network-drive.png"),
			raid: icon("system/drives/raid.png"),
			rom: icon("system/drives/rom.png"),
			// More kinds of drive and disk, added together so that a package or a file
			// entry can name them. The default package's pictures are Mac OS 8.5's.
			floppyAppleII: icon("system/drives/floppy-apple-ii.png"),
			removable: icon("system/drives/removable.png"),
			diskImage: icon("system/drives/disk-image.png"),
			pcCard: icon("system/drives/pc-card.png"),
		},
		extensions: {
			appleGuide: icon("system/extensions/apple-guide.png"),
			appleShare: icon("system/extensions/apple-share.png"),
			appleVision: icon("system/extensions/apple-vision.png"),
			contextMenus: icon("system/extensions/context-menus.png"),
			dateAndTime: icon("system/extensions/date-and-time.png"),
			ethernet: icon("system/extensions/ethernet.png"),
			fmRadio: icon("system/extensions/fm-radio.png"),
			quickdraw: icon("system/extensions/quickdraw.png"),
			quicktime: icon("system/extensions/quicktime.png"),
			quicktimeMpeg: icon("system/extensions/quicktime-mpeg.png"),
			screensaver: icon("system/extensions/screensaver.png"),
			soundManager: icon("system/extensions/sound-manager.png"),
		},
		files: {
			_1292: icon("system/files/129 2.png"),
			_1294: icon("system/files/129 4.png"),
			application: icon("system/files/application.png"),
			document: icon("system/files/document.png"),
			edition: icon("system/files/edition.png"),
			fileInvisible: icon("system/files/file-invisible.png"),
			filePc: icon("system/files/file-pc.png"),
			fileText: icon("system/files/file-text.png"),
			file: icon("system/files/file.png"),
			internationalization: icon("system/files/internationalization.png"),
			note: icon("system/files/note.png"),
			photo: icon("system/files/photo.png"),
			preferences: icon("system/files/preferences.png"),
			script: icon("system/files/script.png"),
			settingsSync: icon("system/files/settings-sync.png"),
			slideshow: icon("system/files/slideshow.png"),
			sound: icon("system/files/sound.png"),
			stationaryBlack: icon("system/files/stationary-black.png"),
			// More kinds of file, added together so that a package or a file
			// entry can name them. The default package's pictures are Mac OS 8.5's.
			deskAccessory: icon("system/files/desk-accessory.png"),
			moverObject: icon("system/files/mover-object.png"),
			sharedLibrary: icon("system/files/shared-library.png"),
			component: icon("system/files/component.png"),
			controlPanel: icon("system/files/control-panel.png"),
			fontTrueType: icon("system/files/font-true-type.png"),
			fontBitmap: icon("system/files/font-bitmap.png"),
			keyboardLayout: icon("system/files/keyboard-layout.png"),
			clippingSound: icon("system/files/clipping-sound.png"),
			clippingText: icon("system/files/clipping-text.png"),
			clippingPicture: icon("system/files/clipping-picture.png"),
			clipping: icon("system/files/clipping.png"),
		},
		folders: {
			appleMenuItem: icon("system/folders/apple_menu_item.png"),
			applicationSupport: icon("system/folders/application_support.png"),
			applications: icon("system/folders/applications.png"),
			assistant: icon("system/folders/assistant.png"),
			colorsyncProfiles: icon("system/folders/colorsync_profiles.png"),
			compressed: icon("system/folders/compressed.png"),
			contextualMenuItems: icon("system/folders/contextual_menu_items.png"),
			controlPanels: icon("system/folders/control_panels.png"),
			controlStrip: icon("system/folders/control_strip.png"),
			directory: icon("system/folders/directory.png"),
			extensions: icon("system/folders/extensions.png"),
			extras: icon("system/folders/extras.png"),
			favorites: icon("system/folders/favorites.png"),
			folderApple: icon("system/folders/folder-apple.png"),
			folderExtensions: icon("system/folders/folder-extensions.png"),
			folderFlip: icon("system/folders/folder-flip.png"),
			folderFonts: icon("system/folders/folder-fonts.png"),
			folderLdap: icon("system/folders/folder-ldap.png"),
			folderPreferences: icon("system/folders/folder-preferences.png"),
			folderPrinters: icon("system/folders/folder-printers.png"),
			folderSystemProtected: icon("system/folders/folder-system-protected.png"),
			folderSystem: icon("system/folders/folder-system.png"),
			fonts: icon("system/folders/fonts.png"),
			help: icon("system/folders/help.png"),
			internet: icon("system/folders/internet.png"),
			internetSearchSites: icon("system/folders/internet_search_sites.png"),
			languageAndRegion: icon("system/folders/language_and_region.png"),
			preferences: icon("system/folders/preferences.png"),
			// Mac OS 8.5's Recent Applications folder draws the Applications
			// folder's art; its file is a copy of its own (other bytes, the
			// same pixels), so its URL names its own key.
			recentApplications: icon("system/folders/recent_applications.png"),
			recentDocuments: icon("system/folders/recent_documents.png"),
			scripts: icon("system/folders/scripts.png"),
			startupItems: icon("system/folders/startup_items.png"),
			suitcaseSystem: icon("system/folders/suitcase-system.png"),
			suitcase: icon("system/folders/suitcase.png"),
			suitecaseSystem: icon("system/folders/suitecase-system.png"),
			system: icon("system/folders/system.png"),
			textEncodings: icon("system/folders/text_encodings.png"),
			utilities: icon("system/folders/utilities.png"),
			// More kinds of folder and suitcase, added together so that a package
			// or a file entry can name them. The default package's pictures are
			// Mac OS 8.5's.
			private: icon("system/folders/private.png"),
			owned: icon("system/folders/owned.png"),
			dropBox: icon("system/folders/drop-box.png"),
			shared: icon("system/folders/shared.png"),
			printMonitor: icon("system/folders/print-monitor.png"),
			recentServers: icon("system/folders/recent-servers.png"),
			readMe: icon("system/folders/read-me.png"),
			sounds: icon("system/folders/sounds.png"),
			scriptingAdditions: icon("system/folders/scripting-additions.png"),
			internetPlugIns: icon("system/folders/internet-plug-ins.png"),
			languageSupport: icon("system/folders/language-support.png"),
			sharedLibraries: icon("system/folders/shared-libraries.png"),
			printerDrivers: icon("system/folders/printer-drivers.png"),
			printerDescriptions: icon("system/folders/printer-descriptions.png"),
			voices: icon("system/folders/voices.png"),
			controlPanelsDisabled: icon("system/folders/control-panels-disabled.png"),
			extensionsDisabled: icon("system/folders/extensions-disabled.png"),
			startupItemsDisabled: icon("system/folders/startup-items-disabled.png"),
			shutdownItemsDisabled: icon("system/folders/shutdown-items-disabled.png"),
			systemExtensionsDisabled: icon(
				"system/folders/system-extensions-disabled.png",
			),
			workgroup: icon("system/folders/workgroup.png"),
			user: icon("system/folders/user.png"),
			applicationsProtected: icon("system/folders/applications-protected.png"),
			speakableItems: icon("system/folders/speakable-items.png"),
			appearance: icon("system/folders/appearance.png"),
			suitcaseDeskAccessory: icon("system/folders/suitcase-desk-accessory.png"),
			suitcaseFont: icon("system/folders/suitcase-font.png"),
		},
		network: {
			chooser: icon("system/network/chooser.png"),
			controlpanelInternet: icon("system/network/controlpanel-internet.png"),
			crypto: icon("system/network/crypto.png"),
			fileServer: icon("system/network/file-server.png"),
			globeAnimated: icon("system/network/globe-animated.png"),
			globe: icon("system/network/globe.png"),
			internetConfig: icon("system/network/internet-config.png"),
			internetServices: icon("system/network/internet-services.png"),
			internet: icon("system/network/internet.png"),
			ldapDirectory: icon("system/network/ldap-directory.png"),
			modem: icon("system/network/modem.png"),
			networkLocal: icon("system/network/network-local.png"),
			networkPublic: icon("system/network/network-public.png"),
			sslInvalid: icon("system/network/ssl-invalid.png"),
			sslWeb: icon("system/network/ssl-web.png"),
			ssl: icon("system/network/ssl.png"),
			terminal: icon("system/network/terminal.png"),
			usenet: icon("system/network/usenet.png"),
			userDirectory: icon("system/network/user-directory.png"),
			// More network places, servers and internet locations, added together so
			// that a package or a file entry can name them. The default package's
			// pictures are Mac OS 8.5's.
			appleTalkZone: icon("system/network/apple-talk-zone.png"),
			ftpServer: icon("system/network/ftp-server.png"),
			afpServer: icon("system/network/afp-server.png"),
			ipFileServer: icon("system/network/ip-file-server.png"),
			appleTalk: icon("system/network/apple-talk.png"),
			locationGeneric: icon("system/network/location-generic.png"),
			locationNews: icon("system/network/location-news.png"),
			locationMail: icon("system/network/location-mail.png"),
			locationFile: icon("system/network/location-file.png"),
			locationAppleShare: icon("system/network/location-apple-share.png"),
			locationFtp: icon("system/network/location-ftp.png"),
			locationHttp: icon("system/network/location-http.png"),
		},
		quicktime: {
			backwardButton: icon("system/quicktime/backward-button.svg"),
			cc: icon("system/quicktime/cc.png"),
			controlPanel: icon("system/quicktime/control-panel.png"),
			extension: icon("system/quicktime/extension.png"),
			forwardButton: icon("system/quicktime/forward-button.svg"),
			fullscreenButton: icon("system/quicktime/fullscreen-button.svg"),
			movieStationary: icon("system/quicktime/movie-stationary.png"),
			movie: icon("system/quicktime/movie.png"),
			pauseButton: icon("system/quicktime/pause-button.svg"),
			playButton: icon("system/quicktime/play-button.svg"),
			player: icon("system/quicktime/player.png"),
			splash: icon("system/quicktime/splash.png"),
			thumbSlider: icon("system/quicktime/thumb-slider.svg"),
			volumeSlider: icon("system/quicktime/volume-slider.svg"),
		},
		richTextEditor: {
			menubar: {
				alignCenterActive: icon(
					"system/rich-text-editor/menubar/align-center-active.png",
				),
				alignCenterDepressed: icon(
					"system/rich-text-editor/menubar/align-center-depressed.png",
				),
				alignCenterOff: icon(
					"system/rich-text-editor/menubar/align-center-off.png",
				),
				alignLeftActive: icon(
					"system/rich-text-editor/menubar/align-left-active.png",
				),
				alignLeftDepressed: icon(
					"system/rich-text-editor/menubar/align-left-depressed.png",
				),
				alignLeftOff: icon(
					"system/rich-text-editor/menubar/align-left-off.png",
				),
				alignRightActive: icon(
					"system/rich-text-editor/menubar/align-right-active.png",
				),
				alignRightDepressed: icon(
					"system/rich-text-editor/menubar/align-right-depressed.png",
				),
				alignRightOff: icon(
					"system/rich-text-editor/menubar/align-right-off.png",
				),
				boldActive: icon("system/rich-text-editor/menubar/bold-active.png"),
				boldDepressed: icon(
					"system/rich-text-editor/menubar/bold-depressed.png",
				),
				boldOff: icon("system/rich-text-editor/menubar/bold-off.png"),
				capsActive: icon("system/rich-text-editor/menubar/caps-active.png"),
				capsDepressed: icon(
					"system/rich-text-editor/menubar/caps-depressed.png",
				),
				capsOff: icon("system/rich-text-editor/menubar/caps-off.png"),
				indentActive: icon("system/rich-text-editor/menubar/indent-active.png"),
				indentOff: icon("system/rich-text-editor/menubar/indent-off.png"),
				italicActive: icon("system/rich-text-editor/menubar/italic-active.png"),
				italicDepressed: icon(
					"system/rich-text-editor/menubar/italic-depressed.png",
				),
				italicOff: icon("system/rich-text-editor/menubar/italic-off.png"),
				orderedListActive: icon(
					"system/rich-text-editor/menubar/ordered-list-active.png",
				),
				orderedListDepressed: icon(
					"system/rich-text-editor/menubar/ordered-list-depressed.png",
				),
				orderedListOff: icon(
					"system/rich-text-editor/menubar/ordered-list-off.png",
				),
				outdentActive: icon(
					"system/rich-text-editor/menubar/outdent-active.png",
				),
				outdentOff: icon("system/rich-text-editor/menubar/outdent-off.png"),
				ruleActive: icon("system/rich-text-editor/menubar/rule-active.png"),
				ruleOff: icon("system/rich-text-editor/menubar/rule-off.png"),
				search: icon("system/rich-text-editor/menubar/search.png"),
				underlineActive: icon(
					"system/rich-text-editor/menubar/underline-active.png",
				),
				underlineDepressed: icon(
					"system/rich-text-editor/menubar/underline-depressed.png",
				),
				underlineOff: icon("system/rich-text-editor/menubar/underline-off.png"),
				unorderedListActive: icon(
					"system/rich-text-editor/menubar/unordered-list-active.png",
				),
				unorderedListDepressed: icon(
					"system/rich-text-editor/menubar/unordered-list-depressed.png",
				),
				unorderedListOff: icon(
					"system/rich-text-editor/menubar/unordered-list-off.png",
				),
			},
		},
		security: {
			id: icon("system/security/id.png"),
			key: icon("system/security/key.png"),
		},
		sherlock: {
			searchData: icon("system/sherlock/search-data.png"),
			searchFiles: icon("system/sherlock/search-files.png"),
			search: icon("system/sherlock/search.png"),
			sherlock: icon("system/sherlock/sherlock.png"),
		},
		tags: {
			colors: {
				aqua: icon("system/tags/colors/aqua.png"),
				black: icon("system/tags/colors/black.png"),
				blue: icon("system/tags/colors/blue.png"),
				fuchsia: icon("system/tags/colors/fuchsia.png"),
				gray: icon("system/tags/colors/gray.png"),
				green: icon("system/tags/colors/green.png"),
				lime: icon("system/tags/colors/lime.png"),
				maroon: icon("system/tags/colors/maroon.png"),
				navy: icon("system/tags/colors/navy.png"),
				olive: icon("system/tags/colors/olive.png"),
				purple: icon("system/tags/colors/purple.png"),
				red: icon("system/tags/colors/red.png"),
				silver: icon("system/tags/colors/silver.png"),
				teal: icon("system/tags/colors/teal.png"),
				white: icon("system/tags/colors/white.png"),
				yellow: icon("system/tags/colors/yellow.png"),
			},
		},
	},
	ui: {
		halftoneLarge: ui("halftone-large.png"),
		menuDropdownArrowUp: ui("menu-dropdown-arrow-up.svg"),
		cursors: {
			hand: ui("cursors/cursor-hand.png"),
		},
	},
};

// The core's icon tree, under the default package's id: every package's icon
// lookups fall back to it (ClassicyAssetRegistry).
registerClassicyAssets(
	"icons",
	CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	ClassicyIcons,
);
