#!/usr/bin/env node
// Captures the Windows 98 Second Edition reference screenshots from a local
// QEMU (docs: packages/appearance/windows98/EVIDENCE.md; the screenshots
// folder's README). A dev tool, not shipped (the package's `files` holds no
// `bin/`): the captures are references, committed in
// `packages/appearance/windows98/resources/screenshots/windows98/`.
//
//   node packages/appearance/windows98/bin/capture-references.mjs batch
//   node packages/appearance/windows98/bin/capture-references.mjs install <stage>
//   node packages/appearance/windows98/bin/capture-references.mjs run <out> [--scenes <names>]
//   node packages/appearance/windows98/bin/capture-references.mjs serve <port> <out>
//
// Everything QEMU reads or writes lives in CACHE (~/.cache/classicy-win98),
// outside the repository: the disk image, the batch floppy's folder, the QMP
// socket and the frames. Each invocation's QEMU listens on a QMP socket of
// its own (`qmp-<pid>.sock`, printed when it boots), so a second invocation
// never drives the first one's machine; a second QEMU on the same disk
// exits at once (QEMU locks the image), and the invocation that started it
// fails then. The Windows 98 SE CD (`~/Windows 98 Second
// Edition.iso`, archive.org's `windows-98-second-edition_202103`, the
// release the package's art was read from) is attached read-only; nothing
// of it is copied into the repository. The product key is read from
// CLASSICY_WIN98_PRODUCT_KEY or `CACHE/product-key.txt`, never from the
// repository.
//
// `batch` writes `CACHE/batch/MSBATCH.INF` (Setup's answer file, below).
// `install <stage>` plays one stage of INSTALL (fdisk, format, setup, prepare)
// on its own QEMU boot; the last, `prepare`, leaves the desktop as the
// captures want it and saves it as the disk's internal snapshot `desktop`.
// `run` starts from that snapshot for every scene (`loadvm desktop`), so each
// scene begins on the same desktop at the same virtual time, and saves every
// capture it names to `<out>` as QEMU's own screendump (PNG, the guest's
// framebuffer, its hardware cursor included). `serve` loads the snapshot and
// listens on 127.0.0.1:<port> (POST /do, a JSON list of steps; GET /frame,
// the current frame as PNG; GET /scene/<name>, one scene; GET /quit), to work
// out a scene step by step; it refuses a request a web page sends
// (`refusedCaptureRequest`), and runs the requests it takes one at a time,
// in the order they came. `CLASSICY_ATTACH=<socket> ... serve` drives a QEMU
// an earlier `serve` left running, by the socket it printed.
//
// QEMU runs under `nice -n 15`, one at a time, with TCG (no KVM): Windows 98
// SE's NDIS and IOS fail on a fast CPU's timing loops, and a VM with no NIC
// and an emulated Pentium II at TCG speed stays clear of both.

import { spawn } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { createConnection } from "node:net";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
// The rule for capture names and for whom `serve` obeys is System 7's
// capture tool's, kept in one place.
import {
	captureFileName,
	refusedCaptureRequest,
} from "../../system7/bin/captureSafety.mjs";

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), "../../../../..");
const { PNG } = createRequire(join(REPO_ROOT, "package.json"))("pngjs");

export const CACHE = join(homedir(), ".cache", "classicy-win98");
export const ISO = join(homedir(), "Windows 98 Second Edition.iso");
export const DISK = join(CACHE, "win98se.qcow2");
/** This invocation's QMP socket: its own, so it reaches only the QEMU it
 * started. */
const QMP_SOCKET = join(CACHE, `qmp-${process.pid}.sock`);
const BATCH_DIR = join(CACHE, "batch");
const SNAPSHOT = "desktop";

/** The screen the captures are taken at. */
export const SCREEN = { width: 640, height: 480 };

/** Windows 98 has no absolute pointer for a PS/2 mouse, and the counts a
 * relative motion moves it by depend on its acceleration and on reports
 * the guest drops while busy, so `move` is closed-loop: it finds the
 * standard arrow in the framebuffer (the Cirrus hardware cursor, which
 * `screendump` draws in) and sends the rest of the way, one count a
 * report, until the arrow's hot spot is on the target. */
const STEP = 1;
/** Windows 98's standard arrow: `#` black, `.` white, space unchecked;
 * its hot spot is the top-left pixel. */
export const ARROW = [
	"#          ",
	"##         ",
	"#.#        ",
	"#..#       ",
	"#...#      ",
	"#....#     ",
	"#.....#    ",
	"#......#   ",
	"#.......#  ",
	"#........# ",
	"#.....#####",
	"#..#..#    ",
	"#.# #..#   ",
	"##  #..#   ",
	"#    #..#  ",
	"     #..#  ",
	"      #..# ",
	"      #..# ",
	"       ##  ",
];
const ARROW_PIXELS = ARROW.flatMap((row, dy) =>
	[...row].flatMap((c, dx) =>
		c === "#" ? [[dx, dy, 0]] : c === "." ? [[dx, dy, 255]] : [],
	),
);

/** How much of the arrow a match at the right or bottom edge must show:
 * half its pixels, black and white among them, so a black line or a lone
 * black pixel at the edge is never taken for it. */
const ARROW_MIN_VISIBLE = Math.ceil(ARROW_PIXELS.length / 2);

/** The arrow's hot spot in a decoded frame, or null when the pointer is
 * another shape (an I-beam, the hourglass) or off the screen. Pixels past
 * the right or bottom edge are not checked, so an arrow at an edge is
 * still found while at least half of it shows (`ARROW_MIN_VISIBLE`). */
