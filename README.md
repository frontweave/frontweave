# frontweave

Micro-frontends Vite multi-framework (React, Vue, Svelte, Angular), sans Nx : chaque remote se déploie seul, une session ouverte survit à un redéploiement, et on ne lance en local que les remotes sur lesquels on travaille.

Prototype : le package n'est pas publié et son API peut changer.

## Créer un projet

```sh
mfe init mon-projet     # shell React : menu, routing, thème clair et sombre
cd mon-projet
pnpm install
pnpm exec mfe dev       # http://localhost:4100
pnpm exec mfe add orders --vue
```

- `apps/shell` est l'application hôte. `packages/platform` contient ce que les apps partagent : type `Platform`, thème, variables CSS.
- La session n'est pas fournie : l'ajouter à `Platform`, comme dans `examples/platform`.
- Le package n'est pas publié. Depuis ce dépôt, après `pnpm build:package` : `pnpm mfe init ../mon-projet`. Le projet créé dépend alors du dossier local de `frontweave`.
- pnpm et npm sont testés. Le gestionnaire est celui qui lance la commande.

## Lancer la démo

```sh
pnpm install
pnpm build:package
pnpm mfe dev            # le shell et tous les remotes
pnpm mfe dev team       # le shell et team, le reste vient des adresses déployées
```

Ouvrir http://localhost:5270.

## Ajouter un remote

```sh
pnpm mfe add planning --vue --title "Planning"   # ou --react, --svelte, --angular
pnpm install
pnpm mfe dev planning
```

Le remote apparaît dans le menu du shell. Il n'y a rien d'autre à modifier.

## Une seule déclaration : `mfe.json`

```json
{
	"shell": { "path": "examples/shell", "port": 5270 },
	"remotes": {
		"team": {
			"path": "examples/team-react",
			"port": 5274,
			"url": "https://cdn.example.com/team",
			"title": "Équipe"
		}
	}
}
```

```ts
// vite.config.ts d'un remote, puis du shell
plugins: [vue(), mfeRemote()]
plugins: [react(), mfeHost()]
```

- Le nom, les ports, le fichier exposé (`src/App`), le partage de React et la déduplication en sont déduits.
- `url` est l'adresse déployée. `MFE_TEAM_URL` la remplace, par exemple en CI.
- `path` et `port` sont facultatifs pour un remote qui vit dans un autre dépôt.
- `standalone` (facultatif) est le module dont `mfe add` importe `mountStandalone` pour lancer un remote seul.
- Dans le shell, `remoteList` de `virtual:frontweave/remotes` donne les noms et les titres pour construire le menu.
- Sans `mfe.json`, `mfeRemote({ name, exposes, shared })` et `mfeHost({ name, remotes, shared })` restent possibles : voir `examples/host` et `examples/catalog`.

## Vérifier la configuration

`pnpm mfe check` contrôle chaque app et dit comment corriger : dossiers, dépendances, versions de React, réglages Vite, Tailwind, popups, manifestes déployés. `--offline` saute les manifestes.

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
	<RemoteAppView remotes={remotes} remote="orders" module="App" navigator={navigator} basePath="/orders" platform={platform} />
