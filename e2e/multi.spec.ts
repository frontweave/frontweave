import type { Page } from '@playwright/test';
import type { AppName } from './support/apps.js';
import { expect, test } from './support/multi-fixtures.js';

type Remote = {
	name: 'orders' | 'stock' | 'billing' | 'team';
	title: string;
	framework: string;
	app: AppName;
	devPort: number;
};

const orders: Remote = { name: 'orders', title: 'Commandes', framework: 'Vue', app: 'orders-vue', devPort: 5271 };
const stock: Remote = { name: 'stock', title: 'Stock', framework: 'Svelte', app: 'stock-svelte', devPort: 5272 };
const billing: Remote = { name: 'billing', title: 'Facturation', framework: 'Angular', app: 'billing-angular', devPort: 5273 };
const team: Remote = { name: 'team', title: 'Équipe', framework: 'React', app: 'team-react', devPort: 5274 };

const remotes = [orders, stock, billing, team];
const successors = { orders: stock, stock: billing, billing: team, team: orders };

const appOf = (page: Page, remote: Remote) => page.getByTestId(`${remote.name}-app`);
const mountedApps = (page: Page) => page.locator('[data-testid$="-app"]');
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name, exact: true });
const shellLink = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const appLink = (page: Page, remote: Remote, name: string) => appOf(page, remote).getByRole('link', { name, exact: true });
const counter = (page: Page, remote: Remote) => appOf(page, remote).getByRole('button', { name: /^Compteur : \d+$/ });

const incrementCounter = async (page: Page, remote: Remote) => {
	await counter(page, remote).click();
	await expect(counter(page, remote)).toHaveText('Compteur : 1');
};

const markDocument = (page: Page) => page.evaluate(() => Object.assign(window, { documentMarker: 'same-document' }));

const expectSameDocument = async (page: Page) => {
	expect(await page.evaluate(() => (window as Window & { documentMarker?: string }).documentMarker)).toBe('same-document');
};

const expectList = async (page: Page, remote: Remote) => {
	await expect(page).toHaveURL(`/${remote.name}`);
	await expect(heading(page, remote.title)).toBeVisible();
	await expect(mountedApps(page)).toHaveCount(1);
	for (const id of [1, 2, 3]) {
		await expect(appLink(page, remote, `Élément ${id}`)).toBeVisible();
	}
};

const expectDetail = async (page: Page, remote: Remote, id: number, tab?: string) => {
	await expect(page).toHaveURL(`/${remote.name}/${id}${tab ? `?tab=${tab}` : ''}`);
	await expect(heading(page, `${remote.title} ${id}`)).toBeVisible();
	await expect(page.getByTestId(`${remote.name}-tab`)).toHaveText(tab ?? 'aucun');
	await expect(mountedApps(page)).toHaveCount(1);
	await expect(appOf(page, remote)).toBeVisible();
};

const expectStandalonePage = async (page: Page, remote: Remote, url: string, title: string) => {
	await expect(page).toHaveURL(url);
	await expect(heading(page, title)).toBeVisible();
	await expect(mountedApps(page)).toHaveCount(1);
	await expect(appOf(page, remote)).toBeVisible();
};

const openFromShell = async (page: Page, remote: Remote) => {
	await page.goto('/');
	await shellLink(page, remote.title).click();
	await expectList(page, remote);
};

test.use({ baseURL: 'http://localhost:5280' });

test.afterEach(({ browserErrors }) => {
	expect(browserErrors, 'browser errors').toEqual([]);
});

for (const remote of remotes) {
	const next = successors[remote.name];

	test.describe(`${remote.name} (${remote.framework})`, () => {
		test.beforeEach(({ deployed }) => void deployed);

		test('a shell link opens the list', async ({ page }) => {
			await page.goto('/');
			await expect(page.getByRole('heading', { level: 1, name: 'mfe-flow multi-framework' })).toBeVisible();
			await expect(heading(page, 'Accueil')).toBeVisible();

			await shellLink(page, remote.title).click();

			await expectList(page, remote);
			await expect(page.getByTestId(`${remote.name}-user`)).toContainText('Antsa');
			await expect(appOf(page, remote)).toContainText(remote.framework);
			await expect(counter(page, remote)).toHaveText('Compteur : 0');
		});

		test('a deep link renders the detail with its tab', async ({ page }) => {
			await page.goto(`/${remote.name}/2?tab=historique`);

			await expectDetail(page, remote, 2, 'historique');
			await expect(page.getByTestId(`${remote.name}-user`)).toContainText('Antsa');
		});

		test('an unknown route inside the remote shows Introuvable', async ({ page }) => {
			await page.goto(`/${remote.name}/unknown/route`);

			await expect(appOf(page, remote).getByRole('heading', { level: 2, name: 'Introuvable', exact: true })).toBeVisible();
		});

		test('internal links, back and forward move between pages without remounting', async ({ page }) => {
			await openFromShell(page, remote);
			await incrementCounter(page, remote);
			await markDocument(page);

			await appLink(page, remote, 'Élément 2').click();
			await expectDetail(page, remote, 2);
			await appLink(page, remote, 'Historique').click();
			await expectDetail(page, remote, 2, 'historique');
			await appLink(page, remote, 'Retour à la liste').click();
			await expectList(page, remote);

			await page.goBack();
			await expectDetail(page, remote, 2, 'historique');
			await page.goBack();
			await expectDetail(page, remote, 2);
			await page.goBack();
			await expectList(page, remote);
			await page.goForward();
			await expectDetail(page, remote, 2);

			await expect(counter(page, remote)).toHaveText('Compteur : 1');
			await expectSameDocument(page);
		});

		test('a shell shortcut updates the open remote without remounting', async ({ page }) => {
			await openFromShell(page, remote);
			await incrementCounter(page, remote);

			await page
				.getByRole('navigation', { name: 'Raccourcis' })
				.getByRole('button', { name: `${remote.title} 3`, exact: true })
				.click();

			await expectDetail(page, remote, 3);
			await expect(counter(page, remote)).toHaveText('Compteur : 1');
		});

		test('changing Utilisateur updates the remote without remounting', async ({ page }) => {
			await openFromShell(page, remote);
			await incrementCounter(page, remote);

			await page.getByLabel('Utilisateur').fill('Camille');

			await expect(page.getByTestId(`${remote.name}-user`)).toContainText('Camille');
			await expect(counter(page, remote)).toHaveText('Compteur : 1');
		});

		test('leaving the remote removes its element', async ({ page }) => {
			await openFromShell(page, remote);

			await shellLink(page, next.title).click();
			await expectList(page, next);
			await expect(appOf(page, remote)).toHaveCount(0);
			await shellLink(page, 'Accueil').click();

			await expect(heading(page, 'Accueil')).toBeVisible();
			await expect(mountedApps(page)).toHaveCount(0);
		});

		test(`ten quick alternations with ${next.name} leave exactly one app mounted`, async ({ page }) => {
			await openFromShell(page, remote);

			for (let turn = 0; turn < 10; turn += 1) {
				await shellLink(page, turn % 2 === 0 ? next.title : remote.title).click();
			}

			await expectList(page, remote);
			await expect(appOf(page, next)).toHaveCount(0);
			await shellLink(page, next.title).click();
			await expectList(page, next);
			await expect(appOf(page, remote)).toHaveCount(0);
		});
	});
}

