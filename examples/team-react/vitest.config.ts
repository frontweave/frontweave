import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	oxc: { jsx: { runtime: 'automatic' } },
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
		dedupe: ['react', 'react-dom', 'react-router'],
	},
	test: {
		environment: 'jsdom',
		include: ['test/**/*.test.{ts,tsx}'],
	},
});
