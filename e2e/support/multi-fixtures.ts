import type { BrowserContext, Page } from '@playwright/test';
import { distDirectory } from './apps.js';
import type { AppName } from './apps.js';
import { accounts, createFakeApi } from './fake-api.js';
import type { FakeApi, Role } from './fake-api.js';
import { expect, test as base } from './fixtures.js';
import { createStaticServer } from './static-server.js';

export type RemoteName = 'orders' | 'stock' | 'billing' | 'team';

export type Remote = {
	name: RemoteName;
	title: string;
	listTitle: string;
	framework: string;
	app: AppName;
	devPort: number;
	color: string;
	itemLink(id: number): string;
	itemTitle(id: number): string;
	itemPath(id: number): string;
	itemData(id: number): string;
	firstTab: string;
	secondTab: string;
	secondTabPath(id: number): string;
	backLink: string;
};

export const orders: Remote = {
	name: 'orders',
	title: 'Commandes',
	listTitle: 'Commandes',
	framework: 'Vue',
	app: 'orders-vue',
	devPort: 5271,
	color: 'rgb(29, 78, 216)',
	itemLink: (id) => `Commande ${id}`,
	itemTitle: (id) => `Commande ${id}`,
	itemPath: (id) => `/${id}`,
	itemData: (id) => `/auth/carts/${id}`,
	firstTab: 'Articles',
	secondTab: 'Client',
	secondTabPath: (id) => `/${id}/customer`,
	backLink: 'Toutes les commandes',
};

export const stock: Remote = {
	name: 'stock',
	title: 'Stock',
	listTitle: 'Stock',
	framework: 'Svelte',
	app: 'stock-svelte',
	devPort: 5272,
	color: 'rgb(124, 58, 237)',
	itemLink: (id) => `Produit ${id}`,
	itemTitle: (id) => `Produit ${id}`,
	itemPath: (id) => `/${id}`,
	itemData: (id) => `/auth/products/${id}`,
	firstTab: 'Fiche',
	secondTab: 'Avis',
	secondTabPath: (id) => `/${id}/reviews`,
	backLink: 'Tout le stock',
};

export const billing: Remote = {
	name: 'billing',
	title: 'Facturation',
	listTitle: 'Factures',
	framework: 'Angular',
	app: 'billing-angular',
	devPort: 5273,
	color: 'rgb(180, 83, 9)',
	itemLink: (id) => `Facture ${id}`,
	itemTitle: (id) => `Facture ${id}`,
	itemPath: (id) => `/${id}/lines`,
	itemData: (id) => `/auth/carts/${id}`,
	firstTab: 'Lignes',
	secondTab: 'Paiement',
	secondTabPath: (id) => `/${id}/payment`,
	backLink: 'Toutes les factures',
};

export const team: Remote = {
	name: 'team',
	title: 'Équipe',
	listTitle: 'Équipe',
	framework: 'React',
	app: 'team-react',
	devPort: 5274,
	color: 'rgb(15, 118, 110)',
	itemLink: (id) => `Prénom${id} Nom${id}`,
	itemTitle: (id) => `Prénom${id} Nom${id}`,
	itemPath: (id) => `/${id}`,
	itemData: (id) => `/auth/users/${id}`,
	firstTab: 'Profil',
	secondTab: 'Commandes',
	secondTabPath: (id) => `/${id}/orders`,
	backLink: "Toute l'équipe",
};

export const remotes = [orders, stock, billing, team];

export const roleButtons: Record<Role, string> = { admin: 'Admin', moderator: 'Modérateur', user: 'Utilisateur' };

export const appOf = (page: Page, remote: Remote) => page.getByTestId(`${remote.name}-app`);
export const mountedApps = (page: Page) => page.locator('[data-testid$="-app"]');
export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name, exact: true });
export const mainNavigation = (page: Page) => page.getByRole('navigation', { name: 'Principale' });
export const breadcrumbs = (page: Page) => page.getByRole('navigation', { name: "Fil d'Ariane" });
export const shellLink = (page: Page, name: string) => mainNavigation(page).getByRole('link', { name, exact: true });
export const appLink = (page: Page, remote: Remote, name: string) =>
	appOf(page, remote).getByRole('link', { name, exact: true });
