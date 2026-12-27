import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		mfeRemote({
			name: 'billing',
			exposes: {
				'./App': './src/App.ts',
			},
			shared: [],
		}),
		angular({ externalizeStyles: false }),
	],
	resolve: {
		dedupe: ['@angular/common', '@angular/compiler', '@angular/core', '@angular/platform-browser', '@angular/router', 'rxjs', 'tslib'],
	},
	server: {
		port: 5273,
	},
	preview: {
		port: 5283,
		strictPort: true,
	},
});
