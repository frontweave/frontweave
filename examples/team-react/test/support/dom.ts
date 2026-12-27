import { expect, vi } from 'vitest';

export const textsOf = (root: ParentNode, selector: string) =>
	[...root.querySelectorAll(selector)].map((element) => element.textContent?.trim());

const byText = <Found extends Element>(root: ParentNode, selector: string, text: string) =>
	[...root.querySelectorAll<Found>(selector)].find((element) => element.textContent?.trim() === text);

export const findByText = <Found extends Element = HTMLElement>(root: ParentNode, selector: string, text: string) =>
	vi.waitFor(() => {
		const found = byText<Found>(root, selector, text);
		expect(found, `${selector} "${text}"`).toBeDefined();
		return found as Found;
	});

export const heading = (root: ParentNode, name: string) => findByText(root, 'h2', name);

export const fill = async (root: ParentNode, label: string, value: string) => {
	const found = await findByText<HTMLLabelElement>(root, 'label', label);
	const input = found.control as HTMLInputElement;
	Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
	input.dispatchEvent(new Event('input', { bubbles: true }));
};

export const settle = () =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, 20);
	});
