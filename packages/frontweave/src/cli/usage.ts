export const USAGE_LINES: readonly string[] = [
	'Usage: mfe <command> [options]',
	'',
	'Commands:',
	'  init [folder] [--title <title>]  create a workspace with a React shell and a platform package, without a remote',
	'  dev [names...]                   start the shell and the remotes locally (every remote with a path by default)',
	'  check [--offline]                check mfe.json and every app; --offline skips the remote manifest checks',
	'  add <name> --<framework>         create a remote next to the shell and register it in mfe.json',
	'',
	'Options for init: --title <title>',
	'Frameworks for add: --react, --vue, --svelte, --angular',
	'Options for add: --title <title>, --path <folder>',
];
