import type { Locator, Page } from '@playwright/test';
import {
	appLink,
	appOf,
	counter,
	expect,
	heading,
	orders,
	shellLink,
	stock,
	team,
	test,
} from './support/multi-fixtures.js';

const drawer = (page: Page) => page.getByRole('dialog', { name: 'Aperçu', exact: true, includeHidden: true });

const openDrawer = async (page: Page, button: string) => {
	await page.getByRole('button', { name: button, exact: true }).click();
	await expect(drawer(page)).toBeVisible();
};

const serviceField = (page: Page) => drawer(page).getByRole('combobox', { name: 'Service', includeHidden: true });

const option = (page: Page, name: string) => page.getByRole('option', { name, exact: true });

const openOrderNote = async (page: Page) => {
	await openDrawer(page, 'Aperçu de la commande 1');
	await appLink(page, orders, 'Client').click();
	await drawer(page).getByLabel('Note', { exact: true }).fill('Brouillon');
};

const expectUsableBody = async (page: Page) => {
	await expect(page.locator('body')).toHaveCSS('pointer-events', 'auto');
};

const isTopmost = (element: Locator) =>
	element.evaluate((node) => {
		const box = node.getBoundingClientRect();
		return node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
	});

const background = (element: Locator) => element.evaluate((node) => getComputedStyle(node).backgroundColor);

test.use({ baseURL: 'http://localhost:5280' });

test.describe('popups of remote apps', () => {
	test.beforeEach(async ({ deployed, signIn }) => {
		void deployed;
		await signIn('admin');
	});

	test('choosing a service inside the drawer changes the value and keeps the drawer open', async ({ page }) => {
		await openDrawer(page, 'Modifier un membre');
		await expect(serviceField(page)).toHaveText('Ventes');

		await serviceField(page).click();
		await option(page, 'Support').click();

		await expect(option(page, 'Support')).toHaveCount(0);
		await expect(serviceField(page)).toHaveText('Support');
		await expect(drawer(page)).toBeVisible();
	});

	test('Escape closes the list first and then the drawer, leaving the page usable', async ({ page }) => {
		await openDrawer(page, 'Modifier un membre');
		await serviceField(page).click();
		await expect(option(page, 'Support')).toBeVisible();

		await page.keyboard.press('Escape');

		await expect(option(page, 'Support')).toHaveCount(0);
		await expect(drawer(page)).toBeVisible();

		await page.keyboard.press('Escape');

		await expect(drawer(page)).toHaveCount(0);
		await expectUsableBody(page);
		await expect(page.locator('[data-mfe-portal]')).toHaveCount(0);
		await openDrawer(page, 'Aperçu du stock');
	});

	test('the order filter dialog opens over the drawer and closes alone', async ({ page }) => {
		await openDrawer(page, 'Aperçu de la commande 1');
		const filter = page.getByRole('dialog', { name: 'Filtrer les articles', exact: true });

		await drawer(page).getByRole('button', { name: 'Filtrer', exact: true }).click();
		await filter.getByRole('combobox').click();
		await option(page, 'Prix').click();

		await expect(filter.getByRole('combobox')).toHaveText('Prix');
		await expect(filter).toBeVisible();
		await expect(drawer(page)).toBeVisible();

		await filter.getByRole('button', { name: 'Fermer', exact: true }).click();

		await expect(filter).toHaveCount(0);
		await expect(drawer(page)).toBeVisible();
	});

	test('the unsaved changes alert opens above the drawer, traps focus and Escape closes only it', async ({ page }) => {
		await openOrderNote(page);
		const alert = page.getByRole('alertdialog', { name: 'Modifications non enregistrées', exact: true });

		await appLink(page, orders, 'Articles').click();

		await expect(alert).toBeInViewport();
		await expect.poll(() => isTopmost(alert)).toBe(true);
		const focusIsInside = () => alert.evaluate((node) => node.contains(document.activeElement));
		await expect.poll(focusIsInside).toBe(true);
		for (let press = 0; press < 4; press += 1) {
			await page.keyboard.press('Tab');
			expect(await focusIsInside()).toBe(true);
		}

		await page.keyboard.press('Escape');

		await expect(alert).toHaveCount(0);
		await expect(drawer(page)).toBeVisible();
		await expect(drawer(page).getByLabel('Note', { exact: true })).toHaveValue('Brouillon');
	});

	test('the browser Back button removes the quick view of a member and leaves the page usable', async ({ page }) => {
		await shellLink(page, team.title).click();
		await appLink(page, team, team.itemLink(3)).click();
		await expect(page).toHaveURL('/team/3');
		const quickView = page.getByRole('dialog', { name: 'Fiche rapide', exact: true });
		await appOf(page, team).getByRole('button', { name: 'Aperçu rapide', exact: true }).click();
		await expect(quickView).toBeVisible();

		await page.goBack();

		await expect(page).toHaveURL('/team');
		await expect(quickView).toHaveCount(0);
		await expectUsableBody(page);
		await shellLink(page, 'Accueil').click();
		await expect(heading(page, 'Accueil')).toBeVisible();
	});

	test('saving a note shows the shell toast and keeps the drawer open', async ({ page }) => {
		await openOrderNote(page);

		await drawer(page).getByRole('button', { name: 'Enregistrer la note', exact: true }).click();

		const toasts = page.getByRole('region', { name: /^Notifications/, includeHidden: true });
		await expect(toasts.getByText('Note enregistrée', { exact: true })).toBeVisible();
		await expect(drawer(page)).toBeVisible();
	});

	test('the dark rose theme survives a reload and changes the primary color in stock', async ({ page }) => {
		const html = page.locator('html');
		await page.getByRole('button', { name: 'Thème sombre', exact: true }).click();
		await shellLink(page, stock.title).click();
		await expect(heading(page, stock.listTitle)).toBeVisible();
		const primary = counter(page, stock);
		await page.mouse.move(0, 0);
		const neutral = await background(primary);

		await page.getByRole('button', { name: 'Style', exact: true }).click();
		await page.getByRole('menuitemradio', { name: 'Rose', exact: true }).click();

		await expect(html).toHaveAttribute('data-theme', 'dark');
		await expect(html).toHaveAttribute('data-accent', 'rose');
		await expect(primary).not.toHaveCSS('background-color', neutral);
		const rose = await background(primary);

		await page.reload();

		await expect(html).toHaveAttribute('data-theme', 'dark');
		await expect(html).toHaveAttribute('data-accent', 'rose');
		await expect(primary).toHaveCSS('background-color', rose);
	});
});
