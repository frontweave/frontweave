import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { mfeRemote } from 'mfe-flow/vite';

export default defineConfig({
	plugins: [
		svelte(),
		mfeRemote(),
	],
});
