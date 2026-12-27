import type { RegisteredPlatform } from '../index.js';
import { useAppContext } from './appContext.js';

export const usePlatform = (): RegisteredPlatform => useAppContext('usePlatform').platform;
