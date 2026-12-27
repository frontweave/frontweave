export type CliIo = {
	cwd: string;
	userAgent?: string;
	log(line: string): void;
	error(line: string): void;
};
