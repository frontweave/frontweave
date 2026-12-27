import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeHost } from 'frontweave/vite';

export default defineConfig({
	plugins: [
		react(),
		mfeHost({
			name: 'host',
			remotes: {
				catalog: {
					url: process.env.CATALOG_URL ?? 'http://localhost:5181',
					localUrl: 'http://localhost:5171',
				},
				cart: {
					url: process.env.CART_URL ?? 'http://localhost:5182',
					localUrl: 'http://localhost:5172',
				},
			},
			shared: ['react', 'react-dom', '@demo/session'],
		}),
	],
	server: {
		port: 5170,
	},
	preview: {
		port: 5180,
		strictPort: true,
	},
});
