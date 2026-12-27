# frontweave

Micro-frontends for Vite. React, Vue, Svelte and Angular apps share one page and one URL, and each app is developed and deployed on its own.

**Alpha:** the API can change between versions. Pin the exact version.

## Start

Requires Node 20.19 or 22.12 and later.

```sh
npx frontweave@alpha init my-app
cd my-app
npm install
npx mfe dev                  # http://localhost:4100
```

With pnpm: `pnpm dlx frontweave@alpha init my-app`, then `pnpm install` and `pnpm exec mfe dev`.

Add a remote, then restart `mfe dev`:

```sh
npx mfe add orders --vue     # or --react, --svelte, --angular
npm install
npx mfe dev orders
```

The remote appears in the menu of the shell. There is nothing else to edit.

## Commands

| Command | Does |
|---|---|
| `mfe init <folder>` | Creates a React shell, a shared `platform` package and `mfe.json` |
| `mfe add <name> --vue` | Creates a remote and adds it to `mfe.json` |
| `mfe dev [names]` | Runs the shell and the named remotes, or all of them. The others load from their deployed `url` |
| `mfe check` | Checks each app and says how to fix it |

## What you get

- **Routing:** the shell owns the URL. Each remote uses its own router (React Router, Vue Router, Angular Router) below its prefix.
- **Local work on one remote:** run the shell and your remote, and load the others from their deployed address. Each remote also runs alone.
- **Shared data:** session, theme or permissions go through one typed object, read with `usePlatform()`.
- **Failures stay local:** a remote that cannot load shows an error with a retry, and the rest of the page keeps working.

## Known limits

- The shell must be a React app. Remotes can use any of the four frameworks.
- No server-side rendering.
- Global CSS in a remote is not isolated: use scoped styles.
- After a deployment, a page that is already open keeps the old version of the remotes it has loaded until it is reloaded.
- Installation is tested with npm and pnpm, not with Yarn or Bun. The browser tests run on Chromium only.