export function findArrow(png) {
	const { width, height, data } = png;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let match = true;
			let visible = 0;
			let black = false;
			let white = false;
			for (const [dx, dy, v] of ARROW_PIXELS) {
				const px = x + dx;
				const py = y + dy;
				if (px >= width || py >= height) continue;
				const i = (py * width + px) * 4;
				if (data[i] !== v || data[i + 1] !== v || data[i + 2] !== v) {
					match = false;
					break;
				}
				visible++;
				if (v === 0) black = true;
				else white = true;
			}
			if (match && visible >= ARROW_MIN_VISIBLE && black && white)
				return [x, y];
		}
	}
	return null;
}

const MOTION_MS = Number(process.env.CLASSICY_MOTION_MS ?? 40);

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * QEMU's arguments. An i440FX PC (pinned to QEMU 8.0's, so a newer QEMU
 * draws the same machine) with a Pentium II, 128 MB (Windows 98's VCACHE
 * misbehaves past 512 MB), a Cirrus Logic GD5446 (Windows 98 SE's own
 * "Cirrus Logic 5446 PCI" driver: 640 x 480 at 256 colors and at true color
 * in its 4 MB; `-vga std` has no Windows 98 driver past 16-color VGA), a
 * PS/2 mouse (Windows 98 has no absolute pointer driver), no NIC, no sound,
 * the clock fixed and run on the VM's own time (`clock=vm`), so a snapshot
 * restores the time it was saved at.
 */
export const qemuArgs = ({ boot = "c", cdrom = true, floppyDir, loadvm }) => [
	"-n",
	"15",
	"qemu-system-i386",
	"-machine",
	"pc-i440fx-8.0,hpet=off",
	"-accel",
	"tcg",
	"-cpu",
	// No local APIC: Windows 98 never uses one, and with it the PIC's
	// timer interrupt was left masked at LINT0 after a reboot, freezing
	// the BIOS tick (the CD's boot menu countdown, IO.SYS at the logo).
	"pentium2,-apic",
	"-smp",
	"1",
	"-m",
	"128",
	"-vga",
	"cirrus",
	"-nic",
	"none",
	"-audiodev",
	"none,id=snd0",
	"-rtc",
	"base=1999-06-10T09:00:00,clock=vm",
	"-drive",
	`file=${DISK},format=qcow2,if=ide,index=0`,
	...(cdrom
		? [
				"-drive",
				`file=${ISO},format=raw,if=ide,index=2,media=cdrom,readonly=on`,
			]
		: []),
	// The batch folder as a read-only floppy: B: while the CD's El Torito
	// floppy is A:, so Setup reads B:\MSBATCH.INF.
	...(floppyDir
		? [
				"-drive",
				`file=fat:floppy:12:${floppyDir},if=floppy,index=0,readonly=on`,
			]
		: []),
	"-boot",
	boot,
	"-display",
	"none",
	"-monitor",
	"none",
	"-serial",
	"none",
	"-qmp",
	`unix:${QMP_SOCKET},server=on,wait=off`,
	...(loadvm ? ["-loadvm", loadvm] : []),
];

/** Long enough for QEMU's queued key events to reach the guest. */
const INPUT_DRAIN_MS = 1_500;

/** The most pixels a change may touch and still count as quiet: a blinking
 * caret, 2 x 16 at most in the fonts these scenes show. */
const CARET_PIXELS = 32;

/** The fewest pixels a scene's capture must differ by from the snapshot's
 * desktop and from each capture before it in the scene: more than a
 * pointer moved and a caret blinking, less than the smallest thing a scene
 * shows (the Start button's ToolTip, 1,812 pixels). */
const SHOT_CHANGE_PIXELS = 500;

/** How many pixels differ between two RGBA buffers of one size. */
function changedPixels(a, b) {
	let changed = 0;
	for (let i = 0; i < a.length; i += 4)
		if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])
			changed++;
	return changed;
}

/** How long QEMU has to greet a connection. */
const QMP_GREETING_MS = 10_000;

/** A QMP connection: `execute(command, args)` resolves with `return`. When
 * the socket fails or closes, the greeting and every command waiting or
 * sent after reject, so no caller waits for a QEMU that is gone. */
export class Qmp {
	/** Connects to `path`, retrying until `timeoutMs`; `gone` (QEMU's exit)
	 * ends the wait at once. */
	static async connect(
		path,
		timeoutMs = 30_000,
		gone = null,
		greetingMs = QMP_GREETING_MS,
	) {
		const until = Date.now() + timeoutMs;
		for (;;) {
			if (gone?.reason) throw gone.reason;
			let qmp = null;
			try {
				const socket = await new Promise((done, fail) => {
					const s = createConnection(path, () => {
						s.off("error", fail);
						done(s);
					});
					s.once("error", fail);
				});
				qmp = new Qmp(socket, greetingMs);
				await qmp.greeting;
				await qmp.execute("qmp_capabilities");
				return qmp;
			} catch (error) {
				qmp?.close();
				if (gone?.reason) throw gone.reason;
				if (Date.now() > until) throw error;
				await sleep(250);
			}
		}
	}

