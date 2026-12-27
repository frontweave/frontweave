import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		vue(),
		mfeRemote({
			name: 'orders',
			exposes: {
				'./App': './src/App.ts',
			},
			shared: [],
		}),
	],
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
		dedupe: ['vue', 'vue-router'],
	},
	server: {
		port: 5271,
	},
	preview: {
		port: 5281,
		strictPort: true,
	},
});
