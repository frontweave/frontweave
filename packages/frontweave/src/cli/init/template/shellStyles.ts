export const APP_STYLES = `.layout {
	max-width: 64rem;
	margin: 0 auto;
	padding: 0 1rem;
}

.header {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 1rem;
	padding: 1rem 0;
	border-bottom: 1px solid var(--border);
}

.brand {
	font-weight: 600;
}

.nav {
	display: flex;
	flex: 1;
	flex-wrap: wrap;
	gap: 0.5rem;
}

.navLink {
	padding: 0.25rem 0.5rem;
	color: var(--muted-foreground);
	text-decoration: none;
	border-bottom: 2px solid transparent;
}

.navLink[aria-current='page'] {
	color: var(--primary);
	border-bottom-color: var(--primary);
}

.button {
	padding: 0.4rem 0.8rem;
	color: var(--foreground);
	background: var(--card);
	border: 1px solid var(--border);
	border-radius: var(--radius);
	cursor: pointer;
}

.main {
	padding: 1.5rem 0;
}
`;