	constructor(socket, greetingMs = QMP_GREETING_MS) {
		this.socket = socket;
		this.pending = [];
		this.closed = null;
		let buffer = "";
		let greeted;
		let ungreeted;
		this.greeting = new Promise((done, fail) => {
			greeted = done;
			ungreeted = fail;
		});
		// A failure before the greeting rejects it; nobody may be waiting.
		this.greeting.catch(() => {});
		const timer = setTimeout(
			() => this.fail(new Error(`QMP: no greeting in ${greetingMs} ms`)),
			greetingMs,
		);
		this.greeting.then(
			() => clearTimeout(timer),
			() => clearTimeout(timer),
		);
		this.rejectGreeting = ungreeted;
		socket.setEncoding("utf8");
		socket.on("error", (error) => this.fail(error));
		socket.on("close", () => this.fail(new Error("QMP: the socket closed")));
		socket.on("data", (chunk) => {
			buffer += chunk;
			for (let at = buffer.indexOf("\n"); at >= 0; at = buffer.indexOf("\n")) {
				const line = buffer.slice(0, at).trim();
				buffer = buffer.slice(at + 1);
				if (!line) continue;
				let message;
				try {
					message = JSON.parse(line);
				} catch {
					this.fail(new Error(`QMP: not JSON: ${line.slice(0, 200)}`));
					return;
				}
				if (message.QMP) greeted();
				else if (message.event) continue;
				else {
					const waiting = this.pending.shift();
					if (!waiting) continue;
					if (message.error)
						waiting.fail(
							new Error(`QMP ${waiting.command}: ${message.error.desc}`),
						);
					else waiting.done(message.return);
				}
			}
		});
	}

	/** The connection is over: the greeting and every pending command
	 * reject with `error`, and so does every later command. */
	fail(error) {
		if (this.closed) return;
		this.closed = error;
		this.rejectGreeting(error);
		for (const waiting of this.pending.splice(0))
			waiting.fail(new Error(`QMP ${waiting.command}: ${error.message}`));
		this.socket.destroy();
	}

	execute(command, args) {
		return new Promise((done, fail) => {
			if (this.closed) {
				fail(new Error(`QMP ${command}: ${this.closed.message}`));
				return;
			}
			this.pending.push({ command, done, fail });
			this.socket.write(
				`${JSON.stringify(args ? { execute: command, arguments: args } : { execute: command })}\n`,
			);
		});
	}

	/** An HMP command (savevm, loadvm), through QMP. */
	human(commandLine) {
		return this.execute("human-monitor-command", {
			"command-line": commandLine,
		});
	}

	/** A snapshot command (`savevm`, `loadvm`): HMP reports a failure as
	 * text in a successful reply, and these print nothing when they
	 * succeed, so any text is the error. */
	async snapshot(commandLine) {
		const reply = String(await this.human(commandLine)).trim();
		if (reply) throw new Error(`${commandLine}: ${reply}`);
	}

	close() {
		this.fail(new Error("QMP: closed"));
	}
}

/** The QMP key names (`qcode`s) of the characters `type` sends. */
const SHIFTED = {
	"!": "1",
	"@": "2",
	"#": "3",
	$: "4",
	"%": "5",
	"^": "6",
	"&": "7",
	"*": "8",
	"(": "9",
	")": "0",
	_: "minus",
	"+": "equal",
	":": "semicolon",
	'"': "apostrophe",
	"<": "comma",
	">": "dot",
	"?": "slash",
	"|": "backslash",
	"{": "bracket_left",
	"}": "bracket_right",
	"~": "grave_accent",
};
const PLAIN = {
	" ": "spc",
	"-": "minus",
	"=": "equal",
	";": "semicolon",
	"'": "apostrophe",
	",": "comma",
	".": "dot",
	"/": "slash",
	"\\": "backslash",
	"[": "bracket_left",
	"]": "bracket_right",
	"`": "grave_accent",
	"\n": "ret",
};
export const qcodesFor = (char) => {
	if (/^[a-z0-9]$/.test(char)) return [char];
	if (/^[A-Z]$/.test(char)) return ["shift", char.toLowerCase()];
	if (Object.hasOwn(PLAIN, char)) return [PLAIN[char]];
	if (Object.hasOwn(SHIFTED, char)) return ["shift", SHIFTED[char]];
	throw new Error(`no key for ${JSON.stringify(char)}`);
};

/** A chord as `"ctrl-esc"`, `"meta_l-r"`, `"alt-f4"`: qcodes joined by `-`. */
const chord = (keys) =>
	keys.split("-").map((data) => ({ type: "qcode", data }));

/**
 * One running QEMU and the steps the recipes are written in:
 *
 * - ["move", x, y]: the pointer to x, y. Windows 98 has no absolute pointer,
 *   so the pointer is homed to 0, 0 once (a move far past the top left
 *   corner, which the screen's edge stops) and then moved by relative
 *   motion, closed-loop on the arrow found in the frame (`findArrow`);
 *   ["home"] forgets the pointer, so the next move homes it again (after
 *   a reboot, which puts it mid-screen).
 * - ["down"], ["up"], ["click", x, y], ["double", x, y], ["right", x, y]
 * - ["key", "ctrl-esc"]: one chord; ["type", "notepad\n"]: text.
 * - ["wait", ms]; ["settle", quietMs, maxMs]: until the frame has not changed
 *   for quietMs.
 * - ["check", x, y, "#RRGGBB"]: fails the scene unless that pixel is that
 *   color (a scene checks where it is before it shoots).
 * - ["shot", name]: the frame, saved as `<out>/<name>.png`.
 */
class Emulator {
	static async boot(options) {
		mkdirSync(CACHE, { recursive: true });
		rmSync(QMP_SOCKET, { force: true });
		const child = spawn("nice", qemuArgs(options), {
			stdio: ["ignore", "inherit", "inherit"],
		});
		// QEMU exiting (a bad argument, a disk another QEMU holds) ends the
		// wait for its socket, and fails any command after.
		const gone = { reason: null };
		const exited = new Promise((done) =>
			child.once("exit", (code, signal) => {
				gone.reason = new Error(`QEMU exited (${signal ?? `code ${code}`})`);
				done(code);
			}),
		);
		let qmp;
		try {
			qmp = await Qmp.connect(QMP_SOCKET, 30_000, gone);
		} catch (error) {
			if (child.exitCode === null) child.kill("SIGKILL");
			rmSync(QMP_SOCKET, { force: true });
			throw error;
		}
		console.log(`QMP socket ${QMP_SOCKET}`);
		return new Emulator(child, qmp, exited);
	}

