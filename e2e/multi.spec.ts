import type { Page } from '@playwright/test';
import { accounts, carts, products } from './support/fake-api.js';
import {
	appLink,
	appOf,
	billing,
	breadcrumbs,
	counter,
	expect,
	expectSameDocument,
	formattedPrice,
	heading,
	incrementCounter,
	markDocument,
	mountedApps,
	orders,
	quickLogin,
	remotes,
	settle,
	shellLink,
	stock,
	team,
	test,
} from './support/multi-fixtures.js';
import type { Remote, RemoteName } from './support/multi-fixtures.js';

const successors: Record<RemoteName, Remote> = { orders: stock, stock: billing, billing: team, team: orders };

const expectPath = (page: Page, path: string) =>
	expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === path);

const expectOnlyApp = async (page: Page, remote: Remote) => {
	await expect(mountedApps(page)).toHaveCount(1);
	await expect(appOf(page, remote)).toBeVisible();
};

const expectList = async (page: Page, remote: Remote) => {
	await expectPath(page, `/${remote.name}`);
	await expect(heading(page, remote.listTitle)).toBeVisible();
	await expectOnlyApp(page, remote);
	for (const id of [1, 2, 3]) {
		await expect(appLink(page, remote, remote.itemLink(id))).toBeVisible();
	}
};

const expectCurrentTab = async (page: Page, remote: Remote, tab: string) => {
	const tabs = appOf(page, remote).getByRole('navigation', { name: 'Onglets' });
	await expect(tabs.getByRole('link', { name: tab, exact: true })).toHaveAttribute('aria-current', 'page');
	await expect(tabs.locator('[aria-current="page"]')).toHaveCount(1);
};

const expectItem = async (page: Page, remote: Remote, id: number, tab = remote.firstTab) => {
	const suffix = tab === remote.firstTab ? remote.itemPath(id) : remote.secondTabPath(id);
	await expectPath(page, `/${remote.name}${suffix}`);
	await expect(heading(page, remote.itemTitle(id))).toBeVisible();
	await expectCurrentTab(page, remote, tab);
	await expectOnlyApp(page, remote);
};

const openFromShell = async (page: Page, remote: Remote) => {
	await shellLink(page, remote.title).click();
	await expectList(page, remote);
};

const expectNotFound = async (page: Page, remote: Remote) => {
	await expect(appOf(page, remote).getByRole('heading', { level: 2, name: 'Introuvable', exact: true })).toBeVisible();
};

test.use({ baseURL: 'http://localhost:5280' });

