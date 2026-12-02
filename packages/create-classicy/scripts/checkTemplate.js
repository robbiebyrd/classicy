// `pnpm --filter create-classicy check:template`: scaffolds each template
// with every Appearance Package into a scratch directory, installs it from the
// npm registry (the @classicy/* packages at this package's version, which must
// be published) and runs its build, `tsc -b && vite build`. It needs the
// network, so CI runs the unit tests instead; run it before a release that
// changes a template.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APPEARANCES, scaffold, TEMPLATES } from "../index.js";

const keep = process.argv.includes("--keep");
const scratch = mkdtempSync(join(tmpdir(), "create-classicy-check-"));
let failed = false;
for (const { name } of TEMPLATES) {
	const targetDir = join(scratch, name);
	scaffold({
		targetDir,
		packageName: `check-${name}`,
		template: name,
		appearances: APPEARANCES.map((a) => a.id),
	});
	for (const args of [
		["install", "--no-audit", "--no-fund"],
		["run", "build"],
	]) {
		console.log(`\n== ${name}: npm ${args.join(" ")}`);
		const result = spawnSync("npm", args, {
			cwd: targetDir,
			stdio: "inherit",
			shell: process.platform === "win32",
		});
		if (result.status !== 0) {
			console.error(`${name}: npm ${args.join(" ")} failed.`);
			failed = true;
			break;
		}
	}
}
if (keep) console.log(`\nKept ${scratch}`);
else rmSync(scratch, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