test('plain links chain the four remotes without reload, then back and forward restore each one', async ({ page, deployed }) => {
	void deployed;
	const chain = [orders, stock, billing, team];
	await page.goto('/orders/2');
	await expectDetail(page, orders, 2);
	await markDocument(page);

	for (const [index, remote] of chain.slice(1).entries()) {
		const previous = chain[index] ?? orders;
		await appLink(page, previous, 'Voir dans le remote suivant').click();
		await expectDetail(page, remote, 2);
		await expect(appOf(page, previous)).toHaveCount(0);
	}
	for (const remote of chain.slice(0, -1).reverse()) {
		await page.goBack();
		await expectDetail(page, remote, 2);
	}
	for (const remote of chain.slice(1)) {
		await page.goForward();
		await expectDetail(page, remote, 2);
	}

	await appLink(page, team, 'Voir dans le remote suivant').click();
	await expectDetail(page, orders, 2);
	await expectSameDocument(page);
});

test('an unknown shell path shows Page introuvable', async ({ page, deployed }) => {
	void deployed;

	await page.goto('/nowhere');

	await expect(heading(page, 'Page introuvable')).toBeVisible();
	await expect(mountedApps(page)).toHaveCount(0);
});

test('the five dev servers together serve each remote with internal navigation', async ({ page, servers }) => {
	test.setTimeout(180_000);
	for (const remote of remotes) {
		await servers.dev(remote.app, `http://localhost:${remote.devPort}/mf-manifest.json`);
	}
	await servers.dev('shell', 'http://localhost:5270/', { MFE_LOCAL: 'orders,stock,billing,team' });
	await page.goto('http://localhost:5270/');

	for (const remote of remotes) {
		await test.step(remote.name, async () => {
			await shellLink(page, remote.title).click();
			await expect(heading(page, remote.title)).toBeVisible({ timeout: 30_000 });
			await appLink(page, remote, 'Élément 1').click();
			await expect(page).toHaveURL(`http://localhost:5270/${remote.name}/1`);
			await expect(heading(page, `${remote.title} 1`)).toBeVisible();
			await expect(mountedApps(page)).toHaveCount(1);
		});
	}
});

for (const remote of remotes) {
	test(`the ${remote.name} dev server alone serves a working app at its own root`, async ({ page, servers }) => {
		test.setTimeout(90_000);
		const root = `http://localhost:${remote.devPort}`;
		const list = () => expectStandalonePage(page, remote, `${root}/`, remote.title);
		const detail = (id: number, query = '') =>
			expectStandalonePage(page, remote, `${root}/${id}${query}`, `${remote.title} ${id}`);
		await servers.dev(remote.app, `${root}/mf-manifest.json`);

		await page.goto(`${root}/`);
		await expect(heading(page, remote.title)).toBeVisible({ timeout: 30_000 });
		await list();
		await expect(page.getByTestId(`${remote.name}-user`)).toContainText('Autonome');

		await appLink(page, remote, 'Élément 2').click();
		await detail(2);
		await appLink(page, remote, 'Historique').click();
		await detail(2, '?tab=historique');
		await page.goBack();
		await detail(2);
		await page.goBack();
		await list();

		await page.goto(`${root}/2?tab=historique`);
		await detail(2, '?tab=historique');
		await expect(page.getByTestId(`${remote.name}-tab`)).toHaveText('historique');
		await expect(page.getByTestId(`${remote.name}-user`)).toContainText('Autonome');
		await appLink(page, remote, 'Retour à la liste').click();
		await list();
		await page.goBack();
		await detail(2, '?tab=historique');
	});
}
