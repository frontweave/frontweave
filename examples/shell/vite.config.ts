import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeHost } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		react({ exclude: [/\/node_modules\//, /\/mfe-flow\/dist\//] }),
		mfeHost({
			name: 'shell',
			remotes: {
				orders: {
					url: process.env.ORDERS_URL ?? 'http://localhost:5281',
					localUrl: 'http://localhost:5271',
				},
				stock: {
					url: process.env.STOCK_URL ?? 'http://localhost:5282',
					localUrl: 'http://localhost:5272',
				},
				billing: {
					url: process.env.BILLING_URL ?? 'http://localhost:5283',
					localUrl: 'http://localhost:5273',
				},
				team: {
					url: process.env.TEAM_URL ?? 'http://localhost:5284',
					localUrl: 'http://localhost:5274',
				},
			},
			shared: ['react', 'react-dom'],
		}),
	],
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
		dedupe: ['react', 'react-dom', 'react-router'],
	},
	server: {
		port: 5270,
	},
	preview: {
		port: 5280,
		strictPort: true,
	},
});
