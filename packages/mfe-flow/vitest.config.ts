import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'node',
					environment: 'node',
					include: ['test/**/*.test.ts'],
				},
			},
			{
				oxc: { jsx: { runtime: 'automatic' } },
				test: {
					name: 'dom',
					environment: 'jsdom',
					include: ['test/**/*.test.tsx'],
				},
			},
			{
				resolve: { conditions: ['browser', 'module', 'development|production'] },
				test: {
					name: 'svelte',
					environment: 'jsdom',
					include: ['test/**/*.svelte-test.ts'],
					server: { deps: { inline: ['svelte'] } },
				},
			},
		],
	},
});
