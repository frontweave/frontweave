import type { RegisteredPlatform } from '../index.js';
import { injectFromApp } from './injectFromApp.js';
import { PLATFORM } from './platformToken.js';

export const injectPlatform = (): RegisteredPlatform => injectFromApp(PLATFORM, 'injectPlatform');
