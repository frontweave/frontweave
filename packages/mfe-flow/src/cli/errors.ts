export class CliError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CliError';
	}
}

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const formatChoices = (choices: readonly string[]): string => (choices.length === 0 ? 'none' : choices.join(', '));
