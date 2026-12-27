import type { Navigator } from '../router/index.js';
import { injectFromApp } from './injectFromApp.js';
import { NAVIGATOR } from './navigatorToken.js';

export const injectNavigator = (): Navigator => injectFromApp(NAVIGATOR, 'injectNavigator');
