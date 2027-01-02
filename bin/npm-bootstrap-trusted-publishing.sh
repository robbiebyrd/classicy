#!/bin/bash
# Create new packages on npm so that push.yml can publish them over OIDC.
#
# usage: bin/npm-bootstrap-trusted-publishing.sh [--publish] [PACKAGE_JSON...]
#
# npm trusted publishing is configured per package, and only for a package
# that already exists on the registry (`npm help trust`, "Package must
# exist"). A package push.yml has never published therefore needs one publish
# by hand first (story 0156-tx7). For each package.json given (default: the
# core's, the three Appearance Packages', create-classicy's and the
# Kaleidoscope converter's) this:
#   1. publishes a placeholder, <name>@0.0.0, under the `bootstrap` dist-tag,
#      unless the name is on npm already;
#   2. deprecates <name>@0.0.0, naming the first real release, so nobody
#      installs it by mistake, unless it is deprecated already;
#   3. adds the trusted publisher push.yml publishes through: GitHub Actions,
#      repository robbiebyrd/classicy, workflow push.yml, no environment,
#      `npm publish` allowed, unless the package has it already. The registry
#      takes one configuration per package, so a different one stops the run;
#      it is never revoked or replaced. When reading the list needs a one-time
#      password (npm asks for one only with its output on the terminal), the
#      script adds push.yml's without reading, which the registry refuses if
#      the package has a configuration already.
# Each step checks the registry first, so a run that stopped partway (a
# mistyped one-time password, a dropped connection) is safe to re-run.
# Without --publish it is a dry run: nothing on the registry changes, and npm
# prints what each step would do.
#
# Run it logged in (`npm login`) as an owner of the npm organization, with
# two-factor authentication on, and npm 11.15.0 or later (`npm trust`). npm
# asks for a one-time password at each step. A new trusted publisher expires
# unless a publish uses it within 2 days, so run it with --publish no more than
# a day before the release that publishes these packages.
#
# The `bootstrap` tag keeps the placeholder off `latest` as far as the CLI
# can: npm sends only the tag it is given. npm's docs do not say whether the
# registry also points `latest` at a brand-new package's first version, so
# check with `npm dist-tag ls <name>` a few minutes later. A `latest` that is
# set cannot be removed, but the first release (push.yml publishes with
# `--tag latest`) takes it either way; until then the deprecation is the guard.
#
# Exit status: 0 done (or would be done), 1 usage or npm error.

set -euo pipefail

REPOSITORY="robbiebyrd/classicy"
WORKFLOW="push.yml"
PLACEHOLDER_VERSION="0.0.0"
PLACEHOLDER_TAG="bootstrap"
# How long to wait for a just-published placeholder to be listed (tests shorten it).
PUBLISH_WAIT_SECONDS="${CLASSICY_BOOTSTRAP_WAIT_SECONDS:-600}"
PUBLISH_POLL_SECONDS="${CLASSICY_BOOTSTRAP_POLL_SECONDS:-15}"
if ! [[ "$PUBLISH_WAIT_SECONDS" =~ ^[0-9]+$ && "$PUBLISH_POLL_SECONDS" =~ ^[1-9][0-9]*$ ]]; then
	echo "CLASSICY_BOOTSTRAP_WAIT_SECONDS must be a whole number and CLASSICY_BOOTSTRAP_POLL_SECONDS a positive one." >&2
	exit 1
fi
# The release the placeholder makes way for, named in its deprecation. It is
# per package: the core and Platinum first shipped in 3.0.0, System 7 in 3.5.0,
# Windows 98 in 3.8.0, create-classicy in 3.9.0, the Kaleidoscope converter
# in 4.8.0.
first_release_for() {
	case "$1" in
	@classicy/appearance-system7) echo "3.5.0" ;;
	@classicy/appearance-windows98) echo "3.8.0" ;;
	create-classicy) echo "3.9.0" ;;
	@classicy/kaleidoscope-converter) echo "4.8.0" ;;
	*) echo "3.0.0" ;;
	esac
}

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUBLISH=0
MANIFESTS=()
for arg in "$@"; do
	case "$arg" in
	--publish) PUBLISH=1 ;;
	-h | --help)
		sed -n '2,/^$/{s/^# \{0,1\}//;p;}' "$0"
		exit 0
		;;
	-*)
		echo "unknown option: $arg (see --help)" >&2
		exit 1
		;;
	*) MANIFESTS+=("$arg") ;;
	esac
