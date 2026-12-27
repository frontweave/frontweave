import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [
		mfeRemote(),
		angular({ externalizeStyles: false }),
	],
});
