import { getInstance, type ModuleFederation } from '@module-federation/runtime';
import { RemoteLoadError } from './remoteLoadError.js';
import { normalizeUrl, registerRemote } from './remoteRegistration.js';
import type { RemoteDefinition, RemoteDefinitions, Remotes, RemotesOptions } from './types.js';

type RemoteSlot = {
	name: string;
	definition: RemoteDefinition;
	generation: number;
	stale: boolean;
};

const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 300;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const createSlots = (definitions: RemoteDefinitions): Map<string, RemoteSlot> =>
	new Map(
		Object.entries(definitions).map(([name, definition]): [string, RemoteSlot] => [
			name,
			{ name, definition, generation: 0, stale: false },
		]),
	);

export const createRemotes = (definitions: RemoteDefinitions, options: RemotesOptions = {}): Remotes => {
	const retries = options.retries ?? DEFAULT_RETRIES;
	const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
	const slots = createSlots(definitions);

	const register = (instance: ModuleFederation, slot: RemoteSlot, force: boolean): void => {
		slot.generation += 1;
		slot.stale = false;
		registerRemote(instance, slot.name, slot.definition, force);
	};

	const ensureRegistered = (instance: ModuleFederation, slot: RemoteSlot): void => {
		if (slot.generation === 0 || slot.stale) {
			register(instance, slot, slot.generation > 0);
		}
	};

	const loadWithRetries = async <Module>(
		instance: ModuleFederation,
		slot: RemoteSlot,
		module: string,
	): Promise<Module> => {
		let usedGeneration = slot.generation;
		let cause: unknown;
		for (let attempt = 0; attempt <= retries; attempt += 1) {
			if (attempt > 0) {
				await sleep(retryDelayMs);
				if (slot.generation === usedGeneration) {
					register(instance, slot, true);
				}
			}
			usedGeneration = slot.generation;
			try {
				const loaded = await instance.loadRemote<Module>(`${slot.name}/${module}`);
				if (loaded !== null) {
					return loaded;
				}
				cause = new Error(`${slot.name}/${module} resolved to null`);
			} catch (error) {
				cause = error;
			}
		}
		slot.stale = true;
		throw new RemoteLoadError(slot.name, module, cause);
	};

	const load = async <Module>(remote: string, module: string): Promise<Module> => {
		const slot = slots.get(remote);
		if (!slot) {
			throw new RemoteLoadError(remote, module, new Error(`Unknown remote "${remote}"`));
		}
		if (normalizeUrl(slot.definition.url) === '') {
			throw new RemoteLoadError(remote, module, new Error(`Remote "${remote}" has an empty url`));
		}
		const instance = getInstance();
		if (!instance) {
			throw new RemoteLoadError(
				remote,
				module,
				new Error('The mfeHost Vite plugin is missing: no Module Federation instance is available'),
			);
		}
		ensureRegistered(instance, slot);
		return loadWithRetries<Module>(instance, slot, module);
	};

	return { load };
};
