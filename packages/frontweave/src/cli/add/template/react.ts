import { entryFiles, renderBundlerTsconfig } from './common.js';
import type { FrameworkTemplate, TemplateInput } from './types.js';

const reactPlugin = (frontweaveWorkspace: boolean): string =>
	frontweaveWorkspace ? 'react({ exclude: [/\\/node_modules\\//, /\\/frontweave\\/dist\\//] })' : 'react()';

const renderViteConfig = (input: TemplateInput): string => `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [${reactPlugin(input.frontweaveWorkspace)}, mfeRemote()],
});
`;

const APP = `import { defineReactApp } from 'frontweave/react';
import Root from './Root';

export default defineReactApp<object>(Root);
`;

const ROOT = `import { useNavigator } from 'frontweave/react';
import { NavigatorRouter } from 'frontweave/react-router';
import { Route, Routes } from 'react-router';
import ExamplePage from './ExamplePage';
import HomePage from './HomePage';

const Root = () => (
	<NavigatorRouter navigator={useNavigator()}>
		<Routes>
			<Route index element={<HomePage />} />
			<Route path="example" element={<ExamplePage />} />
		</Routes>
	</NavigatorRouter>
);

export default Root;
`;

const HOME_PAGE = `import { Link } from 'react-router';
import { title } from './title';

const HomePage = () => (
	<section>
		<h1>{title}</h1>
		<Link to="/example">Example page</Link>
	</section>
);

export default HomePage;
`;

const EXAMPLE_PAGE = `import { Link } from 'react-router';
import { title } from './title';

const ExamplePage = () => (
	<section>
		<h1>{title}</h1>
		<Link to="/">Back home</Link>
	</section>
);

export default ExamplePage;
`;

export const reactTemplate: FrameworkTemplate = {
	dependencies: ['frontweave', 'react', 'react-dom', 'react-router'],
	devDependencies: ['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'typescript', 'vite'],
	scripts: { 'type-check': 'tsc -p tsconfig.json' },
	files: (input) => [
		{ path: 'tsconfig.json', content: renderBundlerTsconfig({ jsx: 'react-jsx' }) },
		{ path: 'vite.config.ts', content: renderViteConfig(input) },
		...entryFiles(input, 'tsx'),
		{ path: 'src/App.tsx', content: APP },
		{ path: 'src/Root.tsx', content: ROOT },
		{ path: 'src/HomePage.tsx', content: HOME_PAGE },
		{ path: 'src/ExamplePage.tsx', content: EXAMPLE_PAGE },
	],
};
