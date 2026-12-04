// Test helper: the static runtime import graph of a source module, for tests
// that pin what a module may load. Type-only imports are skipped (the build
// erases them); `import()` calls count. `@classicy/classicy` is the core's
// barrel and `@classicy/appearance-platinum` Platinum's package entry, as the
// build and test configs alias them.
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");
const PLATINUM_SRC = path.join(ROOT, "packages/appearance/platinum/src");

const resolveSpecifier = (from: string, specifier: string): string => {
	const bare = specifier.split("?")[0];
	let base: string;
	if (bare === "@classicy/classicy") base = path.join(SRC, "index.ts");
	else if (bare === "@classicy/appearance-platinum")
		base = path.join(PLATINUM_SRC, "index.ts");
	else if (bare.startsWith("@/")) base = path.join(SRC, bare.slice(2));
	else if (bare.startsWith("@img/"))
		base = path.join(ROOT, "assets/img", bare.slice(5));
	else if (bare.startsWith(".")) base = path.resolve(path.dirname(from), bare);
	else return `package:${bare}`;
	for (const candidate of [
		base,
		`${base}.ts`,
		`${base}.tsx`,
		`${base}/index.ts`,
	]) {
		if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
	}
	throw new Error(`Cannot resolve ${specifier} from ${from}`);
};

const isTypeOnly = (node: ts.ImportDeclaration | ts.ExportDeclaration) => {
	if (ts.isExportDeclaration(node)) return node.isTypeOnly;
	const clause = node.importClause;
	if (!clause) return false;
	if (clause.isTypeOnly) return true;
	const bindings = clause.namedBindings;
	return (
		!clause.name &&
		bindings !== undefined &&
		ts.isNamedImports(bindings) &&
		bindings.elements.length > 0 &&
		bindings.elements.every((element) => element.isTypeOnly)
	);
};

/** The specifiers `text` loads at runtime, read from its whole syntax tree:
 * static imports/re-exports and `import()`. */
const parsedSpecifiers = (file: string, text: string): string[] => {
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const specifiers: string[] = [];
	const visit = (node: ts.Node) => {
		if (
			(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
			node.moduleSpecifier &&
			ts.isStringLiteral(node.moduleSpecifier)
		) {
			if (!isTypeOnly(node)) specifiers.push(node.moduleSpecifier.text);
		} else if (
			ts.isCallExpression(node) &&
			node.expression.kind === ts.SyntaxKind.ImportKeyword &&
			node.arguments[0] &&
			ts.isStringLiteral(node.arguments[0])
		) {
			specifiers.push(node.arguments[0].text);
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return specifiers;
};

const isIdentifierChar = (char: string | undefined) =>
	char !== undefined && /[\w$]/.test(char);

/** Where the nearest `import` or `export` keyword before `pos` starts. */
const keywordBefore = (text: string, pos: number): number => {
	let at = pos;
	while (at > 0) {
		const start = Math.max(
			text.lastIndexOf("import", at - 1),
			text.lastIndexOf("export", at - 1),
		);
		if (start < 0) return -1;
		if (
			!isIdentifierChar(text[start - 1]) &&
			!isIdentifierChar(text[start + 6])
		)
			return start;
		at = start;
	}
	return -1;
};

/**
 * The specifiers `text` loads at runtime, the fast way (final review 11): the
 * scanner's list of what it imports (`ts.preProcessFile`, no syntax tree),
 * each checked by parsing only its own statement, from its keyword to its
 * specifier. A statement is taken only when its keyword starts a line (as
 * the formatter leaves every top-level one), it is not an `import(`, and, in
 * a `.tsx` file (`jsx`), it comes before the file's first `<`. Those rules
 * leave out what the scanner lists but a slice cannot tell from a real
 * declaration: an `import()` call and a type-position `typeof import("x")`
 * read alike from the keyword on; an `import "x"` inside a regex literal
 * never starts its line; and one in JSX text (the stop screen shows
 * Platinum's import line), which may start a line, comes after a `<`. (The
 * scanner itself skips strings, comments and templates.) `undefined` for
 * any such statement, or one that does not read back as an import or
 * re-export of that specifier: the caller then parses the whole file, where
 * only real declarations and `import()` calls count.
 */
const scannedSpecifiers = (
	text: string,
	jsx: boolean,
): string[] | undefined => {
	// JSX text can only follow a `<`; a `.ts` file has none.
	const firstAngle = jsx ? text.indexOf("<") : -1;
	const specifiers: string[] = [];
	for (const { fileName, pos } of ts.preProcessFile(text, true, true)
		.importedFiles) {
		// `pos` is the specifier's opening quote.
		const quote = text[pos];
		if (quote !== '"' && quote !== "'") return undefined;
		const close = text.indexOf(quote, pos + 1);
		const start = keywordBefore(text, pos);
		if (start < 0 || close < 0) return undefined;
		if (start > 0 && text[start - 1] !== "\n") return undefined;
		if (firstAngle >= 0 && start > firstAngle) return undefined;
		if (/^import\s*\($/.test(text.slice(start, pos).trimEnd()))
			return undefined;
		const statement = ts.createSourceFile(
			"statement.ts",
			`${text.slice(start, close + 1)};`,
			ts.ScriptTarget.Latest,
			false,
		).statements;
		if (statement.length < 1) return undefined;
		const node = statement[0];
		if (
			(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
			node.moduleSpecifier &&
			ts.isStringLiteral(node.moduleSpecifier) &&
			node.moduleSpecifier.text === fileName
		) {
			if (!isTypeOnly(node)) specifiers.push(fileName);
		} else return undefined;
	}
	return specifiers;
};

/** Each file's runtime specifiers, read once per test file's worker: the
 * walks of the barrel's graph share them (final review 11). */
const specifiersByFile = new Map<string, string[]>();

/** The specifiers a module loads at runtime: static imports/re-exports and
 * `import()`, type-only imports left out. */
const runtimeSpecifiers = (file: string): string[] => {
	const cached = specifiersByFile.get(file);
	if (cached) return cached;
	const text = readFileSync(file, "utf8");
	const specifiers =
		scannedSpecifiers(text, file.endsWith(".tsx")) ??
		parsedSpecifiers(file, text);
	specifiersByFile.set(file, specifiers);
	return specifiers;
};

/** Each entry's graph, walked once per test file's worker. */
const graphByEntry = new Map<string, string[]>();

/** Every module `entry` loads at runtime, as repo-relative paths or `package:<name>`. */
export const runtimeImportGraph = (entry: string): string[] => {
	const cached = graphByEntry.get(entry);
	if (cached) return [...cached];
	const seen = new Set<string>();
	const walk = (file: string) => {
		if (seen.has(file)) return;
		seen.add(file);
		if (file.startsWith("package:") || !/\.tsx?$/.test(file)) return;
		for (const specifier of runtimeSpecifiers(file)) {
			walk(resolveSpecifier(file, specifier));
		}
	};
	walk(path.join(ROOT, entry));
	const graph = [...seen].map((file) =>
		file.startsWith("package:") ? file : path.relative(ROOT, file),
	);
	graphByEntry.set(entry, graph);
	return [...graph];
};