	/** A QEMU already running on `socket` (a `serve` restarted without
	 * restarting the machine: the socket the first one printed). */
	static async attach(socket) {
		const qmp = await Qmp.connect(socket, 5_000);
		return new Emulator(null, qmp, new Promise(() => {}));
	}

	constructor(child, qmp, exited) {
		this.child = child;
		this.qmp = qmp;
		this.exited = exited;
		this.pointer = null;
		this.out = null;
		this.frames = 0;
		/** The frames since the last `loadvm` a capture must differ from
		 * (`shot`), or null outside a scene. */
		this.seen = null;
		this.queue = Promise.resolve();
	}

	/** Runs `job` after every job queued before it, so requests that
	 * change the machine never interleave. */
	exclusive(job) {
		const result = this.queue.then(job);
		this.queue = result.catch(() => {});
		return result;
	}

	async keys(keys) {
		await this.qmp.execute("send-key", { keys: chord(keys), "hold-time": 80 });
		await sleep(120);
	}

	async type(text) {
		for (const char of text) {
			await this.qmp.execute("send-key", {
				keys: qcodesFor(char).map((data) => ({ type: "qcode", data })),
				"hold-time": 60,
			});
			await sleep(90);
		}
	}

	async relative(dx, dy) {
		await this.qmp.execute("input-send-event", {
			events: [
				{ type: "rel", data: { axis: "x", value: dx } },
				{ type: "rel", data: { axis: "y", value: dy } },
			],
		});
		// Longer than the PS/2 mouse's report interval, so each report
		// carries one motion (QEMU sums the motions between reports).
		await sleep(MOTION_MS);
	}

	async move(x, y) {
		if (!this.pointer) {
			for (let i = 0; i < 20; i++) await this.relative(-100, -100);
			this.pointer = [0, 0];
		}
		for (let round = 0; round < 12; round++) {
			const seen = findArrow((await this.frame()).png);
			const [px, py] = seen ?? this.pointer;
			if (px === x && py === y) break;
			if (!seen && round > 0) break;
			let [cx, cy] = [px, py];
			while (cx !== x || cy !== y) {
				const dx = Math.max(-STEP, Math.min(STEP, x - cx));
				const dy = Math.max(-STEP, Math.min(STEP, y - cy));
				await this.relative(dx, dy);
				cx += dx;
				cy += dy;
			}
			await sleep(150);
		}
		this.pointer = [x, y];
	}

	async button(down, button = "left") {
		await this.qmp.execute("input-send-event", {
			events: [{ type: "btn", data: { down, button } }],
		});
		await sleep(60);
	}

	/** The current frame: QEMU's PNG and its decoding. Each call dumps to
	 * a file of its own and removes it once read. */
	async frame() {
		const path = join(CACHE, `frame-${process.pid}-${this.frames++}.png`);
		try {
			await this.qmp.execute("screendump", { filename: path, format: "png" });
			const bytes = readFileSync(path);
			return { bytes, png: PNG.sync.read(bytes) };
		} finally {
			rmSync(path, { force: true });
		}
	}

	async pixel(x, y) {
		const { png } = await this.frame();
		const at = (png.width * y + x) * 4;
		return `#${[0, 1, 2]
			.map((i) => png.data[at + i].toString(16).padStart(2, "0"))
			.join("")
			.toUpperCase()}`;
	}

	/** The text screen (80 x 25, from the VGA text buffer at 0xB8000) as
	 * one string, rows joined by newlines: the install's DOS prompts. */
	async screenText() {
		const dump = await this.qmp.human("xp /4000bx 0xb8000");
		const bytes = [...dump.matchAll(/0x([0-9a-f]{2})/g)].map((m) =>
			Number.parseInt(m[1], 16),
		);
		let text = "";
		for (let i = 0; i < bytes.length; i += 2) {
			text += String.fromCharCode(
				bytes[i] >= 32 && bytes[i] < 127 ? bytes[i] : 32,
			);
			if ((i / 2) % 80 === 79) text += "\n";
		}
		return text;
	}

	/** Waits until the text screen shows `wanted`. */
	async waitText(wanted, maxMs) {
		const until = Date.now() + maxMs;
		while (Date.now() < until) {
			if ((await this.screenText()).includes(wanted)) return;
			await sleep(1_000);
		}
		throw new Error(
			`no ${JSON.stringify(wanted)} on the screen in ${maxMs} ms`,
		);
	}

	async settle(quietMs, maxMs) {
		const until = Date.now() + maxMs;
		let last = (await this.frame()).png.data;
		let quietSince = Date.now();
		while (Date.now() < until) {
			await sleep(250);
			const next = (await this.frame()).png.data;
			// A text caret blinks for ever: a change of a few pixels is
			// not the screen still drawing.
			if (changedPixels(next, last) > CARET_PIXELS) quietSince = Date.now();
			else if (Date.now() - quietSince >= quietMs) return;
			last = next;
		}
		throw new Error(`the screen did not settle in ${maxMs} ms`);
	}

