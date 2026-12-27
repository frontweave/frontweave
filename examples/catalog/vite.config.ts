import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [
		react(),
		mfeRemote({
			name: 'catalog',
			exposes: {
				'./ProductList': './src/ProductList.tsx',
				'./ProductDetails': './src/ProductDetails.tsx',
			},
			shared: ['react', 'react-dom', '@demo/session'],
		}),
	],
	server: {
		port: 5171,
	},
	preview: {
		port: 5181,
		strictPort: true,
	},
});
