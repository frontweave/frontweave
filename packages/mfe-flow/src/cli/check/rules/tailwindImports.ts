import { hasDependency } from '../../resolve.js';
import { prefixesIn, stylesheetsOf } from '../tailwind.js';
import type { Problem } from '../problem.js';
import type { RemoteTarget } from '../targets.js';

const WHOLE_TAILWIND_IMPORT = /@import\s+['"]tailwindcss['"]/;

const wholeImportProblem = (target: RemoteTarget, file: string): Problem => ({
	level: 'error',
	app: target.name,
	message: `${file} imports all of tailwindcss, so its reset is loaded twice`,
	fix: `import tailwindcss/theme.css and tailwindcss/utilities.css instead, with layer(...) and prefix(${target.name})`,
});

const missingPrefixProblem = (target: RemoteTarget): Problem => ({
	level: 'error',
	app: target.name,
	message: 'tailwindcss has no prefix(...) in the stylesheets of src',
	fix: `add prefix(${target.name}) to the tailwindcss imports, for example @import 'tailwindcss/utilities.css' layer(utilities) prefix(${target.name});`,
});

export const checkTailwindImports = (target: RemoteTarget): Problem[] => {
	if (!hasDependency(target.directory, 'tailwindcss')) {
		return [];
	}
	const sheets = stylesheetsOf(target);
	const wholeImports = sheets
		.filter(({ text }) => WHOLE_TAILWIND_IMPORT.test(text))
		.map(({ file }) => wholeImportProblem(target, file));
	const hasPrefix = sheets.some(({ text }) => prefixesIn(text).length > 0);
	return hasPrefix ? wholeImports : [...wholeImports, missingPrefixProblem(target)];
};