done
if [ "${#MANIFESTS[@]}" -eq 0 ]; then
	MANIFESTS=("$ROOT/package.json" "$ROOT/packages/appearance/platinum/package.json" "$ROOT/packages/appearance/system7/package.json" "$ROOT/packages/appearance/windows98/package.json" "$ROOT/packages/create-classicy/package.json" "$ROOT/packages/kaleidoscope-converter/package.json")
fi

NPM_VERSION="$(npm --version)"
if ! node -e '
	const [major, minor] = process.argv[1].split(".").map(Number);
	process.exit(major > 11 || (major === 11 && minor >= 15) ? 0 : 1);
' "$NPM_VERSION"; then
	echo "npm $NPM_VERSION has no \`npm trust\`; it needs npm 11.15.0 or later (npm install -g npm@^11.15.0)." >&2
	exit 1
fi

# Plain words, not arrays: macOS's /bin/bash 3.2 fails on an empty array
# under `set -u`.
if [ "$PUBLISH" = 1 ]; then
	DRY_RUN=""
	CONFIRM="--yes"
else
	DRY_RUN="--dry-run"
	CONFIRM=""
	echo "Dry run: nothing on the registry changes. Pass --publish to do it."
fi

# Reads `npm trust list <name> --json` (one JSON object per configuration,
# printed one after another; nothing when there are none) from stdin and
# prints "none", "match", or "other <description>" for the first
# configuration that is not push.yml's.
classify_trust() {
	node -e '
		const [repository, file] = process.argv.slice(1);
		const text = require("fs").readFileSync(0, "utf8");
		const entries = [];
		let depth = 0, start = -1, inString = false, escaped = false;
		for (let i = 0; i < text.length; i++) {
			const c = text[i];
			if (inString) {
				if (escaped) escaped = false;
				else if (c === "\\") escaped = true;
				else if (c === "\"") inString = false;
			} else if (c === "\"") inString = true;
			else if (c === "{") { if (depth++ === 0) start = i; }
			else if (c === "}" && --depth === 0) entries.push(JSON.parse(text.slice(start, i + 1)));
		}
		const ours = (e) =>
			e.type === "github" && e.repository === repository && e.file === file &&
			!e.environment && (e.permissions ?? []).includes("createPackage");
		if (entries.length === 0) console.log("none");
		else if (entries.some(ours)) console.log("match");
		else {
			const e = entries[0];
			const env = e.environment ? `, environment ${e.environment}` : "";
			console.log(`other ${e.type ?? "?"} ${e.repository ?? "?"} ${e.file ?? "?"}${env}, permissions: ${(e.permissions ?? []).join(", ") || "none"}`);
		}
	' "$REPOSITORY" "$WORKFLOW"
}

DEPRECATION_FOR() { echo "Placeholder with no code; install $1@$(first_release_for "$1") or later."; }

# Each manifest's package name, NAMES[i] for MANIFESTS[i], read by one node
# for them all: each node start costs about 70 ms.
NAMES_TEXT="$(node -e '
	const fs = require("fs");
	for (const file of process.argv.slice(1)) {
		const name = JSON.parse(fs.readFileSync(file, "utf8")).name;
		if (typeof name !== "string" || name === "" || /\s/.test(name)) {
			console.error(`${file} names no package.`);
			process.exit(1);
		}
		console.log(name);
	}
' "${MANIFESTS[@]}")"
NAMES=()
while IFS= read -r NAME; do NAMES+=("$NAME"); done <<<"$NAMES_TEXT"

# The distinct first releases of the packages given, oldest first, for the
# closing notes ("3.0.0", "3.0.0 and 3.5.0" or "3.0.0, 3.5.0 and 3.8.0").
RELEASES=""
for NAME in "${NAMES[@]}"; do
	RELEASES="$RELEASES$(first_release_for "$NAME")"$'\n'
done
RELEASES="$(sort -uV <<<"$RELEASES" | sed '/^$/d' | paste -sd, - | sed 's/,/, /g; s/\(.*\), /\1 and /')"
case "$RELEASES" in
*" and "*) RELEASE_PHRASE="the $RELEASES releases" ;;
*) RELEASE_PHRASE="the $RELEASES release" ;;
esac

