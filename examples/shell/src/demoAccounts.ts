export type Credentials = { username: string; password: string };

export type DemoAccount = Credentials & { label: string };

export const demoAccounts: readonly DemoAccount[] = [
	{ label: 'Admin', username: 'emilys', password: 'emilyspass' },
	{ label: 'Modérateur', username: 'oliviaw', password: 'oliviawpass' },
	{ label: 'Utilisateur', username: 'averyp', password: 'averyppass' },
];
