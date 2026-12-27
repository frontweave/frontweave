import type { Page } from '@playwright/test';
import { accounts } from './support/fake-api.js';
import type { FakeApi, Role } from './support/fake-api.js';
import {
	appLink,
	appOf,
	billing,
	counter,
	expect,
	expectSessionUser,
	heading,
	incrementCounter,
	loginHeading,
	logoutButton,
	markDocument,
	expectSameDocument,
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

const refreshTokenKey = 'frontweave:refresh-token';

const storedRefreshToken = (page: Page) => page.evaluate((key) => localStorage.getItem(key), refreshTokenKey);

const storedValues = (page: Page) =>
	page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));

const expectNoAccessTokenStored = async (page: Page, api: FakeApi) => {
	const stored = await storedValues(page);
	expect(api.issuedAccessTokens).not.toHaveLength(0);
	for (const token of api.issuedAccessTokens) {
		expect(stored).not.toContain(token);
	}
};

const submitLogin = async (page: Page, username: string, password: string) => {
	await page.getByLabel('Identifiant').fill(username);
	await page.getByLabel('Mot de passe').fill(password);
	await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
};

const expectAnonymous = async (page: Page) => {
	await expect(loginHeading(page)).toBeVisible();
	await expect(mountedApps(page)).toHaveCount(0);
	await expect(page.getByTestId('session-user')).toHaveCount(0);
};

test.use({ baseURL: 'http://localhost:5280' });

test.beforeEach(({ deployed }) => void deployed);

test('the login form opens a session', async ({ page }) => {
	await page.goto('/');
	await expect(loginHeading(page)).toBeVisible();

	await submitLogin(page, accounts.user.username, accounts.user.password);

	await expectSessionUser(page, 'user');
	await expect(heading(page, 'Accueil')).toBeVisible();
});

for (const role of ['admin', 'moderator', 'user'] satisfies Role[]) {
	test(`the quick button logs in as ${role}`, async ({ page, signIn }) => {
		await signIn(role);

		await expect(loginHeading(page)).toHaveCount(0);
	});
}

test('a wrong password shows Identifiants invalides', async ({ page, browserErrors }) => {
	browserErrors.allowStatus(400);
	await page.goto('/');

	await submitLogin(page, accounts.admin.username, 'wrong');

	await expect(page.getByRole('alert')).toHaveText('Identifiants invalides');
	await expectAnonymous(page);
});

test('a server failure at login shows Service indisponible', async ({ page, api, browserErrors }) => {
	browserErrors.allowStatus(500);
	api.failOnce('/auth/login', 500);
	await page.goto('/');

	await submitLogin(page, accounts.admin.username, accounts.admin.password);

	await expect(page.getByRole('alert')).toHaveText('Service indisponible');
	await expectAnonymous(page);
});

test('a deep link is kept through login', async ({ page }) => {
	await page.goto('/orders/2/customer');
	await expectAnonymous(page);

	await quickLogin(page, 'admin');

	await expect(heading(page, 'Commande 2')).toBeVisible();
	await expect(appOf(page, orders)).toContainText('membre2@example.test');
	await expect(page).toHaveURL('/orders/2/customer');
});

test('a reload keeps the session through the refresh token', async ({ page, api, signIn }) => {
	await signIn('moderator', '/orders/2');
	await expect(heading(page, 'Commande 2')).toBeVisible();

	await page.reload();

	await expectSessionUser(page, 'moderator');
	await expect(heading(page, 'Commande 2')).toBeVisible();
	expect(api.count('/auth/login', 'POST')).toBe(1);
	expect(api.count('/auth/refresh', 'POST')).toBe(1);
});

