# Where these files come from

This is Scriptoscope's StuffIt decoder: a WebAssembly build of munbox, and the
JavaScript wrapper around it. It reads StuffIt, BinHex, MacBinary and Compact
Pro files. It is not on npm, so the converter carries a copy.

- Repository: <https://github.com/khawkins98/scriptoscope>
- Commit: `7154905b7d2f9f0f87ed58ccec81a371139d591e`
- Directory: `tools/sit-wasm` (package `stuffit-wasm` 0.1.0)

The files are unchanged, and `test/thirdParty.test.ts` checks each one's
SHA-256. Do not edit or format them.

| Here | In `tools/sit-wasm` |
|---|---|
| `index.mjs` | `index.mjs` |
| `index.d.ts` | `index.d.ts` |
| `index.d.mts` | `index.d.ts`, a second copy |
| `dist/munbox.mjs` | `dist/munbox.mjs` |
| `dist/munbox.wasm` | `dist/munbox.wasm` |
| `LICENSE` | `LICENSE` |
| `LICENSE.munbox` | `munbox/LICENSE` |

`index.d.mts` is there because TypeScript looks for the types of a relative
`.mjs` import in a `.d.mts` file.

Both parts are under the MIT license: `LICENSE` covers the wrapper and the
build, `LICENSE.munbox` the munbox code compiled into `dist/munbox.wasm`.
