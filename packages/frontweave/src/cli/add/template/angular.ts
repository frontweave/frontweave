import { renderJson } from '../../json.js';
import { entryFiles } from './common.js';
import { TYPESCRIPT_6 } from '../versions.js';
import type { FrameworkTemplate } from './types.js';

const VITE_CONFIG = `import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import { mfeRemote } from 'frontweave/vite';

export default defineConfig({
	plugins: [mfeRemote(), angular({ externalizeStyles: false })],
});
`;

const TSCONFIG = renderJson({
	compilerOptions: {
		target: 'ES2022',
		lib: ['ES2022', 'DOM'],
		module: 'ES2022',
		moduleResolution: 'bundler',
		strict: true,
		noUncheckedIndexedAccess: true,
		noImplicitOverride: true,
		noImplicitReturns: true,
		noFallthroughCasesInSwitch: true,
		useDefineForClassFields: false,
		verbatimModuleSyntax: true,
		skipLibCheck: true,
		forceConsistentCasingInFileNames: true,
	},
	angularCompilerOptions: {
		strictInjectionParameters: true,
		strictInputAccessModifiers: true,
		strictTemplates: true,
	},
});

const TSCONFIG_APP = renderJson({
	extends: './tsconfig.json',
	compilerOptions: { outDir: './out-tsc/app', types: [] },
	files: ['src/main.ts'],
	include: ['src/**/*.d.ts'],
});

const APP = `import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { defineAngularApp } from 'frontweave/angular';
import { AppComponent } from './app.component';
import { routes } from './app.routes';

export default defineAngularApp<object>(AppComponent, {
	providers: [provideZonelessChangeDetection(), provideRouter(routes)],
});
`;

const APP_COMPONENT = `import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
	selector: 'app-root',
	imports: [RouterOutlet],
	template: '<router-outlet />',
})
export class AppComponent {}
`;

const APP_ROUTES = `import type { Routes } from '@angular/router';
import { ExamplePageComponent } from './example-page.component';
import { HomePageComponent } from './home-page.component';

export const routes: Routes = [
	{ path: '', component: HomePageComponent },
	{ path: 'example', component: ExamplePageComponent },
];
`;

const HOME_PAGE = `import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { title } from './title';

@Component({
	selector: 'app-home-page',
	imports: [RouterLink],
	template: '<section><h1>{{ title }}</h1><a routerLink="/example">Example page</a></section>',
})
export class HomePageComponent {
	protected readonly title = title;
}
`;

const EXAMPLE_PAGE = `import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { title } from './title';

@Component({
	selector: 'app-example-page',
	imports: [RouterLink],
	template: '<section><h1>{{ title }}</h1><a routerLink="/">Back home</a></section>',
})
export class ExamplePageComponent {
	protected readonly title = title;
}
`;

export const angularTemplate: FrameworkTemplate = {
	dependencies: [
		'@angular/common',
		'@angular/compiler',
		'@angular/core',
		'@angular/platform-browser',
		'@angular/router',
		'frontweave',
		'rxjs',
		'tslib',
	],
	devDependencies: ['@analogjs/vite-plugin-angular', '@angular/build', '@angular/compiler-cli', 'typescript', 'vite'],
	pinnedVersions: TYPESCRIPT_6,
	scripts: { 'type-check': 'ngc -p tsconfig.app.json --noEmit' },
	files: (input) => [
		{ path: 'tsconfig.json', content: TSCONFIG },
		{ path: 'tsconfig.app.json', content: TSCONFIG_APP },
		{ path: 'vite.config.ts', content: VITE_CONFIG },
		...entryFiles(input, 'ts'),
		{ path: 'src/App.ts', content: APP },
		{ path: 'src/app.component.ts', content: APP_COMPONENT },
		{ path: 'src/app.routes.ts', content: APP_ROUTES },
		{ path: 'src/home-page.component.ts', content: HOME_PAGE },
		{ path: 'src/example-page.component.ts', content: EXAMPLE_PAGE },
	],
};