# npm's error output for the deprecation lookup (a small file left in $TMPDIR).
VIEW_ERR="$(mktemp "${TMPDIR:-/tmp}/classicy-bootstrap-view.XXXXXX")"

# Each step checks what is already on the registry, so a run that stopped
# partway (a mistyped one-time password, a dropped connection) can be re-run.
for INDEX in "${!MANIFESTS[@]}"; do
	MANIFEST="${MANIFESTS[$INDEX]}"
	NAME="${NAMES[$INDEX]}"
	DEPRECATION="$(DEPRECATION_FOR "$NAME")"
	echo
	echo "== $NAME"

	# 1. The placeholder.
	if VIEW="$(npm view "$NAME" name 2>&1)"; then
		EXISTED=1
		echo "$NAME is already on npm; no placeholder needed."
	elif grep -q "E404" <<<"$VIEW"; then
		EXISTED=0
		PLACEHOLDER="$(mktemp -d "${TMPDIR:-/tmp}/classicy-placeholder.XXXXXX")"
		node -e '
			const fs = require("fs");
			const [manifest, dir, version] = process.argv.slice(1);
			const m = JSON.parse(fs.readFileSync(manifest, "utf8"));
			const placeholder = {
				name: m.name,
				version,
				description: `Placeholder that let ${m.name} take a trusted publisher. Install a later version.`,
				repository: m.repository,
				license: m.license,
			};
			fs.writeFileSync(`${dir}/package.json`, `${JSON.stringify(placeholder, null, 2)}\n`);
			fs.writeFileSync(
				`${dir}/README.md`,
				`# ${m.name} ${version}\n\nA placeholder, published once so that the package could be given a trusted publisher. It contains no code. Install a later version.\n`,
			);
		' "$MANIFEST" "$PLACEHOLDER" "$PLACEHOLDER_VERSION"
		# shellcheck disable=SC2086 # DRY_RUN is one word or none
		(cd "$PLACEHOLDER" && npm publish --access public --tag "$PLACEHOLDER_TAG" $DRY_RUN)
	else
		echo "$VIEW" >&2
		echo "Could not tell whether $NAME is on npm; nothing was published." >&2
		exit 1
	fi

	# 2. Its deprecation, whoever published it. Just published, the version may
	# not be listed yet, so it is deprecated without asking.
	if [ "$EXISTED" = 0 ]; then
		NEEDS_DEPRECATION=1
	elif DEPRECATED="$(npm view "$NAME@$PLACEHOLDER_VERSION" deprecated 2>"$VIEW_ERR")"; then
		if [ -z "$DEPRECATED" ]; then
			NEEDS_DEPRECATION=1
		else
			NEEDS_DEPRECATION=0
			echo "$NAME@$PLACEHOLDER_VERSION is already deprecated: $DEPRECATED"
		fi
	elif grep -q "E404" "$VIEW_ERR"; then
		NEEDS_DEPRECATION=0
		echo "$NAME has no $PLACEHOLDER_VERSION; nothing to deprecate."
	else
		cat "$VIEW_ERR" >&2
		echo "Could not tell whether $NAME@$PLACEHOLDER_VERSION is deprecated." >&2
		exit 1
	fi
	if [ "$NEEDS_DEPRECATION" = 1 ]; then
		if [ "$PUBLISH" = 1 ]; then
			# A package published moments ago is not served yet ("may take a few
			# minutes to become available"), and `npm deprecate` on it fails with
			# E404, so wait until the registry lists the version.
			if [ "$EXISTED" = 0 ]; then
				waited=0
				until npm view "$NAME@$PLACEHOLDER_VERSION" version >/dev/null 2>&1; do
					if [ "$waited" -ge "$PUBLISH_WAIT_SECONDS" ]; then
						echo "$NAME@$PLACEHOLDER_VERSION is published but not listed after ${PUBLISH_WAIT_SECONDS}s; re-run this script once \`npm view $NAME version\` shows it." >&2
						exit 1
					fi
					[ "$waited" = 0 ] && echo "Waiting for the registry to list $NAME@$PLACEHOLDER_VERSION before deprecating it..."
					sleep "$PUBLISH_POLL_SECONDS"
					waited=$((waited + PUBLISH_POLL_SECONDS))
				done
			fi
			npm deprecate "$NAME@$PLACEHOLDER_VERSION" "$DEPRECATION"
		else
			echo "Would run: npm deprecate $NAME@$PLACEHOLDER_VERSION \"$DEPRECATION\""
		fi
	fi

	# 3. Its trusted publisher. The registry takes one configuration per
	# package (`npm help trust`), so an existing one is never replaced: push.yml's
	# is left alone, and any other stops the run for the owner to look at.
	TRUST="none"
	if [ "$EXISTED" = 1 ]; then
		if LIST="$(npm trust list "$NAME" --json 2>"$VIEW_ERR")"; then
			TRUST="$(classify_trust <<<"$LIST")"
		elif grep -q "EOTP" "$VIEW_ERR"; then
			# Reading the list takes a one-time password, and npm asks for one
			# only when its output goes to the terminal, never while this script
			# reads it. Adding cannot replace a configuration (the registry
			# refuses a second one), so add push.yml's, where npm can ask.
			TRUST="unread"
			echo "npm needs a one-time password to read $NAME's trusted publishers, and cannot ask for one here; adding push.yml's (the registry refuses it if $NAME has one already)."
		elif [ "$PUBLISH" = 1 ]; then
			cat "$VIEW_ERR" >&2
			echo "Could not list $NAME's trusted publishers (are you logged in?); nothing was changed." >&2
			exit 1
		else
			cat "$VIEW_ERR" >&2
			echo "Could not list $NAME's trusted publishers (are you logged in?); the dry run goes on."
		fi
	fi
	case "$TRUST" in
	match)
		echo "$NAME is already trusted: GitHub Actions, $REPOSITORY, $WORKFLOW, npm publish allowed."
		;;
	none)
		# shellcheck disable=SC2086 # DRY_RUN and CONFIRM are one word or none
		npm trust github "$NAME" --repo "$REPOSITORY" --file "$WORKFLOW" --allow-publish $DRY_RUN $CONFIRM
		;;
	unread)
		# shellcheck disable=SC2086 # DRY_RUN and CONFIRM are one word or none
		if ! npm trust github "$NAME" --repo "$REPOSITORY" --file "$WORKFLOW" --allow-publish $DRY_RUN $CONFIRM; then
			echo "npm did not add $NAME's trusted publisher. If it has one already, this lists it (npm asks for a one-time password):" >&2
			npm trust list "$NAME" >&2 || true
			echo "Nothing was replaced. If the list shows GitHub Actions, $REPOSITORY, $WORKFLOW, no environment, npm publish allowed, $NAME is done: re-run with the remaining package.json files only. Otherwise edit it on npmjs.com (package Settings, Trusted Publisher) and re-run." >&2
			exit 1
		fi
		;;
	*)
		echo "$NAME already has a different trusted publisher (${TRUST#other }), and the registry takes one per package." >&2
		echo "Nothing was changed. Edit or remove it on npmjs.com (package Settings, Trusted Publisher) so it is GitHub Actions, $REPOSITORY, $WORKFLOW, no environment, npm publish allowed; then re-run." >&2
		exit 1
		;;
	esac
done

echo
echo "Placeholders go out under the \`$PLACEHOLDER_TAG\` dist-tag. If the registry also"
echo "points \`latest\` at a new package's first version (npm's docs do not say), then"
echo "\`latest\` reads $PLACEHOLDER_VERSION until $RELEASE_PHRASE. A \`latest\` tag"
echo "cannot be removed once set, so leave it: a package's first release takes \`latest\`"
echo "either way, and until then the deprecation is the guard (installs warn, naming"
echo "$RELEASES). Otherwise \`latest\` stays unset until then."
echo "A few minutes after --publish, check each package with \`npm dist-tag ls <name>\`:"
for NAME in "${NAMES[@]}"; do
	echo "  npm dist-tag ls $NAME"
done
echo "If the script stopped partway, re-running it is safe: it skips what is done."
echo
if [ "$PUBLISH" = 1 ]; then
	echo "Done. These trusted publishers expire unless a publish uses them within 2 days:"
	echo "release (merge the pull request that publishes these packages) before then."
else
	echo "Dry run complete. A trusted publisher added with --publish expires unless a"
	echo "publish uses it within 2 days."
fi
