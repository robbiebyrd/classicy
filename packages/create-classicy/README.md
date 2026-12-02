# create-classicy

Create a new [Classicy](https://github.com/robbiebyrd/classicy) application:
a React and Vite app that draws a classic desktop (Mac OS 8's Platinum,
System 7 or Windows 98), with a starter app to build on.

```sh
npm create classicy@latest my-app
# or
npx create-classicy my-app
pnpm create classicy my-app
yarn create classicy my-app
```

It asks which Appearance Packages to install; the first chosen is the look a
first visit starts in. Then:

```sh
cd my-app
npm install
npm run dev
```

## Options

```text
create-classicy [directory] [options]

  -t, --template <name>    react-ts (Vite + React + TypeScript), the default
  -a, --appearance <ids>   platinum, system7, windows98, comma separated, or all
                           (default: platinum)
      --overwrite          empty a directory that is not empty first
  -y, --yes                ask nothing; take the defaults for what is not given
  -h, --help
  -v, --version
```

With npm, pass options after `--`:
`npm create classicy@latest my-app -- --appearance windows98,platinum`.

Every `@classicy/*` dependency is set to this package's version: the packages
are released together. The templates live in the Classicy repository's
[`templates/`](https://github.com/robbiebyrd/classicy/tree/main/templates).