</NavigatorRouter>
```

| Framework | Déclarer l'app exposée | Brancher le router |
|---|---|---|
| React | `defineReactApp` (`frontweave/react`) | `NavigatorRouter` (`frontweave/react-router`) |
| Vue | `defineVueApp` (`frontweave/vue`) | `createNavigatorHistory` (`frontweave/vue-router`) |
| Svelte | `defineSvelteApp` (`frontweave/svelte`) | `createCurrentPath` (`frontweave/svelte`) |
| Angular | `defineAngularApp` (`frontweave/angular`) | automatique avec `provideRouter` |

Un lien `<a href="/billing/2">` passe d'un framework à l'autre sans recharger la page.

### Sortir d'un remote depuis le code

Le router d'un remote ne voit que son préfixe : `navigate('/billing/3')` dans `team` mène à `/team/billing/3`. Pour aller ailleurs, passer par `root`, le `navigator` de la page :

```ts
useNavigator().root.push('/billing/3'); // injectNavigator() en Angular
```

### Afficher un remote dans un drawer ou une carte

`RemoteWidget` monte le même remote avec une navigation en mémoire. Il ne change jamais l'URL de la page.

```tsx
<RemoteWidget remotes={remotes} remote="orders" module="App" initialPath="/1" navigator={navigator} platform={widgetPlatform} />
```

- Changer `initialPath` remonte le remote.
- `root` sort du widget et navigue dans la page.
- Donner au widget un `platform` adapté si le remote modifie le shell. La démo neutralise `setBreadcrumbs` (`examples/shell/src/createShell.ts`).

### Prévenir avant de quitter un formulaire

```tsx
const { isBlocked, proceed, cancel } = useLeaveGuard(isDirty && !isSending);
```

| Framework | Fonction | `isDirty` |
|---|---|---|
| React | `useLeaveGuard` (`frontweave/react`) | booléen |
| Vue | `useLeaveGuard` (`frontweave/vue`) | ref ou fonction |
| Svelte | `useLeaveGuard` (`frontweave/svelte`) | fonction |
| Angular | `injectLeaveGuard` (`frontweave/angular-router`) | signal ou fonction |

- Le garde couvre les liens du shell, ceux du remote, les boutons Précédent et Suivant, et la fermeture de l'onglet (message du navigateur).
- Il se déclenche seulement si le chemin change, pas pour `?page=2`.
- Afficher sa propre boîte de dialogue quand `isBlocked` est vrai.
- Dans le shell, passer le `navigator` : `useLeaveGuard(isDirty, { navigator })`.
- `useBlocker` de React Router ne marche pas dans un remote : utiliser `useLeaveGuard`.

Un composant React partagé par un package lié du workspace doit être dans `shared`, ou exclu de `@vitejs/plugin-react`. Sinon React Refresh confond la copie du shell et celle du remote.

## Partager la session et l'état

`examples/platform` montre le contrat d'une entreprise. Il ne dépend d'aucun framework.

- Le shell crée la session, fait le login et le refresh, et garde le token d'accès en mémoire.
- Chaque remote lit `platform` avec `usePlatform()` (`injectPlatform()` en Angular) : `session.state`, `session.hasAccess(droit)`, `session.request(chemin)`, `currency`, `setBreadcrumbs`.
- Un état partagé est un `createStore` (`frontweave/store`). Il se lit avec `useStore` (React, Vue), `createStoreValue` (Svelte) ou `injectStore` (Angular).
- `key={user.id}` sur `RemoteAppView` démonte le remote quand l'utilisateur change.

Les types se déclarent une seule fois, dans le package de l'entreprise :

```ts
declare global {
	namespace Frontweave {
		interface Register {
			platform: Platform;
			remotes: { orders: { App: { highlightId?: number } } };
		}
	}
}
```

`usePlatform()` est alors typé dans chaque remote. Oublier `platform`, se tromper de remote ou de prop devient une erreur TypeScript dans le shell. Cela ne vérifie pas la version du remote réellement déployée.

`platform` doit rester le même objet : un nouvel objet remonte le remote. Ce qui change passe par un store.

### Utiliser Redux, Pinia, NgRx ou Zustand

Un remote utilise la bibliothèque de son choix, sans configuration dans `frontweave`. `examples/team-react` le montre avec Redux Toolkit.

- Créer le store dans le composant racine (`useState(() => createTeamStore(platform))`), pas au niveau du module. Sinon il garde les données de l'utilisateur précédent.
- Appeler l'API avec `platform.session.request`, passé en `extraArgument`.
- Ne pas recopier la session dans le store.
- Ne pas partager un même store Redux entre remotes. Exposer une petite valeur dans `platform`.

### Règles

- Partager l'identité, les droits et l'état d'écran commun. Chaque remote charge ses propres données métier.
- `hasAccess` sert à l'affichage. L'API doit vérifier les droits.
- Un remote s'exécute dans la même page que le shell : cacher le token évite les erreurs, pas un remote malveillant.
- La démo garde le refresh token dans `localStorage`. En production, préférer un cookie `HttpOnly`.
- Ne pas tester une erreur avec `instanceof` entre shell et remote : chacun a sa copie de la classe. Tester un champ, comme `isNotFound`.

## Partager les styles

- `tokens.css` : variables CSS (couleurs, espacements, thème sombre), chargées une fois par le shell.
- `ui.css` : classes communes facultatives, dans `@layer mfe-ui`. Le style scopé d'un remote gagne toujours.
- Le reste est scopé par chaque framework. Pas de sélecteur de balise global (`nav`, `label`), ni dans le shell ni dans un remote : il s'appliquerait partout.
- `base.css` : reset de Tailwind, chargé une fois par le shell. Un remote ne le charge jamais dans le shell.
- Un remote lancé seul charge ces trois fichiers avec `mountStandalone`.
- Angular avec Analog : garder `externalizeStyles: false`, sinon les styles sont demandés au serveur du shell en développement.

### Tailwind et shadcn

La démo utilise shadcn dans le shell et `team-react`, shadcn-vue dans `orders-vue`, et rien de tout cela dans `stock-svelte` et `billing-angular`.

- Le contrat entre les apps est le jeu de variables CSS de shadcn (`--primary`, `--radius`), pas les composants : chaque app garde sa propre copie.
- Chaque remote a un préfixe Tailwind (`prefix(team)`, `"prefix": "team"` dans `components.json`). Sans lui, les classes d'un remote chargé plus tard peuvent écraser celles du shell.
- Un remote importe `tailwindcss/theme.css` et `tailwindcss/utilities.css`, jamais `tailwindcss` en entier.
- Chaque fichier CSS commence par le même ordre : `@layer theme, base, mfe-ui, components, utilities;`.
- Le reset du shell s'applique aussi aux remotes : un `<input>` ou un `<button>` sans classe n'a plus de bordure.
- shadcn-vue 2.9.0 préfixe par erreur la valeur `'popper'` dans `SelectContent.vue` : à corriger après `add`.

### Popups et drawers d'un remote

Une popup sort du remote pour s'afficher dans `document.body`. Si le remote est lui-même dans un drawer du shell, le drawer la croit étrangère : il se ferme ou bloque la popup. `usePortalContainer()` (React, Vue, Svelte) et `injectPortalContainer()` (Angular) donnent le bon emplacement. Une ligne à la racine du remote suffit, sans toucher aux composants shadcn :

```tsx
<Portal.Provider container={usePortalContainer()}>   // Portal vient de radix-ui
```

```vue
<ConfigProvider :teleport-to="portalContainer">   <!-- ConfigProvider vient de reka-ui -->
```

L'élément est retiré avec le remote.

Côté shell, `onPopupOpenChange` de `RemoteWidget` prévient qu'une popup est ouverte, pour qu'Échap ne ferme pas aussi le drawer. Exemple : `examples/shell/src/RemotePopupLayer.tsx`.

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
- Fermer un `RemoteWidget` ou se déconnecter démonte le remote sans demander : c'est au shell de confirmer.
- `RemoteWidget` et `RemoteAppView` n'existent que pour un shell React.
- Le CSS global d'un remote n'est pas isolé : utiliser les styles scopés de chaque framework.
- Une erreur survenue après le montage n'est remontée au shell que pour React.
- Le HMR de Svelte remet à zéro l'état local du composant modifié.
- Un dialog du shell centré avec `transform` ou `translate` décale les popups `fixed` du remote qu'il contient. Un drawer collé au bord n'a pas ce problème.
- Un lien `<a>` simple dans une popup de `RemoteWidget` n'est pas intercepté : utiliser le lien du routeur du framework.