test('an expired access token with several requests in flight is refreshed once and invisibly', async ({ page, api, browserErrors, signIn }) => {
	browserErrors.allowStatus(401);
	await signIn('admin', '/orders');
	await expect(appLink(page, orders, 'Commande 1')).toBeVisible();
	await markDocument(page);
	api.expireAccessTokens();
	const refresh = api.hold('/auth/refresh', 'POST');

	await appLink(page, orders, 'Commande 1').click();
	await expect.poll(() => api.count('/auth/carts/1')).toBe(1);
	await shellLink(page, stock.title).click();
	await expect.poll(() => api.requests.filter((request) => request.path.startsWith('/auth/products/')).length).toBe(1);
	await shellLink(page, team.title).click();
	await expect.poll(() => api.count('/auth/users')).toBe(1);
	await settle(page);
	await refresh.release();

	await expect(appLink(page, team, 'Prénom2 Nom2')).toBeVisible();
	await expect(appOf(page, team).getByRole('alert')).toHaveCount(0);
	await expect(loginHeading(page)).toHaveCount(0);
	await expectSessionUser(page, 'admin');
	await settle(page);
	expect(api.count('/auth/refresh', 'POST')).toBe(1);
	await expectSameDocument(page);
	await expectNoAccessTokenStored(page, api);
});

test('an expired access token keeps the mounted remote and replays the request', async ({ page, api, browserErrors, signIn }) => {
	browserErrors.allowStatus(401);
	await signIn('admin', '/orders');
	await incrementCounter(page, orders);
	api.expireAccessTokens();

	await appLink(page, orders, 'Commande 2').click();

	await expect(heading(page, 'Commande 2')).toBeVisible();
	await expect(appLink(page, orders, 'Produit 2')).toBeVisible();
	await expect(counter(page, orders)).toHaveText('Compteur : 1');
	expect(api.count('/auth/refresh', 'POST')).toBe(1);
	expect(api.count('/auth/carts/2')).toBe(2);
});

test('a refused refresh returns to login', async ({ page, api, browserErrors, signIn }) => {
	browserErrors.allowStatus(401);
	browserErrors.allowStatus(403);
	await signIn('admin', '/orders');
	await expect(appLink(page, orders, 'Commande 1')).toBeVisible();
	api.refuseRefresh();
	api.expireAccessTokens();

	await appLink(page, orders, 'Commande 1').click();

	await expectAnonymous(page);
	expect(await storedRefreshToken(page)).toBeNull();
});

test('logout removes the remote and does not survive a reload', async ({ page, signIn }) => {
	await signIn('admin', '/team/2');
	await expect(appOf(page, team)).toBeVisible();

	await logoutButton(page).click();

	await expectAnonymous(page);
	expect(await storedRefreshToken(page)).toBeNull();
	await page.reload();
	await expectAnonymous(page);
});

test('logging out in another tab returns this tab to login', async ({ page, context, signIn }) => {
	await signIn('admin', '/team/2');
	await expect(appOf(page, team)).toBeVisible();
	const other = await context.newPage();
	await other.goto('/');
	await expectSessionUser(other, 'admin');

	await logoutButton(other).click();

	await expectAnonymous(page);
});

test('another tab switching user makes this tab show the new user without mixing identities', async ({ page, context, api, signIn }) => {
	await signIn('admin', '/team/2');
	await expect(heading(page, 'Prénom2 Nom2')).toBeVisible();
	await incrementCounter(page, team);
	const other = await context.newPage();
	await other.goto('/');
	await expectSessionUser(other, 'admin');
	await logoutButton(other).click();
	await expectAnonymous(page);
	const tokensSentByThisTab: (string | undefined)[] = [];
	page.on('request', (request) => {
		const { pathname } = new URL(request.url());
		if (request.method() !== 'OPTIONS' && pathname === team.itemData(2)) {
			tokensSentByThisTab.push(request.headers().authorization);
		}
	});
	const answer = api.hold(team.itemData(2));

	await quickLogin(other, 'moderator');

	await expectSessionUser(other, 'moderator');
	await expectSessionUser(page, 'moderator');
	await expect.poll(() => tokensSentByThisTab.length).toBe(1);
	expect(tokensSentByThisTab[0]).toContain(accounts.moderator.username);
	await expect(page.getByTestId('team-user')).not.toContainText(accounts.admin.firstName);
	await answer.release();
	await expect(heading(page, 'Prénom2 Nom2')).toBeVisible();
	await expect(page.getByTestId('team-user')).toContainText(accounts.moderator.firstName);
	await expect(counter(page, team)).toHaveText('Compteur : 0');
	await expect(appLink(page, team, 'Modifier')).toHaveCount(0);
	await expectSessionUser(page, 'moderator');
});

