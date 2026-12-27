import { InjectionToken } from '@angular/core';
import type { Navigator } from '../router/index.js';

export const NAVIGATOR = new InjectionToken<Navigator>('NAVIGATOR');
