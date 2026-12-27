import { injectFromApp } from './injectFromApp.js';
import { PORTAL_CONTAINER } from './portalContainerToken.js';

export const injectPortalContainer = (): HTMLElement => injectFromApp(PORTAL_CONTAINER, 'injectPortalContainer');
