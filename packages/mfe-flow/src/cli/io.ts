export type CliIo = {
	cwd: string;
	log(line: string): void;
	error(line: string): void;
};