	/** Saves the frame as `<out>/<name>.png`. In a scene (after a
	 * `loadvm`) the frame must differ from the snapshot's desktop and from
	 * every capture before it in the scene by `SHOT_CHANGE_PIXELS`, so a
	 * keystroke or click the guest missed fails the scene instead of saving
	 * the screen before it under the wrong name; `{ unchanged: true }` is
	 * for a capture of the snapshot's desktop itself. */
	async shot(name, { unchanged = false } = {}) {
		const file = captureFileName(name);
		if (!this.out) throw new Error("no output folder");
		const { bytes, png } = await this.frame();
		if (png.width !== SCREEN.width || png.height !== SCREEN.height)
			throw new Error(
				`${name}: the frame is ${png.width} x ${png.height}, not ${SCREEN.width} x ${SCREEN.height}`,
			);
		if (this.seen && !unchanged) {
			for (const [label, data] of this.seen) {
				const changed = changedPixels(png.data, data);
				if (changed < SHOT_CHANGE_PIXELS)
					throw new Error(
						`${name}: only ${changed} pixels differ from ${label}; the scene did not get there`,
					);
			}
			this.seen.push([name, png.data]);
		}
		writeFileSync(join(this.out, file), bytes);
		console.log(`shot ${file}`);
	}

	async step(step) {
		const [kind, ...args] = step;
		switch (kind) {
			case "move":
				return this.move(args[0], args[1]);
			case "down":
				return this.button(true, args[0]);
			case "up":
				return this.button(false, args[0]);
			case "click":
				await this.move(args[0], args[1]);
				await this.button(true);
				return this.button(false);
			case "double":
				await this.move(args[0], args[1]);
				for (let i = 0; i < 2; i++) {
					await this.button(true);
					await this.button(false);
				}
				return;
			case "right":
				await this.move(args[0], args[1]);
				await this.button(true, "right");
				return this.button(false, "right");
			case "key":
				return this.keys(args[0]);
			case "type":
				return this.type(args[0]);
			case "productKey":
				// Typed from the cache's key file; never logged.
				return this.type(productKey().replaceAll("-", ""));
			case "wait":
				return sleep(args[0]);
			case "settle":
				return this.settle(args[0] ?? 1_500, args[1] ?? 60_000);
			case "check": {
				const [x, y, want] = args;
				const got = await this.pixel(x, y);
				if (got !== want.toUpperCase())
					throw new Error(`check ${x},${y}: ${got}, not ${want}`);
				return;
			}
			case "shot":
				return this.shot(args[0], args[1]);
			case "text":
				return this.waitText(args[0], args[1] ?? 120_000);
			case "loadvm":
				// QEMU paces `send-key`'s events on a virtual-clock timer, which
				// loadvm sets back: a key still queued then waits until the
				// clock passes its old deadline again, and every key after it
				// with it (a scene that ends on a key left the next scenes
				// deaf). So the queue drains first.
				await sleep(INPUT_DRAIN_MS);
				await this.qmp.snapshot(`loadvm ${args[0] ?? SNAPSHOT}`);
				this.pointer = null;
				this.seen = [["the snapshot", (await this.frame()).png.data]];
				return;
			case "savevm":
				return this.qmp.snapshot(`savevm ${args[0] ?? SNAPSHOT}`);
			case "home":
				// Forget where the pointer is: the next move homes it.
				this.pointer = null;
				return;
			case "hmp":
				// A monitor command (`boot_set c`, `info registers`), its
				// output logged.
				console.log(await this.qmp.human(args[0]));
				return;
			case "reset":
				await this.qmp.execute("system_reset");
				this.pointer = null;
				return;
			default:
				throw new Error(`unknown step ${JSON.stringify(step)}`);
		}
	}

	async play(steps) {
		for (const step of steps) await this.step(step);
	}

	async close() {
		try {
			await this.qmp.execute("quit");
		} catch {
			// QEMU may close the socket before it answers.
		}
		this.qmp.close();
		if (!this.child) return;
		await Promise.race([this.exited, sleep(10_000)]);
		if (this.child.exitCode === null) this.child.kill("SIGKILL");
		rmSync(QMP_SOCKET, { force: true });
	}
}

// Setup's answer file. Express setup, no Startup Disk, no network, no
// uninstall backup, the Typical components, the Eastern time zone left
// out so the clock shows the RTC's time (GMT), and the registry settings
// the captures need: pointer acceleration off (so a relative motion of n
// moves the pointer n pixels), the Welcome screen off.
export const msbatch = (productKey) => `[BatchSetup]
Version=3.0 (32-bit)

[Version]
Signature = "$CHICAGO$"
AdvancedINF=2.5

[Setup]
Express=1
InstallDir="C:\\WINDOWS"
InstallType=1
ProductKey="${productKey}"
EBD=0
ShowEula=0
ChangeDir=0
OptionalComponents=1
Network=0
System=0
CCP=0
CleanBoot=0
Display=0
DevicePath=0
NoDirWarn=1
TimeZone="GMT"
Uninstall=0
VRC=0
NoPrompt2Boot=1

[System]
Locale=L0409
SelectedKeyboard=KEYBOARD_00000409

[NameAndOrg]
Name="Classicy"
Org=""
Display=0

[Install]
AddReg=Classicy.Captures

[Classicy.Captures]
HKLM,"Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce","Welcome",,""
HKCU,"Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Tips","Show",1,00,00,00,00
`;

const productKey = () => {
	const fromEnv = process.env.CLASSICY_WIN98_PRODUCT_KEY;
	const file = join(CACHE, "product-key.txt");
	const key =
		fromEnv ?? (existsSync(file) ? readFileSync(file, "utf8").trim() : "");
	if (!/^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$/i.test(key))
		throw new Error(
			`no product key: set CLASSICY_WIN98_PRODUCT_KEY or write ${file} (XXXXX-XXXXX-XXXXX-XXXXX-XXXXX)`,
		);
	return key.toUpperCase();
};

function writeBatch() {
	mkdirSync(BATCH_DIR, { recursive: true });
	writeFileSync(join(BATCH_DIR, "MSBATCH.INF"), msbatch(productKey()), {
		mode: 0o600,
	});
	console.log(`wrote ${join(BATCH_DIR, "MSBATCH.INF")}`);
}

