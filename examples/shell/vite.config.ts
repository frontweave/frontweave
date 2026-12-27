import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeHost } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		react({ exclude: [/\/node_modules\//, /\/mfe-flow\/dist\//] }),
		mfeHost(),
	],
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
	},
});
