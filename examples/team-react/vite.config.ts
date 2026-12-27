import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		react({ exclude: [/\/node_modules\//, /\/mfe-flow\/dist\//] }),
		mfeRemote({
			name: 'team',
			exposes: {
				'./App': './src/App.tsx',
			},
			shared: ['react', 'react-dom'],
		}),
	],
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
		dedupe: ['react', 'react-dom', 'react-router'],
	},
	server: {
		port: 5274,
	},
	preview: {
		port: 5284,
		strictPort: true,
	},
});
