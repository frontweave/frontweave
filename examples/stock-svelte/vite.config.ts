import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		svelte(),
		mfeRemote({
			name: 'stock',
			exposes: {
				'./App': './src/App.ts',
			},
			shared: [],
		}),
	],
	resolve: {
		dedupe: ['svelte'],
	},
	server: {
		port: 5272,
	},
	preview: {
		port: 5282,
		strictPort: true,
	},
});
