# create-classicy

Create a new [Classicy](https://github.com/robbiebyrd/classicy) application:
a React and Vite app that draws a classic desktop (Mac OS 8's Platinum,
System 7 or Windows 98), with a starter app to build on.

One command makes the project:

```sh
npm create classicy@latest my-app
```

Then install its dependencies and start it:

```sh
cd my-app
npm install
npm run dev
```

Open the address Vite prints (http://localhost:5173 by default). The desktop
starts up with your app's icon on it; double-click **Hello** to open it.

It needs Node.js `^20.19.0 || >=22.12.0` (the versions the template's Vite
supports).

## Running it

Every package manager's `create` command runs it, and so does `npx`:

```sh
npm create classicy@latest my-app
pnpm create classicy my-app
yarn create classicy my-app
bun create classicy my-app
npx create-classicy@latest my-app
```

**With npm, put options after `--`**, or npm takes them as its own:

```sh
npm create classicy@latest my-app -- --appearance windows98 --yes
```

pnpm, yarn, bun and npx pass them on as they are:

```sh
pnpm create classicy my-app --appearance windows98 --yes
```

The "Next" steps it prints use the package manager that ran it
(`pnpm install` and `pnpm dev` under pnpm, and so on).

## Usage

The command takes one optional directory and a few options. All of them are
optional: what you leave out is asked for, or takes its default. Each is
described under its own heading below.

```text
create-classicy [directory] [options]

  -t, --template <name>      react-ts (Vite + React + TypeScript), the default
  -a, --appearance <ids>     Appearance Packages, comma separated, the first the
                             default look: platinum, system7, windows98, or all
                             (default: platinum)
      --overwrite            Empty a directory that is not empty first
  -y, --yes                  Ask nothing; take the defaults for what is not given
  -h, --help                 Show this help
  -v, --version              Show the version
```

### `directory`

Where to create the app, relative to the current directory. It is created
if it does not exist, and `.` creates the app in the current directory.
Default: `classicy-app` (asked for when not given and the terminal is
interactive).

The app's npm package name is the directory's name, made valid when it is
not: `My App` becomes `my-app` (lower case, spaces and other characters
turned to `-`). The directory keeps the name you gave.

The directory must be empty, or hold nothing but a `.git` folder, so you can
scaffold into a repository you just created. For one that is not empty, see
`--overwrite`.

### `-a, --appearance <ids>`

Which Appearance Packages to install. An Appearance Package is a look
Classicy draws. An app needs at least one, and it can install several and
let the person at the desktop switch between them. There are three:

| Id | Package | Look |
|---|---|---|
| `platinum` | `@classicy/appearance-platinum` | Mac OS 8 |
| `system7` | `@classicy/appearance-system7` | System 7.5, in color and black and white |
| `windows98` | `@classicy/appearance-windows98` | Windows 95 and 98, with the taskbar and Start menu |

Give one or more ids, comma separated (`windows98,platinum`), or `all`
(`platinum,system7,windows98`, written in lower case). Ids are not case
sensitive (`Windows98` is `windows98`), and a repeat is dropped. Default:
`platinum`.

**The first id is the look a first visit starts in.** A first visit is one
whose browser has no saved desktop for the app's address (below). Every
package installed is offered in the app's Appearance control panel, so a
user can switch.

For each package chosen, it:

- adds it to `package.json`'s dependencies,
- imports it in `src/main.tsx` (`import "@classicy/appearance-<id>";`), in the
  order given,
- adds it to `optimizeDeps.exclude` in `vite.config.ts`, which Vite's dev
  server needs to load its fonts, art and sounds.

When the first id is not `platinum`, it also seeds `<Classicy>` with that
package, since Platinum otherwise wins whenever it is installed:

```tsx
<Classicy
	defaultState={{
		System: { Manager: { Appearance: { packageId: "windows98" } } },
	}}
>
```

The seed applies only while the browser has no saved desktop for the page's
address. That has three consequences:

- **A saved desktop wins over the seed**, the look a user picked included.
  Classicy saves the desktop in `localStorage` (`classicyDesktopState`)
  half a second after each change, and at once when the page is reloaded,
  closed or hidden.
- **Apps served from the same address share that saved desktop.** Every
  Vite app on `http://localhost:5173` does, so a new app can open in a look
  another app left there.
- **To start fresh, clear it.** Special ▸ Reset PRAM… (Start ▸ Reset PRAM…
  under Windows 98) clears it, or clear the site's data in the browser.

### `-t, --template <name>`

The template to copy. One is offered: `react-ts`, a Vite + React + TypeScript
app (the default).

### `--overwrite`

Empty the directory first when it is not empty: everything in it is deleted
except a `.git` folder. Use it to start over in a directory you have
already scaffolded into.

Without it, an interactive run asks
`<directory> is not empty. Remove its files and continue? (y/N)` (anything
but `y` or `yes` cancels), and a run that does not ask stops with an error.

It refuses a symbolic link to a directory that is not empty; give the
directory itself.

### `-y, --yes`

Ask nothing, and take the default for whatever is not given. Use it in
scripts. With it:

- a missing directory is `classicy-app`;
- missing appearances are `platinum`;
- a directory that is not empty stops the run unless `--overwrite` is given.

### `-h, --help` and `-v, --version`

Print the usage, or the version (the version of every `@classicy/*` package
it installs).

## Questions it asks

In a terminal, without `--yes`, it asks for what the command line did not
give:

```text
Project name: (classicy-app) my-app
Appearance Packages (the first chosen is the default look):
  1. platinum: Platinum (Mac OS 8)
  2. system7: System 7 (System 7.5, color and black and white)
  3. windows98: Windows 98 (Windows 95 and 98, with the taskbar)
Choose by number or id, comma separated, or all: (1) 3,1
```

Press Enter for the default in parentheses. Answers can mix numbers and ids
(`3,platinum`); an unknown one is reported and asked again. When it cannot
ask (no terminal, as in CI or a pipe), it behaves as `--yes`.

## Examples

Five common ways to run it. Each comment says what the command below it
does:

```sh
# Platinum only, asking the name and looks
npm create classicy@latest

# Windows 98 first, with Platinum to switch to
npm create classicy@latest my-app -- -a windows98,platinum

# Every look, Platinum first, no questions
pnpm create classicy my-app --appearance all --yes

# Into the current directory (empty, or holding only .git)
npx create-classicy@latest . -y

# Start over in a directory that has files
npm create classicy@latest my-app -- --overwrite -y
```

## What you get

A project that runs as it is: a Vite configuration, an entry file that
loads the looks you chose, and one starter app in its own folder. The
starter app is laid out the way
[Building apps](https://github.com/robbiebyrd/classicy/blob/main/docs/BUILDING-APPS.md)
describes, so you can copy the folder to start your own.

```text
my-app/
  .gitignore
  README.md          how the app is laid out, and the commands
  index.html
  package.json       scripts dev, build (tsc -b && vite build) and preview
  tsconfig.json
  vite.config.ts     optimizeDeps.exclude for the Classicy packages
  src/
    main.tsx         the Appearance Package imports and <Classicy>
    main.css
    HelloApp/
      HelloApp.tsx          the starter app: a ClassicyApp with a window
                            and a File menu that quits it
      HelloAppManifest.ts   its registerApp manifest
      HelloApp.css
      hello.png             its icon
```

Every `@classicy/*` dependency is written as `^<version>`, this tool's own
version. The packages are released together, at one version, so keep them
together when you update (`npm install @classicy/classicy@latest
@classicy/appearance-platinum@latest …`).

Nothing is installed or committed for you: run your package manager's
install, and `git init` if you want a repository.

From here, [Building apps](https://github.com/robbiebyrd/classicy/blob/main/docs/BUILDING-APPS.md)
walks through writing apps, and the
[API reference](https://github.com/robbiebyrd/classicy/blob/main/docs/AGENT-REFERENCE.md)
lists everything.

## Errors

It prints `create-classicy: <message>` and exits with status 1 when:

- the directory is not empty and it cannot ask, without `--overwrite`;
- the directory is a symbolic link to a directory that is not empty;
- an appearance or template is unknown, or `--appearance` lists none;
- more than one directory is given, or an option is unknown.

## Templates

The templates live in the Classicy repository's
[`templates/`](https://github.com/robbiebyrd/classicy/tree/main/templates)
and ship inside this package.
