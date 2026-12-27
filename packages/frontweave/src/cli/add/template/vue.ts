import { entryFiles, renderBundlerTsconfig } from './common.js';
import { TYPESCRIPT_6 } from '../versions.js';
import type { FrameworkTemplate } from './types.js';

const VITE_CONFIG = `import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [vue(), mfeRemote()],
});
`;

const APP = `import { defineVueApp } from 'frontweave/vue';
import Root from './Root.vue';
import { createRemoteRouter } from './router';

export default defineVueApp<object>(Root, {
	setup(app, { navigator }) {
		app.use(createRemoteRouter(navigator));
	},
});
`;

const ROUTER = `import type { Navigator } from 'frontweave/router';
import { createNavigatorHistory } from 'frontweave/vue-router';
import { createRouter, type RouteRecordRaw } from 'vue-router';
import ExamplePage from './ExamplePage.vue';
import HomePage from './HomePage.vue';

const routes: RouteRecordRaw[] = [
	{ path: '/', component: HomePage },
	{ path: '/example', component: ExamplePage },
];

export const createRemoteRouter = (navigator: Navigator) =>
	createRouter({ history: createNavigatorHistory(navigator), routes });
`;

const ROOT = `<script setup lang="ts">
import { RouterView } from 'vue-router';
</script>

<template>
	<RouterView />
</template>
`;

const HOME_PAGE = `<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { title } from './title';
</script>

<template>
	<section>
		<h1>{{ title }}</h1>
		<RouterLink to="/example">Example page</RouterLink>
	</section>
</template>
`;

const EXAMPLE_PAGE = `<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { title } from './title';
</script>

<template>
	<section>
		<h1>{{ title }}</h1>
		<RouterLink to="/">Back home</RouterLink>
	</section>
</template>
`;

export const vueTemplate: FrameworkTemplate = {
	dependencies: ['frontweave', 'vue', 'vue-router'],
	devDependencies: ['@vitejs/plugin-vue', 'typescript', 'vite', 'vue-tsc'],
	pinnedVersions: TYPESCRIPT_6,
	scripts: { 'type-check': 'vue-tsc --noEmit -p tsconfig.json' },
	files: (input) => [
		{ path: 'tsconfig.json', content: renderBundlerTsconfig({}) },
		{ path: 'vite.config.ts', content: VITE_CONFIG },
		...entryFiles(input, 'ts'),
		{ path: 'src/App.ts', content: APP },
		{ path: 'src/router.ts', content: ROUTER },
		{ path: 'src/Root.vue', content: ROOT },
		{ path: 'src/HomePage.vue', content: HOME_PAGE },
		{ path: 'src/ExamplePage.vue', content: EXAMPLE_PAGE },
	],
};
