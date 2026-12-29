// The package that the registration test imports beside the Reference scheme's:
// the same scheme with other icons, since it has no system icon of its own.
import { readFileSync } from "node:fs";
import { convertSource } from "../src/convert.ts";
import { readScheme } from "../src/read.ts";
import { REGISTRATION_ICONS, withIcons } from "../src/testing/sources.ts";
import { writePackage } from "../src/write.ts";

const [file, id, out] = process.argv.slice(2);
const source = await readScheme(new Uint8Array(readFileSync(file)));
const icons = withIcons(source, REGISTRATION_ICONS);
const { files } = await convertSource(icons, { id, name: "Test Icons" });
await writePackage(files, out, { force: false });
source.dispose();
