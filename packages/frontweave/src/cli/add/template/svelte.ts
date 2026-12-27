import { entryFiles, renderBundlerTsconfig } from './common.js';
import { TYPESCRIPT_6 } from '../versions.js';
import type { FrameworkTemplate } from './types.js';

const VITE_CONFIG = `import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [svelte(), mfeRemote()],
});
`;

const APP = `import { defineSvelteApp } from 'frontweave/svelte';
import Root from './Root.svelte';

export default defineSvelteApp<object>(Root);
`;

const ROOT = `<script lang="ts">
	import { createCurrentPath, useNavigator } from 'frontweave/svelte';
	import ExamplePage from './ExamplePage.svelte';
	import HomePage from './HomePage.svelte';

	const currentPath = createCurrentPath(useNavigator());
</script>

{#if currentPath.current === '/example'}
	<ExamplePage />
{:else}
	<HomePage />
{/if}
`;

const HOME_PAGE = `<script lang="ts">
	import { useNavigator } from 'frontweave/svelte';
	import { title } from './title';

	const navigator = useNavigator();
</script>

<section>
	<h1>{title}</h1>
	<a href={navigator.createHref('/example')}>Example page</a>
</section>
`;

const EXAMPLE_PAGE = `<script lang="ts">
	import { useNavigator } from 'frontweave/svelte';
	import { title } from './title';

	const navigator = useNavigator();
</script>

<section>
	<h1>{title}</h1>
	<a href={navigator.createHref('/')}>Back home</a>
</section>
`;

export const svelteTemplate: FrameworkTemplate = {
	dependencies: ['frontweave', 'svelte'],
	devDependencies: ['@sveltejs/vite-plugin-svelte', 'svelte-check', 'typescript', 'vite'],
	pinnedVersions: TYPESCRIPT_6,
	scripts: { 'type-check': 'svelte-check --tsconfig ./tsconfig.json' },
	files: (input) => [
		{ path: 'tsconfig.json', content: renderBundlerTsconfig({}) },
		{ path: 'vite.config.ts', content: VITE_CONFIG },
		...entryFiles(input, 'ts'),
		{ path: 'src/App.ts', content: APP },
		{ path: 'src/Root.svelte', content: ROOT },
		{ path: 'src/HomePage.svelte', content: HOME_PAGE },
		{ path: 'src/ExamplePage.svelte', content: EXAMPLE_PAGE },
	],
};
