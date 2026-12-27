# create-frontweave

Creates a micro-frontend workspace for Vite with [frontweave](https://www.npmjs.com/package/frontweave).

```sh
npm create frontweave@alpha my-app
cd my-app
npm install
npx mfe dev
```

Open http://localhost:4100. Then add your first remote, in React, Vue, Svelte or Angular:

```sh
npx mfe add orders --vue
npm install
npx mfe dev
```

With pnpm: `pnpm create frontweave@alpha my-app`.

| Option | Meaning |
|---|---|
| `<folder>` | Folder to create. Use `.` for the current folder, which must be empty |
| `--title <title>` | Title of the app. With npm, write `--` first: `npm create frontweave@alpha my-app -- --title "My shop"` |

Read the [frontweave guide](https://www.npmjs.com/package/frontweave) for the rest.
