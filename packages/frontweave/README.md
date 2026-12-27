# frontweave

Micro-frontends for Vite. Put React, Vue, Svelte and Angular apps in one page, with one URL and working routing, and let each team develop and deploy its app on its own.

> **Alpha.** The API can change between versions. Pin the exact version.

- **Routing across frameworks.** Each app keeps its own router. Links, Back, Forward and deep links work across all of them.
- **Work on one app.** Run the shell and your app locally, and load the others from their deployed address.
- **One config file.** `mfe.json` declares the apps. Ports, federation settings and shared packages are derived from it.
- **Typed sharing.** Session, theme and permissions go through one typed object.

## Contents

- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Commands](#commands)
- [Configuration: mfe.json](#configuration-mfejson)
- [Write a remote](#write-a-remote)
- [Navigate](#navigate)
- [Share data with the remotes](#share-data-with-the-remotes)
- [Show a remote in a card or a drawer](#show-a-remote-in-a-card-or-a-drawer)
- [Protect an unsaved form](#protect-an-unsaved-form)
- [Popups and dialogs](#popups-and-dialogs)
- [Styles](#styles)
- [Deploy](#deploy)
- [Troubleshooting](#troubleshooting)
- [Known limits](#known-limits)

## Quick start

You need Node 20.19 or later in version 20, or 22.12 and later.

```sh
npm create frontweave@alpha my-app
cd my-app
npm install
npx mfe add orders --vue
npm install
npx mfe dev
```

Open http://localhost:4100 and click **Orders**. You have a React shell and a Vue app in the same page. Edit `apps/orders/src/HomePage.vue`: the page updates without a reload.

With pnpm, use `pnpm create frontweave@alpha my-app`, `pnpm install` and `pnpm exec mfe`.

## How it works

- The **shell** is the React app that owns the page: the URL, the menu, the theme and the session.
- A **remote** is an app that the shell loads at run time. It has its own framework, dependencies, build and deployment.
- The **platform** is a small package with what they share: a type, the theme and the CSS variables.

```text
my-app/
  mfe.json               the list of apps
  apps/shell/            the React shell
  apps/orders/           a remote
  packages/platform/     what the shell and the remotes share
```

The shell gives each remote a `navigator` limited to its prefix. When the page is at `/orders/2`, the `orders` remote sees `/2`. The same remote can therefore run under any prefix, in a drawer, or alone.

frontweave is built on [Module Federation](https://module-federation.io).

## Commands

| Command | What it does |
|---|---|
| `npm create frontweave@alpha <folder>` | Creates a workspace with a shell and a platform package |
| `mfe add <name> --react`, `--vue`, `--svelte` or `--angular` | Creates a remote and adds it to `mfe.json` |
| `mfe dev` | Runs the shell and every local remote |
| `mfe dev orders` | Runs the shell and `orders`. The other remotes load from their deployed `url` |
| `mfe check` | Checks every app and explains how to fix each problem |

After `mfe add`, install the dependencies and restart `mfe dev`.

## Configuration: mfe.json

```json
{
	"shell": { "path": "apps/shell", "port": 4100 },
	"remotes": {
		"orders": {
			"path": "apps/orders",
			"port": 4101,
			"title": "Orders",
			"url": "https://orders.example.com"
		}
	},
	"standalone": "@my-app/platform/standalone"
}
```

| Field | Meaning |
|---|---|
| `path`, `port` | Folder and development port. Leave both out for a remote that lives in another repository |
| `title` | Name in the menu |
| `url` | Deployed address. `MFE_ORDERS_URL` replaces it, for example in CI |
| `standalone` | Module that starts a remote on its own, with the shared theme and styles |

The Vite configs stay short:

```ts
// apps/shell/vite.config.ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeHost } from 'frontweave/vite';

export default defineConfig({ plugins: [react(), mfeHost()] });
```

```ts
// apps/orders/vite.config.ts
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({ plugins: [vue(), mfeRemote()] });
```

## Write a remote

`mfe add` writes these files for you. A remote exports its app from `src/App` and plugs the `navigator` into its router.

### React

```tsx
// src/App.tsx
import { defineReactApp, useNavigator } from 'frontweave/react';
import { NavigatorRouter } from 'frontweave/react-router';
import { Route, Routes } from 'react-router';
import DetailPage from './DetailPage';
import ListPage from './ListPage';

const Root = () => (
	<NavigatorRouter navigator={useNavigator()}>
		<Routes>
			<Route index element={<ListPage />} />
			<Route path=":id" element={<DetailPage />} />
		</Routes>
	</NavigatorRouter>
);

export default defineReactApp<object>(Root);
```

### Vue

```ts
// src/App.ts
import { defineVueApp } from 'frontweave/vue';
import { createNavigatorHistory } from 'frontweave/vue-router';
import { createRouter } from 'vue-router';
import Root from './Root.vue';
import { routes } from './routes';

export default defineVueApp<object>(Root, {
	setup(app, { navigator }) {
		app.use(createRouter({ history: createNavigatorHistory(navigator), routes }));
	},
});
```

### Svelte

```ts
// src/App.ts
import { defineSvelteApp } from 'frontweave/svelte';
import Root from './Root.svelte';

export default defineSvelteApp<object>(Root);
```

```svelte
<!-- src/Root.svelte -->
<script lang="ts">
	import { createCurrentPath, useNavigator } from 'frontweave/svelte';

	const navigator = useNavigator();
	const currentPath = createCurrentPath(navigator);
</script>

{#if currentPath.current === '/'}
	<a href={navigator.createHref('/2')}>Open 2</a>
{:else}
	<p>You are at {currentPath.current}</p>
{/if}
```

### Angular

```ts
// src/App.ts
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { defineAngularApp } from 'frontweave/angular';
import { AppComponent } from './app.component';
import { routes } from './app.routes';

export default defineAngularApp<object>(AppComponent, {
	providers: [provideZonelessChangeDetection(), provideRouter(routes)],
});
```

## Navigate

**Inside a remote**, use its router as usual. Paths start at the prefix of the remote: in `orders`, `/2` means `/orders/2`.

**To another remote**, write a plain link. It does not reload the page:

```html
<a href="/billing/3">Invoice 3</a>
```

**To another remote from code**, use `root`, the navigator of the whole page:

```ts
const navigator = useNavigator(); // injectNavigator() in Angular
navigator.root.push('/billing/3');
```

## Share data with the remotes

Declare the shared data once, in the platform package. This example adds the signed-in user.

**1. Describe it.**

```ts
// packages/platform/src/types.ts
export type User = { id: number; name: string };

export type Platform = {
	theme: ReadableStore<Theme>;
	user: ReadableStore<User | undefined>;
};
```

Export `User` from `packages/platform/src/index.ts` too.

**2. Provide it in the shell.**

```tsx
// apps/shell/src/bootstrap.tsx
import { createStore } from 'frontweave/store';

const user = createStore<User | undefined>(undefined);
const platform: Platform = { theme, user };

user.set({ id: 1, name: 'Ada' }); // after sign-in
```

**3. Provide a value for a remote that runs alone**, in `packages/platform/src/standalone.ts`.

**4. Read it in any remote.** The type is already known.

| Framework | Code |
|---|---|
| React | `const user = useStore(usePlatform().user)` |
| Vue | `const user = useStore(usePlatform().user)`, then `user.value` |
| Svelte | `const user = createStoreValue(usePlatform().user)`, then `user.current` |
| Angular | `user = injectStore(injectPlatform().user)`, then `user()` |

Good to know:

- Keep the same `platform` object. A new object mounts the remote again. Put what changes in a store.
- Share identity, permissions and page state. Let each remote load its own business data.
- Permissions in the page only hide things. The API must check them.
- A remote can use Redux, Pinia, NgRx or Zustand freely. Create the store in the root component, not at module level, or it keeps the data of the previous user.

## Show a remote in a card or a drawer

`RemoteWidget` mounts the same remote with its own navigation in memory. The URL of the page does not change.

```tsx
import { RemoteWidget } from 'frontweave/react';

<RemoteWidget
	remotes={remotes}
	remote="orders"
	module="App"
	initialPath="/2"
	navigator={navigator}
	platform={platform}
/>
```

## Protect an unsaved form

```tsx
const { isBlocked, proceed, cancel } = useLeaveGuard(isDirty);

return isBlocked ? <LeaveDialog onLeave={proceed} onStay={cancel} /> : null;
```

The guard covers links of the shell and of the remote, Back, Forward and closing the tab. You draw the dialog.

| Framework | Import | `isDirty` |
|---|---|---|
| React | `useLeaveGuard` from `frontweave/react` | a boolean |
| Vue | `useLeaveGuard` from `frontweave/vue` | a ref or a function |
| Svelte | `useLeaveGuard` from `frontweave/svelte` | a function |
| Angular | `injectLeaveGuard` from `frontweave/angular-router` | a signal or a function |

Use it instead of `useBlocker` or `onBeforeRouteLeave`: those only see the router of the remote.

## Popups and dialogs

UI libraries render popups in `document.body`, outside the remote. If the remote is inside a drawer, the drawer may close or block the popup. Give the library the container of the remote, once, at its root:

```tsx
// React with Radix UI or shadcn
import { usePortalContainer } from 'frontweave/react';
import { Portal } from 'radix-ui';

<Portal.Provider container={usePortalContainer()}>{children}</Portal.Provider>
```

`usePortalContainer()` also exists for Vue and Svelte, and `injectPortalContainer()` for Angular.

## Styles

- Share CSS variables, not components. The variables in `packages/platform/src/styles.css` use the shadcn names, such as `--primary` and `--radius`.
- Scope the styles of a remote: CSS modules, `<style scoped>` or the equivalent of your framework.
- Do not write global tag selectors such as `button { }`: they apply to the whole page.
- With Tailwind, give each remote its own prefix, and do not load the reset (`preflight`) in a remote.

## Deploy

1. Build each remote with `vite build` and host its `dist` folder. The server must allow CORS and answer 404 for a missing file, not `index.html`.
2. Set the `url` of each remote in `mfe.json`, or `MFE_<NAME>_URL`.
3. Build and host the shell. It must answer `index.html` for every path.

To update a remote later, deploy it alone. The shell does not need a new build.

## Troubleshooting

Start with `npx mfe check`. It covers folders, dependencies, React versions, Vite settings and deployed remotes.

| Problem | Cause and fix |
|---|---|
| The new remote is not in the menu | Restart `mfe dev` after `mfe add` |
| `navigate('/billing/3')` opens `/orders/billing/3` | The router of a remote only sees its prefix. Use `navigator.root.push` |
| The shell build says that a remote has no url | Set `url` in `mfe.json` or `MFE_<NAME>_URL` |
| A remote loads in development, not in production | Check CORS on its server |
| A remote is mounted again when data changes | Keep one `platform` object and put the data in a store |

## Known limits

- The shell must be a React app. Remotes can use any of the four frameworks.
- No server-side rendering.
- A page that is already open keeps the version of the remotes it has loaded until it is reloaded.
- A remote runs in the same page as the shell. This is not a security boundary: only load remotes you trust.
- Installation is tested with npm and pnpm, not with Yarn or Bun. Browser tests run on Chromium only.

## Feedback

Something is unclear or broken? [Open an issue](https://github.com/frontweave/frontweave/issues/new/choose). In this alpha, a note about where you got stuck is as useful as a bug report.

## License

MIT