// The install, one QEMU boot per stage, each started from the CD's boot
// menu (choice 2, "Start computer with CD-ROM support", the CD at D:) but
// the last two. Waits are generous: TCG runs Setup at a few hundred MHz.
// The keystrokes are those of Windows 98 SE's FDISK, FORMAT and Setup.
//
// The disk the committed captures were taken from was installed in `serve`
// instead (`--boot d`): the CD's startup menu took its default, Setup from
// CD-ROM, whose OEM Setup partitioned (large disk support) and formatted
// the disk itself, and Setup was answered by hand (C:\WINDOWS, Typical,
// the most common components, computer name CLASSICY, United States, user
// name Classicy, the product key typed with `productKey`); MSBATCH.INF was
// not read. `prepare` below is what was then done to that desktop. Two
// fixes came of it: the CPU has no local APIC (`qemuArgs`), and the guest
// keeps Windows' default pointer settings (MouseSpeed 0 moves the pointer
// about half a pixel a count, with drift).
const CD_PROMPT = [
	["wait", 8_000],
	["key", "2"],
	["key", "ret"],
	["wait", 25_000],
	["settle", 3_000, 120_000],
];
export const INSTALL = {
	// One primary FAT32 partition over the whole disk, made active.
	fdisk: {
		boot: "d",
		steps: [
			...CD_PROMPT,
			["type", "fdisk\n"],
			["wait", 3_000],
			["key", "ret"], // large disk support: Y
			["wait", 2_000],
			["key", "ret"], // 1. Create DOS partition
			["wait", 1_000],
			["key", "ret"], // 1. Create Primary DOS Partition
			["wait", 8_000],
			["key", "ret"], // maximum size, active: Y
			["wait", 8_000],
			["key", "esc"],
			["wait", 1_000],
			["key", "esc"],
			["wait", 2_000],
		],
	},
	// FORMAT C: from the CD, then the MBR's boot code.
	format: {
		boot: "d",
		steps: [
			...CD_PROMPT,
			["type", "d:\\win98\\format c:\n"],
			["wait", 3_000],
			["type", "y\n"],
			["wait", 180_000],
			["settle", 5_000, 600_000],
			["key", "ret"], // no volume label
			["wait", 3_000],
			["type", "fdisk /mbr\n"],
			["wait", 3_000],
		],
	},
	// Setup from the CD with the answer file on B:. /IS skips ScanDisk, /IE
	// the Startup Disk, /NF the floppy check; /p i keeps ACPI off (QEMU's
	// tables are not on Windows 98 SE's list, and Setup's ACPI install
	// stops on some). Setup reboots itself from the hard disk; the stage
	// ends at the desktop.
	setup: {
		boot: "d",
		floppy: true,
		steps: [
			...CD_PROMPT,
			["type", "d:\\win98\\setup.exe /is /ie /nf /p i b:\\msbatch.inf\n"],
			["wait", 3_600_000],
		],
	},
	// The desktop as the captures want it, saved as the snapshot: True
	// Color at 640 x 480 (Display Properties' Settings tab crashes Rundll32
	// under this Cirrus driver, so the depth is set in the registry and
	// Windows restarted), Run's history empty (Explorer keeps it in memory
	// and writes it back, so it is deleted by a RunOnce entry at the next
	// start), the Welcome screen's "Show this screen" box cleared, Classic
	// style folders and My Computer's View > as Web Page off. Notepad 98
	// has no Ctrl+S or Ctrl+A: File > Save is Alt+F, S.
	prepare: {
		boot: "c",
		steps: [
			["wait", 120_000],
			["settle", 10_000, 600_000],
			...notepadFile(
				"c:\\prep.reg",
				'REGEDIT4\n\n[HKEY_LOCAL_MACHINE\\Config\\0001\\Display\\Settings]\n"BitsPerPixel"="24"\n"Resolution"="640,480"\n\n[HKEY_LOCAL_MACHINE\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce]\n"clr"="regedit /s c:\\\\clr.reg"\n\n',
			),
			...notepadFile(
				"c:\\clr.reg",
				"REGEDIT4\n\n[-HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RunMRU]\n\n",
			),
			...runCommand("regedit /s c:\\prep.reg"),
			["wait", 8_000],
			// Start > Shut Down > Restart.
			["key", "ctrl-esc"],
			["wait", 2_000],
			["key", "u"],
			["wait", 4_000],
			["key", "alt-r"],
			["wait", 1_000],
			["key", "ret"],
			["wait", 150_000],
			["settle", 10_000, 600_000],
			["home"],
			// Welcome to Windows 98: clear "Show this screen", then Close.
			["click", 98, 397],
			["wait", 1_500],
			["click", 511, 393],
			["wait", 3_000],
			// My Computer > View > Folder Options > Classic style > OK.
			["double", 37, 30],
			["wait", 8_000],
			["key", "alt-v"],
			["wait", 1_500],
			["key", "o"],
			["wait", 5_000],
			["click", 61, 328],
			["wait", 2_000],
			["click", 193, 444],
			["wait", 5_000],
			// View > as Web Page, still on in the open window.
			["key", "alt-v"],
			["wait", 1_500],
			["key", "w"],
			["wait", 4_000],
			["key", "alt-f4"],
			["wait", 3_000],
			["click", 400, 300],
			["wait", 1_500],
			["move", 630, 8],
			["savevm", SNAPSHOT],
		],
	},
};

/** Run's steps: Windows+R, the command, Enter. */
function runCommand(command) {
	return [
		["key", "meta_l-r"],
		["wait", 2_500],
		["type", command],
		// Run's AutoComplete may have appended a selected suffix: drop it.
		["key", "delete"],
		["key", "ret"],
	];
}

