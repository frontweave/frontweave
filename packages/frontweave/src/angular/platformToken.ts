import { InjectionToken } from '@angular/core';
import type { RegisteredPlatform } from '../index.js';

export const PLATFORM: InjectionToken<RegisteredPlatform> = new InjectionToken<RegisteredPlatform>('PLATFORM');
