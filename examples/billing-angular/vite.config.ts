import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		mfeRemote(),
		angular({ externalizeStyles: false }),
	],
});
