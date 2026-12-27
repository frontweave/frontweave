# frontweave

Micro-frontends for Vite: React, Vue, Svelte and Angular apps in one page, each developed and deployed on its own.

**To use frontweave, read the [package guide](packages/frontweave/README.md).** This page is for people who work on frontweave itself.

> **Alpha.** The API can change between versions.

## Run the demo

You need Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm build:package
pnpm mfe dev
```

Open http://localhost:5270. Sign in with one of the demo account buttons. The data comes from a public API, so you need an internet connection.

| Command | What it does |
|---|---|
| `pnpm mfe dev team` | Runs the shell and `team`. The other remotes load from `pnpm deployed:multi`, running in another terminal |
| `pnpm deployed:multi` | Builds and serves every app as if deployed, on http://localhost:5280 |
| `pnpm --filter @demo/orders-vue dev` | Runs one remote alone, on http://localhost:5271 |

## Repository

| Folder | Content |
|---|---|
| `packages/frontweave` | The npm package: runtime, framework adapters, Vite plugins and the `mfe` command |
| `packages/create-frontweave` | `npm create frontweave`: the code of `mfe init` in a small package without dependencies |
| `examples/shell` | React shell with sign-in, menu, theme, drawer and command palette |
| `examples/orders-vue` | Vue remote with shadcn-vue |
| `examples/stock-svelte` | Svelte remote |
| `examples/billing-angular` | Angular remote, visible with the `billing.read` permission only |
| `examples/team-react` | React remote with Redux Toolkit, shadcn and forms |
| `examples/platform` | What these apps share: session, permissions, currency and styles |
| `examples/host`, `catalog`, `cart`, `session` | Smaller demo configured without `mfe.json` |
| `e2e` | Browser tests on the demos |

Inside `packages/frontweave/src`:

| Folder | Content |
|---|---|
| `router` | The `navigator`: one owner of the URL, scoped views, leave guards |
| `runtime` | Loading of the remotes, with retries |
| `app`, `store` | Contract of a remote and shared stores, without any framework |
| `react`, `vue`, `svelte`, `angular` | Framework adapters |
| `react-router`, `vue-router`, `angular-router` | Router adapters |
| `vite`, `config` | Vite plugins and `mfe.json` |
| `cli` | `mfe init`, `dev`, `add` and `check` |

## Develop

After a change in `packages/frontweave`, run `pnpm build:package`: the demos use the built files.

```sh
pnpm type-check
pnpm test
pnpm test:e2e     # stop the demo first: the tests use the same ports
```

To try `mfe init` with your local version:

```sh
pnpm mfe init ../my-app
```

The new project then depends on your local folder.

## Release

`create-frontweave` writes the version of `frontweave` found in this repository. Give both packages the same version, and publish `frontweave` first.

```sh
cd packages/frontweave && npm publish --tag alpha
cd ../create-frontweave && npm publish --tag alpha
```

## Design notes

- **One owner of the URL.** The shell has a single `navigator`. Each router receives a view limited to its prefix. Two routers that both listen to the browser history get out of step.
- **React is shared, the rest is not.** Each remote brings its own framework version. React is a singleton, because hooks break with two copies in one tree.
- **CSS variables are the contract, not components.** Each app keeps its own copy of its UI components.
- **No `instanceof` between the shell and a remote.** Each has its own copy of the class. Test a field instead.
- **Demo only:** the refresh token is kept in `localStorage`. In production, prefer an `HttpOnly` cookie.
- **shadcn-vue 2.9.0** adds the Tailwind prefix to the value `'popper'` in `SelectContent.vue` by mistake. Fix it by hand after `add`.

## License

[MIT](LICENSE)