/** A new text file written in Notepad and saved (File > Save). */
function notepadFile(path, text) {
	return [
		...runCommand(`notepad ${path}`),
		["wait", 6_000],
		["key", "ret"], // "Do you want to create a new file?" Yes
		["wait", 4_000],
		["type", text],
		["wait", 10_000],
		["key", "alt-f"],
		["wait", 1_000],
		["key", "s"],
		["wait", 3_000],
		["key", "alt-f4"],
		["wait", 3_000],
	];
}

async function install(stage) {
	const recipe = INSTALL[stage];
	if (!recipe)
		throw new Error(
			`unknown stage ${stage} (${Object.keys(INSTALL).join(", ")})`,
		);
	if (stage === "fdisk" && !existsSync(DISK)) {
		mkdirSync(CACHE, { recursive: true });
		await new Promise((done, fail) =>
			spawn("qemu-img", ["create", "-f", "qcow2", DISK, "2G"], {
				stdio: "inherit",
			}).once("exit", (code) =>
				code === 0 ? done() : fail(new Error(`qemu-img: ${code}`)),
			),
		);
	}
	if (recipe.floppy) writeBatch();
	const emulator = await Emulator.boot({
		boot: recipe.boot,
		floppyDir: recipe.floppy ? BATCH_DIR : undefined,
	});
	emulator.out = CACHE;
	try {
		await emulator.play(recipe.steps);
		await emulator.shot(`install-${stage}-end`);
	} finally {
		await emulator.close();
	}
}

// The recipe. Every scene starts from the `desktop` snapshot (the run plays
// ["loadvm"] before it), so scenes are independent. Programs are opened
// from Run (Windows+R) and menus from the keyboard where Windows offers a
// way, so a scene depends on as few coordinates as it can; the coordinates
// left are worked out in `serve` and each scene checks a pixel before it
// shoots. PARK puts the pointer where no scene's shot looks: the desktop's
// top right corner, below no window and over no icon.
const PARK = ["move", 630, 8];
const run = (command) => [
	...runCommand(command),
	["wait", 6_000],
	["settle", 1_500, 60_000],
];
/** Scene name → steps. The EVIDENCE rows each one measures are listed in
 * the Job D report and, once captured, in the screenshots README. */
export const SCENES = {
	// Taskbar, Start button and flag, Quick Launch, status area and clock,
	// desktop icons and labels, the Background color.
	desktop: () => [
		PARK,
		["wait", 1_000],
		["shot", "desktop", { unchanged: true }],
	],
	// The Start menu: banner, first-level items, its frame.
	"start-menu": () => [
		PARK,
		["key", "ctrl-esc"],
		["wait", 1_500],
		["shot", "start-menu"],
		["key", "esc"],
	],
	// Notepad with enough text to scroll: caption, frame, caption buttons,
	// menu bar, scroll bars, Fixedsys, the window colors; then the same
	// window inactive under Run, and its save prompt (a message box).
	notepad: () => [
		...run("notepad"),
		// Text long enough for both scroll bars (Word Wrap off).
		["type", "Classicy reference capture. ".repeat(4)],
		["type", "\n".repeat(40)],
		// Back to the top, so the line shows and the thumbs sit at 0.
		["key", "ctrl-home"],
		PARK,
		["wait", 1_000],
		["shot", "notepad-active"],
		["key", "alt-e"],
		["wait", 1_000],
		["shot", "notepad-edit-menu"],
		// The first line selected (Select All would scroll to the end).
		["key", "esc"],
		["key", "esc"],
		["wait", 500],
		["key", "ctrl-home"],
		["key", "shift-end"],
		["wait", 1_000],
		["shot", "notepad-selection"],
		// Search > Find: a modeless dialog over the window, now inactive.
		["key", "alt-s"],
		["wait", 800],
		["key", "f"],
		["wait", 2_000],
		["shot", "notepad-inactive"],
		["key", "esc"],
		["wait", 1_500],
		["key", "alt-f4"],
		["wait", 2_000],
		["shot", "message-box-save"],
		["key", "esc"],
	],
	// Run: a shell dialog's width, its fixed frame, push buttons, the
	// default button's focus rectangle, a combo box field, dialog spacing.
	run: () => [
		PARK,
		["key", "meta_l-r"],
		["wait", 1_500],
		["shot", "dialog-run"],
		["key", "esc"],
	],
	// Shut Down: radio buttons, its width.
	shutdown: () => [
		PARK,
		["key", "ctrl-esc"],
		["wait", 1_200],
		["key", "u"],
		["wait", 2_000],
		["shot", "dialog-shut-down"],
		["key", "esc"],
	],
	// Log Off: its width and buttons.
	"log-off": () => [
		PARK,
		["key", "ctrl-esc"],
		["wait", 1_200],
		["key", "l"],
		["wait", 2_500],
		["shot", "dialog-log-off"],
		["key", "esc"],
	],
	// The Start button's ToolTip ("Click here to begin"): Info colors and
	// the one-ring frame.
	tooltip: () => [
		["move", 30, 466],
		["wait", 2_500],
		["shot", "tooltip-start"],
	],
	// Taskbar Properties: check boxes, the preview bitmaps, the "?" box.
	"taskbar-properties": () => [
		PARK,
		["key", "ctrl-esc"],
		["wait", 1_200],
		["key", "s"],
		["wait", 600],
		["key", "t"],
		["wait", 3_000],
		["shot", "dialog-taskbar-properties"],
		["key", "esc"],
	],
	// Windows Setup's component list: mixed check boxes.
	"windows-setup": () => [
		PARK,
		...run("control appwiz.cpl,,2"),
		["wait", 10_000],
		["settle", 2_000, 120_000],
		["shot", "dialog-windows-setup"],
	],
	// Display Properties' Background page: a list box's rows, the preview.
	"display-background": () => [
		PARK,
		...run("control desk.cpl"),
		["shot", "dialog-display-background"],
	],
	// My Computer, Classic style: Explorer's toolbar at rest (flat), its
	// status bar, large icons.
	"my-computer": () => [
		["double", 37, 30],
		["wait", 8_000],
		["settle", 1_500, 60_000],
		PARK,
		["wait", 1_000],
		["shot", "explorer-my-computer"],
	],
};
const SCENE_BY_NAME = new Map(Object.entries(SCENES));

