export const remoteUrlVariable = (name: string): string => `MFE_${name.toUpperCase().replaceAll('-', '_')}_URL`;

export const remoteTitle = (name: string, title?: string): string => {
	if (title !== undefined) {
		return title;
	}
	const words = name.replaceAll('-', ' ');
	return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};
