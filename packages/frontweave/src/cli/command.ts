import { parseArgs } from 'node:util';
import { FRAMEWORKS, type Framework } from './add/frameworks.js';
import { CliError, errorMessage, formatChoices } from './errors.js';

export type HelpCommand = { kind: 'help' };
export type DevCommand = { kind: 'dev'; names: string[] };
export type CheckCommand = { kind: 'check'; offline: boolean };
export type AddCommand = {
	kind: 'add';
	name: string;
	frameworks: Framework[];
	title: string | undefined;
	path: string | undefined;
};
export type InitCommand = { kind: 'init'; folder: string; title: string | undefined };
export type Command = HelpCommand | DevCommand | CheckCommand | AddCommand | InitCommand;

const COMMANDS = ['init', 'dev', 'check', 'add'];
const CHECK_OPTIONS = ['--offline'];
const ADD_OPTIONS = ['--react', '--vue', '--svelte', '--angular', '--title', '--path'];
const INIT_OPTIONS = ['--title'];
const INIT_USAGE = 'Usage: mfe init [folder] [--title <title>]';

const withOptionError = <T>(command: string, validOptions: readonly string[], parse: () => T): T => {
	try {
		return parse();
	} catch (error) {
		throw new CliError(`${errorMessage(error)}\nValid options for mfe ${command}: ${formatChoices(validOptions)}`);
	}
};

const parseDev = (args: string[]): DevCommand => {
	const { positionals } = withOptionError('dev', [], () =>
		parseArgs({ args, options: {}, allowPositionals: true, strict: true }),
	);
	return { kind: 'dev', names: positionals };
};

const parseCheck = (args: string[]): CheckCommand => {
	const { values, positionals } = withOptionError('check', CHECK_OPTIONS, () =>
		parseArgs({ args, options: { offline: { type: 'boolean' } }, allowPositionals: true, strict: true }),
	);
	if (positionals.length > 0) {
		throw new CliError(`mfe check takes no arguments, got: ${positionals.join(' ')}`);
	}
	return { kind: 'check', offline: values.offline === true };
};

const parseAdd = (args: string[]): AddCommand => {
	const { values, positionals } = withOptionError('add', ADD_OPTIONS, () =>
		parseArgs({
			args,
			options: {
				react: { type: 'boolean' },
				vue: { type: 'boolean' },
				svelte: { type: 'boolean' },
				angular: { type: 'boolean' },
				title: { type: 'string' },
				path: { type: 'string' },
			},
			allowPositionals: true,
			strict: true,
		}),
	);
	const [name, ...extra] = positionals;
	if (name === undefined || extra.length > 0) {
		throw new CliError('Usage: mfe add <name> --react|--vue|--svelte|--angular [--title <title>] [--path <folder>]');
	}
	return {
		kind: 'add',
		name,
		frameworks: FRAMEWORKS.filter((framework) => values[framework] === true),
		title: values.title,
		path: values.path,
	};
};

export const parseInit = (args: string[]): InitCommand => {
	const { values, positionals } = withOptionError('init', INIT_OPTIONS, () =>
		parseArgs({ args, options: { title: { type: 'string' } }, allowPositionals: true, strict: true }),
	);
	const [folder = '.', ...extra] = positionals;
	if (extra.length > 0) {
		throw new CliError(INIT_USAGE);
	}
	return { kind: 'init', folder, title: values.title };
};

export const parseCommand = (argv: readonly string[]): Command => {
	const [command, ...args] = argv;
	if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
		return { kind: 'help' };
	}
	switch (command) {
		case 'init':
			return parseInit(args);
		case 'dev':
			return parseDev(args);
		case 'check':
			return parseCheck(args);
		case 'add':
			return parseAdd(args);
		default:
			throw new CliError(
				`Unknown command "${command}". Valid commands: ${formatChoices(COMMANDS)}. Run mfe --help for usage.`,
			);
	}
};
