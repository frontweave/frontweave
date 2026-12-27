import type { Page } from '@playwright/test';
import {
	appLink,
	appOf,
	billing,
	breadcrumbs,
	expect,
	heading,
	mountedApps,
	orders,
	settle,
	shellLink,
	stock,
	test,
} from './support/multi-fixtures.js';
import type { Remote } from './support/multi-fixtures.js';

const previews: { remote: Remote; button: string; title: string; link: string; next: string }[] = [
	{ remote: stock, button: 'Aperçu du stock', title: stock.listTitle, link: 'Produit 2', next: 'Produit 2' },
	{ remote: orders, button: 'Aperçu de la commande 1', title: 'Commande 1', link: orders.backLink, next: orders.listTitle },
];

const preview = (page: Page) => page.getByRole('dialog', { name: 'Aperçu', exact: true });

const openPreview = (page: Page, button: string) => page.getByRole('button', { name: button, exact: true }).click();

const closePreview = (page: Page) => preview(page).getByRole('button', { name: 'Fermer', exact: true }).click();

const openInvoice = (page: Page) => page.getByRole('button', { name: 'Ouvrir la facture', exact: true });

const expectInvoice = async (page: Page) => {
	await expect(page).toHaveURL('/billing/1/lines');
	await expect(heading(page, billing.itemTitle(1))).toBeVisible();
	await expect(mountedApps(page)).toHaveCount(1);
};

test.use({ baseURL: 'http://localhost:5280' });

test.describe('home previews', () => {
	test.beforeEach(async ({ deployed, signIn }) => {
		void deployed;
		await signIn('admin');
	});

	test('load nothing before a click', async ({ page, api }) => {
		await expect(heading(page, 'Accueil')).toBeVisible();
		await settle(page);

		await expect(mountedApps(page)).toHaveCount(0);
		await expect(preview(page)).toHaveCount(0);
		expect(api.count('/auth/products') + api.count('/auth/carts/1')).toBe(0);
	});

	for (const { remote, button, title, link, next } of previews) {
		test(`the ${remote.name} preview navigates without changing URL or breadcrumbs and closes`, async ({ page }) => {
			await expect(heading(page, 'Accueil')).toBeVisible();
			const trail = await breadcrumbs(page).allInnerTexts();

			await openPreview(page, button);
			await expect(preview(page).getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible();
			await appLink(page, remote, link).click();

			await expect(preview(page).getByRole('heading', { level: 2, name: next, exact: true })).toBeVisible();
			await expect(page).toHaveURL('/');
			await closePreview(page);
			await expect(preview(page)).toHaveCount(0);
			expect(await breadcrumbs(page).allInnerTexts()).toEqual(trail);
			await expect(appOf(page, remote)).toHaveCount(0);
		});
	}

	test('opening another preview after closing the first shows only the second', async ({ page }) => {
		await openPreview(page, 'Aperçu du stock');
		await expect(appOf(page, stock)).toBeVisible();

		await closePreview(page);
		await openPreview(page, 'Aperçu de la commande 1');

		await expect(appOf(page, orders)).toBeVisible();
		await expect(appOf(page, stock)).toHaveCount(0);
		await expect(preview(page)).toHaveCount(1);
	});

	test('the browser Back button is not consumed by navigation inside a preview', async ({ page }) => {
		await shellLink(page, stock.title).click();
		await expect(heading(page, stock.listTitle)).toBeVisible();
		await shellLink(page, 'Accueil').click();
		await openPreview(page, 'Aperçu du stock');
		await appLink(page, stock, 'Produit 2').click();
		await expect(heading(page, 'Produit 2')).toBeVisible();

		await page.goBack();

		await expect(page).toHaveURL('/stock');
	});

	test('Ouvrir la facture from the order preview opens invoice 1', async ({ page }) => {
		await openPreview(page, 'Aperçu de la commande 1');

		await openInvoice(page).click();

		await expectInvoice(page);
	});

	test('a dirty form in a preview blocks leaving the page', async ({ page }) => {
		await shellLink(page, stock.title).click();
		await expect(heading(page, stock.listTitle)).toBeVisible();
		await shellLink(page, 'Accueil').click();
		await openPreview(page, 'Aperçu de la commande 1');
		await appLink(page, orders, 'Client').click();
		const note = page.getByLabel('Note', { exact: true });
		await note.fill('Brouillon');
		const dialog = page.getByRole('alertdialog', { name: 'Modifications non enregistrées', exact: true });

		await page.goBack();
		await dialog.getByRole('button', { name: 'Rester', exact: true }).click();

		await expect(page).toHaveURL('/');
		await expect(note).toHaveValue('Brouillon');
		await page.goBack();
		await dialog.getByRole('button', { name: 'Quitter sans enregistrer', exact: true }).click();
		await expect(page).toHaveURL('/stock');
		await expect(heading(page, stock.listTitle)).toBeVisible();
	});
});

test('Ouvrir la facture from the order page opens invoice 1', async ({ page, deployed, signIn }) => {
	void deployed;
	await signIn('admin', '/orders/1');

	await openInvoice(page).click();

	await expectInvoice(page);
});

test('a user without billing access has no Ouvrir la facture button', async ({ page, deployed, signIn }) => {
	void deployed;

	await signIn('user', '/orders/1');

	await expect(heading(page, 'Commande 1')).toBeVisible();
	await expect(openInvoice(page)).toHaveCount(0);
});
