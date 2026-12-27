import { Injectable, signal } from '@angular/core';
import type { Platform } from '@demo/platform';

@Injectable({ providedIn: 'root' })
export class PlatformService {
	private readonly platformState = signal<Platform | undefined>(undefined);
	private readonly ready: Promise<Platform>;
	private resolveReady?: (platform: Platform) => void;

	constructor() {
		this.ready = new Promise<Platform>((resolve) => {
			this.resolveReady = resolve;
		});
	}

	provide(platform: Platform): void {
		this.platformState.set(platform);
		this.resolveReady?.(platform);
	}

	whenReady(): Promise<Platform> {
		return this.ready;
	}

	current(): Platform {
		const platform = this.platformState();
		if (platform === undefined) {
			throw new Error('Platform is not provided yet');
		}
		return platform;
	}
}