for (const remote of remotes) {
	test(`another user never sees the previous user's data in ${remote.name}`, async ({ page, api, signIn }) => {
		const path = `/${remote.name}${remote.itemPath(2)}`;
		await signIn('admin', path);
		await expect(heading(page, remote.itemTitle(2))).toBeVisible();
		await incrementCounter(page, remote);
		await logoutButton(page).click();
		await expectAnonymous(page);
		const answer = api.hold(remote.itemData(2));

		await quickLogin(page, 'moderator');

		await expectSessionUser(page, 'moderator');
		await expect(appOf(page, remote).getByRole('status')).toHaveText('Chargement');
		await expect(heading(page, remote.itemTitle(2))).toHaveCount(0);
		await answer.release();
		await expect(heading(page, remote.itemTitle(2))).toBeVisible();
		await expect(page.getByTestId(`${remote.name}-user`)).toContainText(accounts.moderator.firstName);
		await expect(page.getByTestId(`${remote.name}-user`)).not.toContainText(accounts.admin.firstName);
		await expect(counter(page, remote)).toHaveText('Compteur : 0');
		expect(api.count(remote.itemData(2))).toBe(2);
	});
}

test('another user sees data loaded for their own session', async ({ page, api, signIn }) => {
	await signIn('admin', '/team/2');
	await expect(heading(page, 'Prénom2 Nom2')).toBeVisible();
	await logoutButton(page).click();
	api.renameMember(2, 'Camille');

	await quickLogin(page, 'user');

	await expect(heading(page, 'Camille Nom2')).toBeVisible();
	await expect(heading(page, 'Prénom2 Nom2')).toHaveCount(0);
});

test('billing is hidden and refused for a user', async ({ page, api, signIn }) => {
	await signIn('user', '/billing/2/lines');

	await expect(page.getByRole('heading', { name: 'Accès refusé', exact: true })).toBeVisible();
	await expect(page).toHaveURL('/billing/2/lines');
	await expect(shellLink(page, billing.title)).toHaveCount(0);
	await expect(shellLink(page, orders.title)).toBeVisible();
	await expect(heading(page, 'Facture 2')).toHaveCount(0);
	await settle(page);
	expect(api.count('/auth/carts/2')).toBe(0);
});

test('billing list is refused for a user', async ({ page, signIn }) => {
	await signIn('user', '/billing');

	await expect(page.getByRole('heading', { name: 'Accès refusé', exact: true })).toBeVisible();
	await expect(page).toHaveURL('/billing');
	await expect(page.getByRole('link', { name: 'Facture 1', exact: true })).toHaveCount(0);
});

test('billing is allowed for a moderator', async ({ page, signIn }) => {
	await signIn('moderator');

	await shellLink(page, billing.title).click();

	await expect(heading(page, billing.listTitle)).toBeVisible();
	await expect(appLink(page, billing, 'Facture 1')).toBeVisible();
});

for (const role of ['moderator', 'user'] satisfies Role[]) {
	test(`editing a member is denied to a ${role}`, async ({ page, signIn }) => {
		await signIn(role, '/team/2');
		await expect(heading(page, 'Prénom2 Nom2')).toBeVisible();
		await expect(appLink(page, team, 'Modifier')).toHaveCount(0);

		await page.goto('/team/2/edit');

		await expect(page.getByRole('heading', { name: 'Accès refusé', exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toHaveCount(0);
	});
}

test('the access token is never persisted and the refresh token is', async ({ page, api, signIn }) => {
	await signIn('admin', '/orders/2');
	await expect(heading(page, 'Commande 2')).toBeVisible();
	await expectNoAccessTokenStored(page, api);

	await page.reload();
	await expect(heading(page, 'Commande 2')).toBeVisible();

	await expectNoAccessTokenStored(page, api);
	expect(await storedRefreshToken(page)).toContain('refresh-');
});

test('another user makes the team remote request the members again', async ({ page, api, signIn }) => {
	await signIn('admin', '/team');
	await expect(appLink(page, team, 'Prénom1 Nom1')).toBeVisible();
	await settle(page);
	expect(api.count('/auth/users')).toBe(1);
	await logoutButton(page).click();
	await expectAnonymous(page);

	await quickLogin(page, 'moderator');

	await expectSessionUser(page, 'moderator');
	await expect(appLink(page, team, 'Prénom1 Nom1')).toBeVisible();
	await settle(page);
	expect(api.count('/auth/users')).toBe(2);
});
