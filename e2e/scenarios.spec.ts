import { readdir, readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import type { Page } from '@playwright/test';
import { distDirectory } from './support/apps.js';
import { expect, test } from './support/fixtures.js';

const open = (page: Page, name: 'Catalogue' | 'Détail produit' | 'Panier') =>
	page.getByRole('button', { name, exact: true }).click();

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name, exact: true });

const scriptsContaining = async (directory: string, text: string) => {
	const files = await readdir(directory, { recursive: true });
	const scripts = files.filter((file) => file.endsWith('.js'));
	const contents = await Promise.all(scripts.map((file) => readFile(`${directory}/${file}`, 'utf8')));
	return scripts.filter((_, index) => contents[index]?.includes(text)).map((file) => basename(file));
};

test('all deployed modules load and reflect the userName typed in the host', async ({ page, servers }) => {
	await servers.serve(5180, distDirectory('host'));
	await servers.serve(5181, distDirectory('catalog-v1'));
	await servers.serve(5182, distDirectory('cart-v1'));
	await page.goto('/');
	const userName = page.getByLabel('Utilisateur');
	await expect(userName).toHaveValue('Antsa');
	await userName.fill('Camille');

	await open(page, 'Catalogue');
	await expect(heading(page, 'Catalogue')).toBeVisible();
	await expect(page.getByTestId('catalog-list-release')).toContainText('v1');
	await expect(page.getByTestId('catalog-user')).toContainText('Camille');
	await page.getByRole('button', { name: 'Favoris : 0' }).click();
	await expect(page.getByRole('button', { name: 'Favoris : 1' })).toBeVisible();
	await userName.fill('Noor');
	await expect(page.getByTestId('catalog-user')).toContainText('Noor');

	await open(page, 'Détail produit');
	await expect(heading(page, 'Détail produit')).toBeVisible();
	await expect(page.getByTestId('catalog-details-release')).toContainText('v1');

	await open(page, 'Panier');
	await expect(heading(page, 'Panier')).toBeVisible();
	await expect(page.getByTestId('cart-release')).toContainText('v1');
	await expect(page.getByTestId('cart-user')).toContainText('Noor');
});

test('a redeploy during a session serves the new version without reloading the page', async ({ page, servers }) => {
	const removedChunks = await scriptsContaining(distDirectory('catalog-v1'), 'catalog-details-release');
	expect(removedChunks).not.toHaveLength(0);
	await servers.serve(5180, distDirectory('host'));
	const catalog = await servers.serve(5181, distDirectory('catalog-v1'));
	await servers.serve(5182, distDirectory('cart-v1'));
	await page.goto('/');
	await open(page, 'Catalogue');
	await expect(page.getByTestId('catalog-list-release')).toContainText('v1');
	await page.evaluate(() => Object.assign(window, { sessionMarker: 'same-document' }));

	catalog.swapRoot(distDirectory('catalog-v2'));
	await open(page, 'Détail produit');

	await expect(page.getByTestId('catalog-details-release')).toContainText('v2');
	expect(await page.evaluate(() => (window as Window & { sessionMarker?: string }).sessionMarker)).toBe('same-document');
	const missing = catalog.requests.filter(({ status }) => status === 404).map(({ path }) => basename(path));
	expect(missing.filter((file) => removedChunks.includes(file))).not.toHaveLength(0);
});

test('a dead cart server only affects Panier and retry recovers it', async ({ page, servers }) => {
	await servers.serve(5180, distDirectory('host'));
	await servers.serve(5181, distDirectory('catalog-v1'));
	const cart = servers.create(5182, distDirectory('cart-v1'));
	await page.goto('/');

	await open(page, 'Catalogue');
	await expect(heading(page, 'Catalogue')).toBeVisible();
	await open(page, 'Panier');
	await expect(page.getByRole('alert')).toContainText('Module indisponible');
	await open(page, 'Catalogue');
	await expect(page.getByTestId('catalog-list-release')).toContainText('v1');
	await open(page, 'Panier');
	await expect(page.getByRole('alert')).toContainText('Module indisponible');

	await cart.start();
	await page.getByRole('button', { name: 'Réessayer' }).click();

	await expect(heading(page, 'Panier')).toBeVisible();
	await expect(page.getByTestId('cart-release')).toContainText('v1');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a host in dev takes a local catalog from its dev server and cart from the deployed build', async ({ page, servers }) => {
	await servers.serve(5182, distDirectory('cart-v1'));
	await servers.dev('catalog', 'http://localhost:5171/mf-manifest.json');
	await servers.dev('host', 'http://localhost:5170/', { MFE_LOCAL: 'catalog' });
	await page.goto('http://localhost:5170/');

	await open(page, 'Catalogue');
	await expect(page.getByTestId('catalog-list-release')).toContainText('dev', { timeout: 20_000 });
	await open(page, 'Panier');
	await expect(page.getByTestId('cart-release')).toContainText('v1');
});

test('a remote runs alone in dev with its own shared dependencies', async ({ page, servers }) => {
	await servers.dev('catalog', 'http://localhost:5171/mf-manifest.json');
	await page.goto('http://localhost:5171/');

	await expect(page.getByTestId('catalog-user')).toContainText('Autonome', { timeout: 20_000 });
	await expect(heading(page, 'Détail produit')).toBeVisible();
});