for (const remote of remotes) {
	const next = successors[remote.name];

	test.describe(`${remote.name} (${remote.framework})`, () => {
		test.beforeEach(({ deployed }) => void deployed);

		test('a shell link opens the list', async ({ page, signIn }) => {
			await signIn('admin');
			await expect(page.getByRole('heading', { level: 1, name: 'frontweave multi-framework' })).toBeVisible();
			await expect(heading(page, 'Accueil')).toBeVisible();

			await openFromShell(page, remote);

			await expect(page.getByTestId(`${remote.name}-user`)).toContainText(accounts.admin.firstName);
			await expect(appOf(page, remote)).toContainText(`Framework : ${remote.framework}`);
			await expect(counter(page, remote)).toHaveText('Compteur : 0');
		});

		test('a deep link renders the nested page with its tab', async ({ page, signIn }) => {
			await signIn('admin');

			await page.goto(`/${remote.name}${remote.secondTabPath(2)}`);

			await expectItem(page, remote, 2, remote.secondTab);
			await expect(page.getByTestId(`${remote.name}-user`)).toContainText(accounts.admin.firstName);
		});

		test('an unknown route inside the remote shows Introuvable', async ({ page, signIn }) => {
			await signIn('admin', `/${remote.name}/unknown/route`);

			await expectNotFound(page, remote);
		});

		test('internal links, back and forward move between pages without remounting', async ({ page, signIn }) => {
			await signIn('admin');
			await openFromShell(page, remote);
			await incrementCounter(page, remote);
			await markDocument(page);

			await appLink(page, remote, remote.itemLink(2)).click();
			await expectItem(page, remote, 2);
			await appLink(page, remote, remote.secondTab).click();
			await expectItem(page, remote, 2, remote.secondTab);
			await appLink(page, remote, remote.backLink).click();
			await expectList(page, remote);

			await page.goBack();
			await expectItem(page, remote, 2, remote.secondTab);
			await page.goBack();
			await expectItem(page, remote, 2);
			await page.goBack();
			await expectList(page, remote);
			await page.goForward();
			await expectItem(page, remote, 2);

			await expect(counter(page, remote)).toHaveText('Compteur : 1');
			await expectSameDocument(page);
		});

		test('leaving the remote removes its element', async ({ page, signIn }) => {
			await signIn('admin');
			await openFromShell(page, remote);

			await openFromShell(page, next);
			await expect(appOf(page, remote)).toHaveCount(0);
			await shellLink(page, 'Accueil').click();

			await expect(heading(page, 'Accueil')).toBeVisible();
			await expect(mountedApps(page)).toHaveCount(0);
		});

		test(`ten quick alternations with ${next.name} leave exactly one app mounted`, async ({ page, signIn }) => {
			await signIn('admin');
			await openFromShell(page, remote);

			for (let turn = 0; turn < 10; turn += 1) {
				await shellLink(page, turn % 2 === 0 ? next.title : remote.title).click();
			}

			await expectList(page, remote);
			await expect(appOf(page, next)).toHaveCount(0);
			await openFromShell(page, next);
			await expect(appOf(page, remote)).toHaveCount(0);
		});

		test('switching tabs does not refetch the item', async ({ page, api, signIn }) => {
			await signIn('admin');
			await openFromShell(page, remote);
			await appLink(page, remote, remote.itemLink(2)).click();
			await expectItem(page, remote, 2);

			await appLink(page, remote, remote.secondTab).click();
			await expectItem(page, remote, 2, remote.secondTab);
			await appLink(page, remote, remote.firstTab).click();
			await expectItem(page, remote, 2);
			await settle(page);

			expect(api.count(remote.itemData(2))).toBe(1);
		});

		for (const id of ['999', 'abc']) {
			test(`the id ${id} shows Introuvable`, async ({ page, browserErrors, signIn }) => {
				browserErrors.allowStatus(404);

				await signIn('admin', `/${remote.name}/${id}`);

				await expectNotFound(page, remote);
			});
		}

		test('a failed load shows an error and Réessayer loads the page', async ({ page, api, browserErrors, signIn }) => {
			browserErrors.allowStatus(500);
			api.failOnce(remote.itemData(2), 500);
			await signIn('admin', `/${remote.name}${remote.itemPath(2)}`);
			await expect(appOf(page, remote).getByRole('alert')).toContainText('Erreur de chargement');

			await appOf(page, remote).getByRole('button', { name: 'Réessayer', exact: true }).click();

			await expectItem(page, remote, 2);
			await expect(appOf(page, remote).getByRole('alert')).toHaveCount(0);
		});

		test('a slow answer for a previous id never replaces the current page', async ({ page, api, signIn }) => {
			await signIn('admin');
			await openFromShell(page, remote);
			await appLink(page, remote, remote.itemLink(2)).click();
			await expectItem(page, remote, 2);
			await appLink(page, remote, remote.backLink).click();
			await expectList(page, remote);
			const slow = api.hold(remote.itemData(1));
			await appLink(page, remote, remote.itemLink(1)).click();
			await expect(appOf(page, remote).getByRole('status')).toHaveText('Chargement');

			await page.evaluate(() => history.go(-2));
			await expectItem(page, remote, 2);
			await slow.release();
			await settle(page);

			await expectItem(page, remote, 2);
			await expect(heading(page, remote.itemTitle(1))).toHaveCount(0);
		});

		test('changing the currency updates the remote without remounting or refetching', async ({ page, api, signIn }) => {
			const priced: Record<RemoteName, { path: string; dollars: number | undefined }> = {
				orders: { path: '', dollars: carts[0]?.total },
				stock: { path: '/2', dollars: products[1]?.price },
				billing: { path: '/2/payment', dollars: carts[1]?.discountedTotal },
				team: { path: '', dollars: undefined },
			};
			const { path, dollars } = priced[remote.name];
			await signIn('admin', `/${remote.name}${path}`);
			await incrementCounter(page, remote);
			if (dollars !== undefined) {
				await expect(appOf(page, remote)).toContainText(await formattedPrice(page, dollars, 'EUR'));
			}
			const root = await appOf(page, remote).elementHandle();
			const requestCount = api.requests.length;

			await page.getByLabel('Devise').selectOption('USD');

			if (dollars !== undefined) {
				await expect(appOf(page, remote)).toContainText(await formattedPrice(page, dollars, 'USD'));
			}
			await settle(page);
			await expect(counter(page, remote)).toHaveText('Compteur : 1');
			expect(await root?.evaluate((element) => element.isConnected)).toBe(true);
			expect(api.requests).toHaveLength(requestCount);
		});
	});
}

