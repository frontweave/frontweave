# mfe-flow

Micro-frontends Vite multi-framework (React, Vue, Svelte, Angular), sans Nx : chaque remote se déploie seul, une session ouverte survit à un redéploiement, et on ne lance en local que les remotes sur lesquels on travaille.

Prototype : le package n'est pas publié et son API peut changer.

## Démarrer

```sh
pnpm install
pnpm dev
```

Ouvrir http://localhost:5170. Les trois apps tournent en local, avec HMR.

## Un seul remote en local

```sh
pnpm deployed      # terminal 1 : catalog et cart buildés en v1 (5181 et 5182)
pnpm dev:catalog   # terminal 2 : host et catalog en dev, cart vient du build
```

`MFE_LOCAL=catalog,cart` choisit les remotes locaux. `CATALOG_URL` et `CART_URL` changent les adresses déployées.

## Utilisation

```ts
// vite.config.ts du remote
mfeRemote({ name: 'catalog', exposes: { './ProductList': './src/ProductList.tsx' }, shared: ['react', 'react-dom'] })

// vite.config.ts du host
mfeHost({
	name: 'host',
	remotes: { catalog: { url: 'https://cdn.example.com/catalog', localUrl: 'http://localhost:5171' } },
	shared: ['react', 'react-dom'],
})
```

```tsx
import definitions from 'virtual:mfe-flow/remotes';
import { lazyRemote } from 'mfe-flow/react';
import { createRemotes } from 'mfe-flow/runtime';

const remotes = createRemotes(definitions);
const ProductList = lazyRemote(remotes, 'catalog', 'ProductList');
```

## Multi-framework et routing

```sh
pnpm dev:multi        # shell React + Vue, Svelte, Angular et React : http://localhost:5270
pnpm deployed:multi   # les mêmes apps buildées : http://localhost:5280
pnpm --filter @demo/orders-vue dev   # une app seule : http://localhost:5271
```

Le shell possède l'URL avec un seul `navigator`. Chaque remote en reçoit une vue limitée à son préfixe (`/orders/2` devient `/2`) et la branche sur son router natif.

```tsx
// shell
const navigator = createBrowserNavigator();
interceptLinks(navigator, document);

<NavigatorRouter navigator={navigator}>
	<RemoteAppView remotes={remotes} remote="orders" module="App" navigator={navigator} basePath="/orders" props={{ userName }} />
</NavigatorRouter>
```

| Framework | Déclarer l'app exposée | Brancher le router |
|---|---|---|
| React | `defineReactApp` (`mfe-flow/react`) | `NavigatorRouter` (`mfe-flow/react-router`) |
| Vue | `defineVueApp` (`mfe-flow/vue`) | `createNavigatorHistory` (`mfe-flow/vue-router`) |
| Svelte | `defineSvelteApp` (`mfe-flow/svelte`) | `createCurrentPath` (`mfe-flow/svelte`) |
| Angular | `defineAngularApp` (`mfe-flow/angular`) | automatique avec `provideRouter` |

Un lien `<a href="/billing/2">` passe d'un framework à l'autre sans recharger la page.

Un composant React partagé par un package lié du workspace doit être dans `shared`, ou exclu de `@vitejs/plugin-react`. Sinon React Refresh confond la copie du shell et celle du remote.

## Tests

```sh
pnpm test
pnpm test:e2e
```

## Limites connues

- Après un redéploiement, les modules déjà affichés restent dans l'ancienne version jusqu'au rechargement. Deux versions d'un remote peuvent donc coexister dans la page.
- Le serveur d'un remote doit répondre 404 pour un fichier absent et autoriser le CORS.
- Pas de préchargement des remotes, ni de vérification des modules exposés, ni de SSR.
- Mélanger des remotes Vite et Rspack n'est pas testé.
- Un remote ne peut pas encore bloquer une navigation qui le quitte (formulaire non enregistré).
- Le CSS global d'un remote n'est pas isolé : utiliser les styles scopés de chaque framework.
- Une erreur survenue après le montage n'est remontée au shell que pour React.
- Le HMR de Svelte remet à zéro l'état local du composant modifié.
