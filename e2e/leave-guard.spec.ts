import type { Page } from '@playwright/test';
import {
	appLink,
	appOf,
	billing,
	expect,
	heading,
	orders,
	shellLink,
	stock,
	team,
	test,
} from './support/multi-fixtures.js';
import type { Remote } from './support/multi-fixtures.js';

type Destination = { path: string; title: string };

type Scenario = {
	remote: Remote;
	open(page: Page): Promise<void>;
	form: Destination;
	field: string;
	internal: { click(page: Page): Promise<void> } & Destination;
	back: Destination;
	save(page: Page): Promise<void>;
};

const openNote = async (page: Page, remote: Remote, tab: string) => {
	await shellLink(page, remote.title).click();
	await appLink(page, remote, remote.itemLink(2)).click();
	await expect(heading(page, remote.itemTitle(2))).toBeVisible();
	await appLink(page, remote, tab).click();
};

const saveNote = async (page: Page) => {
	await page.getByRole('button', { name: 'Enregistrer la note', exact: true }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Note enregistrée' })).toBeVisible();
};

const tabScenario = (remote: Remote, formTab: string, formPath: string, tab: string, path: string): Scenario => ({
	remote,
	open: (page) => openNote(page, remote, formTab),
	form: { path: formPath, title: remote.itemTitle(2) },
	field: 'Note',
	internal: { click: (page) => appLink(page, remote, tab).click(), path, title: remote.itemTitle(2) },
	back: { path, title: remote.itemTitle(2) },
	save: saveNote,
});

const scenarios: Scenario[] = [
	tabScenario(orders, 'Client', '/orders/2/customer', 'Articles', '/orders/2'),
	tabScenario(stock, 'Avis', '/stock/2/reviews', 'Fiche', '/stock/2'),
	tabScenario(billing, 'Paiement', '/billing/2/payment', 'Lignes', '/billing/2/lines'),
	{
		remote: team,
		open: async (page) => {
			await shellLink(page, team.title).click();
			await appLink(page, team, team.itemLink(2)).click();
			await appLink(page, team, 'Modifier').click();
		},
		form: { path: '/team/2/edit', title: 'Modifier Prénom2 Nom2' },
		field: 'Prénom',
		internal: { click: (page) => shellLink(page, team.title).click(), path: '/team', title: team.listTitle },
		back: { path: '/team/2', title: 'Prénom2 Nom2' },
		save: async (page) => {
			await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
			await expect(page).toHaveURL('/team/2');
		},
	},
];

const leaveDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Modifications non enregistrées', exact: true });

const expectAt = async (page: Page, { path, title }: Destination) => {
	await expect(page).toHaveURL(path);
	await expect(heading(page, title)).toBeVisible();
};

const edit = async (page: Page, scenario: Scenario) => {
	await scenario.open(page);
	await expectAt(page, scenario.form);
	const field = page.getByLabel(scenario.field, { exact: true });
	await field.fill('Brouillon');
	return field;
};

test.use({ baseURL: 'http://localhost:5280' });

for (const scenario of scenarios) {
	const { remote } = scenario;
	const exits: (Destination & { name: string; go(page: Page): Promise<unknown> })[] = [
		{ name: 'a menu link', go: (page) => shellLink(page, 'Accueil').click(), path: '/', title: 'Accueil' },
		{ name: 'an internal tab or link', go: scenario.internal.click, path: scenario.internal.path, title: scenario.internal.title },
		{ name: 'the browser Back button', go: (page) => page.goBack(), ...scenario.back },
	];

	test.describe(`unsaved changes in ${remote.name} (${remote.framework})`, () => {
		test.beforeEach(async ({ deployed, signIn }) => {
			void deployed;
			await signIn('admin');
		});

		for (const exit of exits) {
			test(`${exit.name} asks, Rester keeps the text and Quitter leaves`, async ({ page }) => {
				const field = await edit(page, scenario);

				await exit.go(page);
				await expect(leaveDialog(page)).toContainText('Vous avez des modifications non enregistrées.');
				await leaveDialog(page).getByRole('button', { name: 'Rester', exact: true }).click();

				await expect(leaveDialog(page)).toHaveCount(0);
				await expectAt(page, scenario.form);
				await expect(field).toHaveValue('Brouillon');

				await exit.go(page);
				await leaveDialog(page).getByRole('button', { name: 'Quitter sans enregistrer', exact: true }).click();

				await expectAt(page, exit);
				await expect(leaveDialog(page)).toHaveCount(0);
				await expect(appOf(page, remote)).toHaveCount(exit.path === '/' ? 0 : 1);
			});
		}

		test('leaving after saving never asks', async ({ page }) => {
			await edit(page, scenario);
			await scenario.save(page);

			await shellLink(page, 'Accueil').click();

			await expectAt(page, { path: '/', title: 'Accueil' });
			await expect(leaveDialog(page)).toHaveCount(0);
		});
	});
}