test.describe('nested pages', () => {
	test.beforeEach(({ deployed }) => void deployed);

	test('orders goes three levels deep with breadcrumbs and links back', async ({ page, signIn }) => {
		const line = carts[0]?.products[1];
		await signIn('admin');
		await openFromShell(page, orders);
		await appLink(page, orders, 'Commande 1').click();
		await appLink(page, orders, 'Produit 2').click();

		await expectPath(page, '/orders/1/products/2');
		await expect(heading(page, 'Produit 2')).toBeVisible();
		await expect(page.getByTestId('order-quantity')).toContainText(String(line?.quantity));
		await expect(appLink(page, orders, 'Voir en stock')).toHaveAttribute('href', '/stock/2');
		await expect(breadcrumbs(page).getByRole('link', { name: 'Commandes', exact: true })).toHaveAttribute('href', '/orders');
		await expect(breadcrumbs(page).getByRole('link', { name: 'Commande 1', exact: true })).toHaveAttribute('href', '/orders/1');
		await expect(breadcrumbs(page)).toContainText('Produit 2');

		await appLink(page, orders, 'Retour à la commande').click();
		await expectItem(page, orders, 1);
		await shellLink(page, 'Accueil').click();
		await expect(heading(page, 'Accueil')).toBeVisible();
		await expect(breadcrumbs(page).getByText('Commande 1')).toHaveCount(0);
	});

	test('orders deep link to a product renders the third level', async ({ page, signIn }) => {
		await signIn('admin', '/orders/1/products/2');

		await expect(heading(page, 'Commande 1')).toBeVisible();
		await expect(heading(page, 'Produit 2')).toBeVisible();
	});

	test('orders shows Introuvable for a product that is not in the cart', async ({ page, signIn }) => {
		await signIn('admin', '/orders/1/products/9');

		await expectNotFound(page, orders);
	});

	test('orders customer tab shows the member and links to the team file', async ({ page, signIn }) => {
		await signIn('admin', '/orders/2/customer');

		await expect(appOf(page, orders)).toContainText('Prénom2');
		await expect(appOf(page, orders)).toContainText('membre2@example.test');
		await expect(appLink(page, orders, 'Voir la fiche équipe')).toHaveAttribute('href', '/team/2');
	});

	test('stock navigates from a product to its category and shows its reviews', async ({ page, signIn }) => {
		await signIn('admin', '/stock/1');
		await expect(page.getByTestId('stock-quantity')).toContainText('101');

		await appLink(page, stock, 'beauty').click();

		await expectPath(page, '/stock/category/beauty');
		await expect(heading(page, 'Catégorie beauty')).toBeVisible();
		await expect(appLink(page, stock, 'Produit 3')).toBeVisible();
		await expect(appLink(page, stock, 'Produit 2')).toHaveCount(0);
		await appLink(page, stock, 'Produit 3').click();
		await appLink(page, stock, 'Avis').click();
		await expect(appOf(page, stock)).toContainText('Avis A du produit 3');
		await expect(appOf(page, stock)).toContainText('Avis B du produit 3');
	});

	test('billing shows the lines and the payment amounts', async ({ page, signIn }) => {
		const cart = carts[1];
		await signIn('admin', '/billing/2/lines');
		await expect(appOf(page, billing).getByRole('table')).toContainText('Produit 2');

		await appLink(page, billing, 'Paiement').click();

		await expect(page.getByTestId('billing-discount')).toContainText(
			await formattedPrice(page, (cart?.total ?? 0) - (cart?.discountedTotal ?? 0), 'EUR'),
		);
		await expect(page.getByTestId('billing-due')).toContainText(await formattedPrice(page, cart?.discountedTotal ?? 0, 'EUR'));
		await expect(appLink(page, billing, 'Voir la commande')).toHaveAttribute('href', '/orders/2');
	});

	test('billing redirects an invoice to its lines and a single Back returns to the list', async ({ page, signIn }) => {
		await signIn('admin');
		await openFromShell(page, billing);
		await appLink(page, billing, 'Facture 2').click();
		await expectItem(page, billing, 2);

		await page.goBack();

		await expectList(page, billing);
	});

	test('billing deep link to an invoice is redirected to its lines', async ({ page, signIn }) => {
		await signIn('admin', '/billing/2');

		await expectItem(page, billing, 2);
	});

	test('team lists the orders of a member', async ({ page, signIn }) => {
		await signIn('admin', '/team/2/orders');

		await expect(appLink(page, team, 'Commande 2')).toHaveAttribute('href', '/orders/2');
		await expect(appLink(page, team, 'Commande 22')).toHaveAttribute('href', '/orders/22');
		await expect(appLink(page, team, 'Commande 1')).toHaveCount(0);
	});

	test('team shows Aucune commande for a member without orders', async ({ page, signIn }) => {
		await signIn('admin', '/team/25/orders');

		await expect(appOf(page, team)).toContainText('Aucune commande');
	});

	test('team edit form saves, confirms and replaces the edit page in history', async ({ page, api, signIn }) => {
		await signIn('admin');
		await openFromShell(page, team);
		await appLink(page, team, 'Prénom2 Nom2').click();
		await appLink(page, team, 'Modifier').click();
		await expectPath(page, '/team/2/edit');
		await expect(heading(page, 'Modifier Prénom2 Nom2')).toBeVisible();
		await expect(page.getByLabel('Prénom')).toHaveValue('Prénom2');
		await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Nom2');
		await expect(page.getByLabel('E-mail')).toHaveValue('membre2@example.test');
		await page.getByLabel('Prénom').fill('Camille');
		const saving = api.hold('/auth/users/2', 'PUT');
		const submit = page.getByRole('button', { name: 'Enregistrer', exact: true });

		await submit.click();
		await expect(submit).toBeDisabled();
		await saving.release();

		await expectPath(page, '/team/2');
		await expect(appOf(page, team).getByRole('status')).toHaveText('Modifications enregistrées');
		await expect(heading(page, 'Camille Nom2')).toBeVisible();
		expect(api.requests.filter((request) => request.method === 'PUT').map((request) => request.body)).toEqual([
			{ firstName: 'Camille', lastName: 'Nom2', email: 'membre2@example.test' },
		]);
		await page.goBack();
		await expectPath(page, '/team/2');
	});

	for (const [link, expected] of [
		['Équipe', '/team'],
		['Stock', '/stock'],
	] as const) {
		test(`leaving the edit form for ${link} while it saves never brings the user back`, async ({ page, api, signIn }) => {
			await signIn('admin', '/team/2/edit');
			const saving = api.hold('/auth/users/2', 'PUT');
			await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
			await shellLink(page, link).click();
			await expectPath(page, expected);

			await saving.release();
			await settle(page);

			await expectPath(page, expected);
		});
	}

	test('team edit form does not send with an empty required field', async ({ page, api, signIn }) => {
		await signIn('admin', '/team/2/edit');
		await page.getByLabel('Nom', { exact: true }).fill('');

		await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
		await settle(page);

		await expectPath(page, '/team/2/edit');
		expect(api.count('/auth/users/2', 'PUT')).toBe(0);
	});
});

