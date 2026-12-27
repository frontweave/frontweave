import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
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
