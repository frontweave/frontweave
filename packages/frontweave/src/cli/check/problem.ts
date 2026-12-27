export type Problem = { level: 'error' | 'warning'; app: string; message: string; fix: string };

export const formatProblem = ({ level, app, message, fix }: Problem): string[] => [
	`${level} ${app}: ${message}`,
	`  fix: ${fix}`,
];
