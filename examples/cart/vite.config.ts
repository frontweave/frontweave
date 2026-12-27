import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [
		react(),
		mfeRemote({
			name: 'cart',
			exposes: {
				'./CartSummary': './src/CartSummary.tsx',
			},
			shared: ['react', 'react-dom', '@demo/session'],
		}),
	],
	server: {
		port: 5172,
	},
	preview: {
		port: 5182,
		strictPort: true,
	},
});