/** Every scene in `wanted` (all when it is empty), each from the snapshot,
 * into `out`. */
async function runScenes(out, wanted) {
	mkdirSync(out, { recursive: true });
	const names = Object.keys(SCENES).filter(
		(name) => wanted.length === 0 || wanted.includes(name),
	);
	const unknown = wanted.filter((name) => !Object.hasOwn(SCENES, name));
	if (unknown.length > 0)
		throw new Error(
			`unknown scene ${unknown.join(", ")} (${Object.keys(SCENES).join(", ")})`,
		);
	const emulator = await Emulator.boot({ loadvm: SNAPSHOT });
	emulator.out = out;
	const failed = [];
	try {
		for (const name of names) {
			console.log(`scene ${name}`);
			try {
				await emulator.step(["loadvm"]);
				await emulator.play(SCENES[name]());
			} catch (error) {
				console.log(`failed: ${name}: ${error.message}`);
				failed.push(name);
				// QEMU is gone: every scene after would fail the same way.
				if (emulator.qmp.closed) {
					failed.push(...names.slice(names.indexOf(name) + 1));
					break;
				}
			}
		}
	} finally {
		await emulator.close();
	}
	if (failed.length > 0) {
		console.log(`capture again: --scenes ${failed.join(",")}`);
		process.exitCode = 1;
	}
}

async function serve(port, out, boot) {
	// `--boot d` (the CD, with the batch floppy) or `--boot c` (the disk, no
	// snapshot) serves an install stage; else the `desktop` snapshot.
	if (boot === "d") writeBatch();
	const emulator = process.env.CLASSICY_ATTACH
		? await Emulator.attach(process.env.CLASSICY_ATTACH)
		: await Emulator.boot(
				boot
					? {
							boot,
							floppyDir:
								boot === "d" && !process.env.CLASSICY_NO_FLOPPY
									? BATCH_DIR
									: undefined,
						}
					: { loadvm: SNAPSHOT },
			);
	emulator.out = out;
	mkdirSync(out, { recursive: true });
	const server = createServer(async (req, res) => {
		const refused = refusedCaptureRequest(req.headers);
		if (refused) {
			res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
			res.end(`${refused}\n`);
			return;
		}
		// Each request runs on the machine alone (`exclusive`), in the order
		// the requests came; a body is read before its request joins the
		// queue.
		try {
			if (req.method === "POST" && req.url === "/do") {
				let body = "";
				for await (const chunk of req) body += chunk;
				const steps = JSON.parse(body);
				await emulator.exclusive(() => emulator.play(steps));
				res.end("ok\n");
			} else if (req.url === "/text") {
				res.end(await emulator.exclusive(() => emulator.screenText()));
			} else if (req.url === "/frame") {
				const { bytes } = await emulator.exclusive(() => emulator.frame());
				res.writeHead(200, { "content-type": "image/png" });
				res.end(bytes);
			} else if (req.url?.startsWith("/scene/")) {
				const name = decodeURIComponent(req.url.slice("/scene/".length));
				// A Map, not SCENES[name]: the name comes from the request.
				const scene = SCENE_BY_NAME.get(name);
				if (typeof scene !== "function") {
					res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
					res.end(`no scene ${JSON.stringify(name)}\n`);
					return;
				}
				// A scene only lists its steps; list them here, where the
				// check above holds, and play them in turn.
				const steps = scene();
				await emulator.exclusive(async () => {
					await emulator.step(["loadvm"]);
					await emulator.play(steps);
				});
				res.end("ok\n");
			} else if (req.url === "/quit") {
				res.end("bye\n");
				server.close();
				await emulator.exclusive(() => emulator.close());
			} else {
				res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
				res.end("POST /do, GET /frame, GET /scene/<name>, GET /quit\n");
			}
		} catch (error) {
			// Plain text, never HTML: the message can hold anything.
			res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
			res.end(`${error instanceof Error ? error.message : String(error)}\n`);
		}
	});
	server.listen(port, "127.0.0.1", () =>
		console.log(`serving on 127.0.0.1:${port}`),
	);
}

const [command, ...args] = process.argv.slice(2);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const option = (name) => {
		const at = args.indexOf(name);
		return at >= 0 ? args[at + 1] : undefined;
	};
	const main = {
		batch: () => writeBatch(),
		install: () => install(args[0]),
		run: () =>
			runScenes(
				resolve(args[0] ?? "."),
				option("--scenes")?.split(",").filter(Boolean) ?? [],
			),
		serve: () =>
			serve(Number(args[0]), resolve(args[1] ?? "."), option("--boot")),
	}[command];
	if (!main) {
		console.log(
			"usage: capture-references.mjs batch | install <fdisk|format|setup|prepare> | run <out> [--scenes a,b] | serve <port> <out>",
		);
		process.exitCode = 2;
	} else {
		Promise.resolve()
			.then(main)
			.catch((error) => {
				console.error(error);
				process.exitCode = 1;
			});
	}
}