export const counter = (page: Page, remote: Remote) =>
	appOf(page, remote).getByRole('button', { name: /^Compteur : \d+$/ });
export const loginHeading = (page: Page) => heading(page, 'Connexion');
export const logoutButton = (page: Page) => page.getByRole('button', { name: 'Se déconnecter', exact: true });

export const quickLogin = (page: Page, role: Role) =>
	page.getByRole('button', { name: roleButtons[role], exact: true }).click();

export const expectSessionUser = async (page: Page, role: Role) => {
	const { firstName, lastName } = accounts[role];
	await expect(page.getByTestId('session-user')).toHaveText(`${firstName} ${lastName} (${role})`);
};

export const incrementCounter = async (page: Page, remote: Remote) => {
	await counter(page, remote).click();
	await expect(counter(page, remote)).toHaveText('Compteur : 1');
};

export const markDocument = (page: Page) => page.evaluate(() => Object.assign(window, { documentMarker: 'same-document' }));

export const expectSameDocument = async (page: Page) => {
	expect(await page.evaluate(() => (window as Window & { documentMarker?: string }).documentMarker)).toBe('same-document');
};

export const settle = (page: Page) =>
	page.evaluate(async () => {
		await (await fetch('https://dummyjson.com/settle')).json();
		await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
	});

export const formattedPrice = (page: Page, dollars: number, currency: 'USD' | 'EUR') =>
	page.evaluate(
		([amount, code]) =>
			new Intl.NumberFormat('fr-FR', { style: 'currency', currency: code }).format(code === 'EUR' ? amount * 0.9 : amount),
		[dollars, currency] as const,
	);

export type BrowserErrors = { allowStatus(status: number): void; unexpected(): string[] };

const isLocal = (url: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
const isExternal = (url: URL) => url.protocol.startsWith('http') && !isLocal(url) && url.hostname !== 'dummyjson.com';

const blockExternalRequests = async (context: BrowserContext) => {
	const blocked: string[] = [];
	await context.route(isExternal, async (route) => {
		blocked.push(route.request().url());
		await route.abort();
	});
	return blocked;
};

type TestFixtures = {
	api: FakeApi;
	browserErrors: BrowserErrors;
	signIn(role: Role, path?: string): Promise<void>;
};

type WorkerFixtures = { deployed: void };

export const test = base.extend<TestFixtures, WorkerFixtures>({
	deployed: [
		async ({}, use) => {
			const servers = [
				createStaticServer(5280, distDirectory('shell'), { spaFallback: true }),
				createStaticServer(5281, distDirectory('orders')),
				createStaticServer(5282, distDirectory('stock')),
				createStaticServer(5283, distDirectory('billing')),
				createStaticServer(5284, distDirectory('team')),
			];
			try {
				await Promise.all(servers.map((server) => server.start()));
				await use();
			} finally {
				await Promise.all(servers.map((server) => server.stop()));
			}
		},
		{ scope: 'worker' },
	],
	api: [
		async ({ context }, use) => {
			const blocked = await blockExternalRequests(context);
			const api = createFakeApi();
			await api.install(context);
			await use(api);
			api.releaseAll();
			expect(blocked, 'external requests').toEqual([]);
		},
		{ auto: true },
	],
	browserErrors: [
		async ({ context }, use) => {
			const errors: string[] = [];
			const allowed = new Set<number>();
			context.on('console', (message) => {
				if (message.type() === 'error') {
					errors.push(`console: ${message.text()} ${message.location().url}`);
				}
			});
			context.on('weberror', (error) => errors.push(`pageerror: ${error.error().message}`));
			const unexpected = () =>
				errors.filter((error) => ![...allowed].some((status) => error.includes(`status of ${status} `)));
			await use({ allowStatus: (status) => void allowed.add(status), unexpected });
			expect(unexpected(), 'browser errors').toEqual([]);
		},
		{ auto: true },
	],
	signIn: async ({ page }, use) => {
		await use(async (role, path = '/') => {
			await page.goto(path);
			await quickLogin(page, role);
			await expectSessionUser(page, role);
		});
	},
});

export { expect };