test.describe('pagination and search', () => {
	test.beforeEach(({ deployed }) => void deployed);

	for (const remote of [orders, team]) {
		test(`${remote.name} paginates by ten and follows back and forward`, async ({ page, signIn }) => {
			const previous = () => appLink(page, remote, 'Page précédente');
			const following = () => appLink(page, remote, 'Page suivante');
			const expectPage = async (first: number, last: number) => {
				await expect(appLink(page, remote, remote.itemLink(first))).toBeVisible();
				await expect(appLink(page, remote, remote.itemLink(last))).toBeVisible();
				await expect(appLink(page, remote, remote.itemLink(first === 1 ? 11 : first - 1))).toHaveCount(0);
			};
			await signIn('admin', `/${remote.name}`);
			await expectPage(1, 10);
			await expect(previous()).toHaveCount(0);

			await following().click();
			await expectPath(page, `/${remote.name}?page=2`);
			await expectPage(11, 20);
			await following().click();
			await expectPath(page, `/${remote.name}?page=3`);
			await expectPage(21, 25);
			await expect(following()).toHaveCount(0);
			await page.goBack();
			await expectPage(11, 20);
			await page.goBack();
			await expectPage(1, 10);
			await page.goForward();
			await expectPage(11, 20);
			await previous().click();
			await expectPage(1, 10);
		});
	}

	test('stock search is driven by the URL and follows back and forward', async ({ page, signIn }) => {
		const input = () => page.getByLabel('Rechercher');
		const submit = async (term: string) => {
			await input().fill(term);
			await appOf(page, stock).getByRole('button', { name: 'Rechercher', exact: true }).click();
		};
		const expectResults = async (term: string, shown: string, hidden: string) => {
			await expect(page).toHaveURL((url) => (url.searchParams.get('q') ?? '') === term);
			await expect(input()).toHaveValue(term);
			await expect(appLink(page, stock, shown)).toBeVisible();
			await expect(appLink(page, stock, hidden)).toHaveCount(0);
		};
		await signIn('admin', '/stock');
		await expectResults('', 'Produit 12', 'Produit 13');

		await submit('Produit 1');
		await expectResults('Produit 1', 'Produit 19', 'Produit 2');
		await submit('Produit 2');
		await expectResults('Produit 2', 'Produit 25', 'Produit 19');
		await page.goBack();
		await expectResults('Produit 1', 'Produit 19', 'Produit 2');
		await page.goBack();
		await expectResults('', 'Produit 12', 'Produit 13');
		await page.goForward();
		await expectResults('Produit 1', 'Produit 19', 'Produit 2');
		await page.reload();
		await expectResults('Produit 1', 'Produit 19', 'Produit 2');
	});
});

