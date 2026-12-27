import type { Locator, Page } from '@playwright/test';
import {
	appOf,
	counter,
	expect,
	heading,
	incrementCounter,
	logoutButton,
	remotes,
	shellLink,
	stock,
	test,
} from './support/multi-fixtures.js';
import type { Remote } from './support/multi-fixtures.js';

const look = (element: Locator) =>
	element.evaluate((node) => {
		const style = getComputedStyle(node);
		return { background: style.backgroundColor, radius: style.borderTopLeftRadius };
	});

const color = (element: Locator) => element.evaluate((node) => getComputedStyle(node).color);

const open = async (page: Page, remote: Remote) => {
	await shellLink(page, remote.title).click();
	await expect(heading(page, remote.listTitle)).toBeVisible();
};

const themeButton = (page: Page, name: 'Thème sombre' | 'Thème clair') => page.getByRole('button', { name, exact: true });

test.use({ baseURL: 'http://localhost:5280' });

for (const remote of remotes) {
	test(`the dark theme changes a ui-card inside ${remote.name} without remounting`, async ({ page, deployed, signIn }) => {
		void deployed;
		await signIn('admin', `/${remote.name}${remote.itemPath(2)}`);
		await expect(heading(page, remote.itemTitle(2))).toBeVisible();
		await incrementCounter(page, remote);
		const card = page.locator('.ui-card').and(appOf(page, remote));
		await expect(card).toBeVisible();
		const root = await appOf(page, remote).elementHandle();
		const light = (await look(card)).background;

		await themeButton(page, 'Thème sombre').click();

		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(card).not.toHaveCSS('background-color', light);
		await expect(counter(page, remote)).toHaveText('Compteur : 1');
		expect(await root?.evaluate((element) => element.isConnected)).toBe(true);
		await themeButton(page, 'Thème clair').click();
		await expect(card).toHaveCSS('background-color', light);
	});
}

for (const [label, order] of [
	['forward', remotes],
	['reverse', [...remotes].reverse()],
] as const) {
	test(`each remote keeps its own title color when visited in ${label} order then again`, async ({ page, deployed, signIn }) => {
		void deployed;
		await signIn('admin');

		for (const remote of [...order, ...[...order].reverse()]) {
			await open(page, remote);
			await expect(heading(page, remote.listTitle)).toHaveCSS('color', remote.color);
		}
	});
}

test('the shell title color is unchanged after visiting all remotes', async ({ page, deployed, signIn }) => {
	void deployed;
	await signIn('admin');
	const title = page.getByRole('heading', { level: 1, name: 'frontweave multi-framework' });
	const home = heading(page, 'Accueil');
	const before = { title: await color(title), home: await color(home) };

	for (const remote of remotes) {
		await open(page, remote);
	}
	await shellLink(page, 'Accueil').click();

	await expect(title).toHaveCSS('color', before.title);
	await expect(home).toHaveCSS('color', before.home);
	for (const remote of remotes) {
		expect(before.title).not.toBe(remote.color);
	}
});

test('the primary button looks the same in the four remotes and the shell, with or without shadcn', async ({
	page,
	deployed,
	signIn,
}) => {
	void deployed;
	await signIn('admin');
	await open(page, stock);
	const expected = await look(appOf(page, stock).getByRole('button', { name: /^Compteur/ }));
	expect(expected.radius).not.toBe('0px');
	expect(expected.background).not.toBe('rgba(0, 0, 0, 0)');

	for (const remote of remotes) {
		await open(page, remote);
		const button = appOf(page, remote).getByRole('button', { name: /^Compteur/ });
		await page.mouse.move(0, 0);
		await expect.poll(() => look(button), { message: remote.name }).toEqual(expected);
	}

	await logoutButton(page).click();
	const signInButton = page.getByRole('button', { name: 'Se connecter', exact: true });
	await page.mouse.move(0, 0);
	await expect.poll(() => look(signInButton), { message: 'shell' }).toEqual(expected);
});

for (const remote of remotes) {
	test(`the ${remote.name} dev server alone has the design tokens`, async ({ page, servers }) => {
		test.setTimeout(90_000);
		const root = `http://localhost:${remote.devPort}`;
		await servers.dev(remote.app, `${root}/mf-manifest.json`);

		await page.goto(`${root}/`);
		await expect(heading(page, remote.listTitle)).toBeVisible({ timeout: 30_000 });

		const tokens = await page.evaluate(() => {
			const style = getComputedStyle(document.documentElement);
			return ['--mfe-color-background', '--mfe-color-primary', '--mfe-radius', '--mfe-font'].map((name) =>
				style.getPropertyValue(name).trim(),
			);
		});
		for (const token of tokens) {
			expect(token).not.toBe('');
		}
		await expect(heading(page, remote.listTitle)).toHaveCSS('color', remote.color);
	});
}
