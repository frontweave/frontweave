export type GeneratedFile = { path: string; content: string };

export type TemplateInput = {
	name: string;
	packageName: string;
	title: string;
	standalone: string | undefined;
	mfeFlowWorkspace: boolean;
};

export type FrameworkTemplate = {
	dependencies: readonly string[];
	devDependencies: readonly string[];
	pinnedVersions?: Readonly<Record<string, string>>;
	scripts: Readonly<Record<string, string>>;
	files: (input: TemplateInput) => GeneratedFile[];
};