test('plain links chain the four remotes without reload, then back and forward restore each one', async ({ page, deployed, signIn }) => {
	void deployed;
	const steps = [
		{ remote: billing, path: '/billing/2/lines', title: 'Facture 2', link: 'Voir la commande' },
		{ remote: orders, path: '/orders/2', title: 'Commande 2', link: 'Client' },
		{ remote: orders, path: '/orders/2/customer', title: 'Commande 2', link: 'Voir la fiche équipe' },
		{ remote: team, path: '/team/2', title: 'Prénom2 Nom2', link: 'Commandes' },
		{ remote: team, path: '/team/2/orders', title: 'Prénom2 Nom2', link: 'Commande 2' },
		{ remote: orders, path: '/orders/2', title: 'Commande 2', link: 'Produit 2' },
		{ remote: orders, path: '/orders/2/products/2', title: 'Produit 2', link: 'Voir en stock' },
		{ remote: stock, path: '/stock/2', title: 'Produit 2', link: undefined },
	];
	const expectStep = async (step: (typeof steps)[number]) => {
		await expectPath(page, step.path);
		await expect(heading(page, step.title)).toBeVisible();
		await expectOnlyApp(page, step.remote);
	};
	await signIn('admin', '/billing/2/lines');
	await markDocument(page);

	for (const step of steps) {
		await expectStep(step);
		if (step.link) {
			await appLink(page, step.remote, step.link).click();
		}
	}
	for (const step of steps.slice(0, -1).reverse()) {
		await page.goBack();
		await expectStep(step);
	}
	for (const step of steps.slice(1)) {
		await page.goForward();
		await expectStep(step);
	}
	await expectSameDocument(page);
});

test('an unknown shell path shows Page introuvable', async ({ page, deployed, signIn }) => {
	void deployed;

	await signIn('admin', '/nowhere');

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
	await quickLogin(page, 'admin');

	for (const remote of remotes) {
		await test.step(remote.name, async () => {
			await shellLink(page, remote.title).click();
			await expect(heading(page, remote.listTitle)).toBeVisible({ timeout: 30_000 });
			await appLink(page, remote, remote.itemLink(1)).click();
			await expect(page).toHaveURL(`http://localhost:5270/${remote.name}${remote.itemPath(1)}`);
			await expect(heading(page, remote.itemTitle(1))).toBeVisible();
			await expect(mountedApps(page)).toHaveCount(1);
			await expect(heading(page, remote.itemTitle(1))).toHaveCSS('color', remote.color);
		});
	}
});

for (const remote of remotes) {
	test(`the ${remote.name} dev server alone serves a working app at its own root`, async ({ page, servers }) => {
		test.setTimeout(90_000);
		const root = `http://localhost:${remote.devPort}`;
		const expectStandalone = async (path: string, title: string) => {
			await expect(page).toHaveURL(`${root}${path}`);
			await expect(heading(page, title)).toBeVisible();
			await expectOnlyApp(page, remote);
		};
		const list = () => expectStandalone('/', remote.listTitle);
		const item = () => expectStandalone(remote.itemPath(2), remote.itemTitle(2));
		const tab = () => expectStandalone(remote.secondTabPath(2), remote.itemTitle(2));
		await servers.dev(remote.app, `${root}/mf-manifest.json`);

		await page.goto(`${root}/`);
		await expect(heading(page, remote.listTitle)).toBeVisible({ timeout: 30_000 });
		await list();
		await expect(page.getByTestId(`${remote.name}-user`)).toContainText(accounts.admin.firstName);

		await appLink(page, remote, remote.itemLink(2)).click();
		await item();
		await appLink(page, remote, remote.secondTab).click();
		await tab();
		await page.goBack();
		await item();
		await page.goBack();
		await list();

		await page.goto(`${root}${remote.secondTabPath(2)}`);
		await tab();
		await page.reload();
		await tab();
		await expectCurrentTab(page, remote, remote.secondTab);
		await appLink(page, remote, remote.backLink).click();
		await list();
		await page.goBack();
		await tab();
	});
}
