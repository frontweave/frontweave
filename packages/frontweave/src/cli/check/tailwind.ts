import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { listFiles } from '../files.js';
import type { RemoteTarget } from './targets.js';

export type Stylesheet = { file: string; text: string };

const PREFIX_PATTERN = /prefix\(([^)]+)\)/g;

export const stylesheetsOf = (target: RemoteTarget): Stylesheet[] =>
	listFiles(join(target.directory, 'src'), ['.css']).map((path) => ({
		file: relative(target.directory, path),
		text: readFileSync(path, 'utf8'),
	}));

export const prefixesIn = (text: string): string[] =>
	[...text.matchAll(PREFIX_PATTERN)].flatMap((match) => (match[1] === undefined ? [] : [match[1].trim()]));
