// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ARROW, findArrow, Qmp } from "./capture-references.mjs";

// The reference capture tool (capture-references.mjs) drives Windows 98 SE in
// QEMU: its pointer is found in the frame (`findArrow`), and QEMU is reached
// over QMP, which must fail, never hang, when QEMU goes away.

const W = 64;
const H = 48;

/** A gray frame with the arrow's hot spot at `at` (clipped at the edges). */
function frame(at?: [number, number]) {
	const data = new Uint8Array(W * H * 4).fill(128);
	const paint = (x: number, y: number, v: number) => {
		if (x < 0 || y < 0 || x >= W || y >= H) return;
		data.set([v, v, v, 255], (y * W + x) * 4);
	};
	if (at)
		ARROW.forEach((row, dy) => {
			[...row].forEach((c, dx) => {
				if (c === "#") paint(at[0] + dx, at[1] + dy, 0);
				if (c === ".") paint(at[0] + dx, at[1] + dy, 255);
			});
		});
	return { width: W, height: H, data, paint };
}

describe("findArrow", () => {
	it("finds the whole arrow", () => {
		expect(findArrow(frame([20, 10]))).toEqual([20, 10]);
	});

	it("finds an arrow the right and bottom edges cut, while half of it shows", () => {
		expect(findArrow(frame([W - 6, 10]))).toEqual([W - 6, 10]);
		expect(findArrow(frame([20, H - 12]))).toEqual([20, H - 12]);
	});

	it("takes no black pixel at the edge for the arrow", () => {
		const f = frame();
		f.paint(W - 1, H - 1, 0);
		f.paint(W - 1, 20, 0);
		f.paint(30, H - 1, 0);
		expect(findArrow(f)).toBeNull();
	});

	it("takes no black line at the right edge for the arrow", () => {
		const f = frame();
		for (let y = 0; y < H; y++) f.paint(W - 1, y, 0);
		expect(findArrow(f)).toBeNull();
	});
});

describe("Qmp", () => {
	let dir: string;
	let server: Server | null = null;

	afterEach(async () => {
		await new Promise<void>((done) =>
			server ? server.close(() => done()) : done(),
		);
		server = null;
		if (dir) rmSync(dir, { recursive: true, force: true });
	});

	/** A fake QEMU on a unix socket, answering each command line with `answer`. */
	async function fakeQemu(
		answer: (command: Record<string, unknown>, socket: Socket) => void,
		{ greet = true } = {},
	) {
		dir = mkdtempSync(path.join(tmpdir(), "classicy-qmp-"));
		const socketPath = path.join(dir, "qmp.sock");
		server = createServer((socket) => {
			if (greet) socket.write(`${JSON.stringify({ QMP: {} })}\n`);
			let buffer = "";
			socket.on("data", (chunk) => {
				buffer += chunk;
				for (
					let at = buffer.indexOf("\n");
					at >= 0;
					at = buffer.indexOf("\n")
				) {
					const line = buffer.slice(0, at);
					buffer = buffer.slice(at + 1);
					answer(JSON.parse(line), socket);
				}
			});
		});
		await new Promise<void>((done) => server?.listen(socketPath, done));
		return socketPath;
	}

	const ok = (_: Record<string, unknown>, socket: Socket) =>
		socket.write(`${JSON.stringify({ return: {} })}\n`);

	it("rejects a pending command when QEMU closes the socket", async () => {
		const socketPath = await fakeQemu((command, socket) => {
			if (command.execute === "qmp_capabilities") ok(command, socket);
			else socket.destroy();
		});
		const qmp = await Qmp.connect(socketPath, 2_000);
		await expect(qmp.execute("screendump")).rejects.toThrow(/screendump/);
		await expect(qmp.execute("send-key")).rejects.toThrow(/closed/);
	});

	it("gives up on a QEMU that never greets", async () => {
		const socketPath = await fakeQemu(ok, { greet: false });
		await expect(Qmp.connect(socketPath, 0, null, 200)).rejects.toThrow(
			/no greeting in 200 ms/,
		);
	});

	it("fails a snapshot command whose HMP reply is an error", async () => {
		const socketPath = await fakeQemu((command, socket) => {
			const line = (command.arguments as Record<string, string> | undefined)?.[
				"command-line"
			];
			socket.write(
				`${JSON.stringify({ return: line === "loadvm nope" ? "Error: Snapshot 'nope' does not exist\r\n" : "" })}\n`,
			);
		});
		const qmp = await Qmp.connect(socketPath, 2_000);
		await expect(qmp.snapshot("loadvm nope")).rejects.toThrow(
			/loadvm nope: Error: Snapshot 'nope' does not exist/,
		);
		await expect(qmp.snapshot("loadvm desktop")).resolves.toBeUndefined();
		qmp.close();
	});
});
