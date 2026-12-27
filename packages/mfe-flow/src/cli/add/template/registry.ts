import type { Dependencies } from '../../resolve.js';
import type { Framework } from '../frameworks.js';
import { angularTemplate } from './angular.js';
import { reactTemplate } from './react.js';
import { renderPackageJson } from './packageJson.js';
import { svelteTemplate } from './svelte.js';
import type { FrameworkTemplate, GeneratedFile, TemplateInput } from './types.js';
import { vueTemplate } from './vue.js';

const TEMPLATES: Readonly<Record<Framework, FrameworkTemplate>> = {
	react: reactTemplate,
	vue: vueTemplate,
	svelte: svelteTemplate,
	angular: angularTemplate,
};

export const buildRemoteFiles = (
	framework: Framework,
	input: TemplateInput,
	sources: readonly Dependencies[],
): GeneratedFile[] => {
	const template = TEMPLATES[framework];
	return [{ path: 'package.json', content: renderPackageJson(input, template, sources) }, ...template.files(input)];
};
