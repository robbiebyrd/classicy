// The command from source: node scripts/convert.ts <file> [options]
import { main } from "../src/cli.ts";

process.exitCode = await main(process.argv.slice(2), {
	cwd: process.cwd(),
	stdout: (text) => process.stdout.write(text),
	stderr: (text) => process.stderr.write(text),
});
