import { useAppContext } from './appContext.js';

export const usePortalContainer = (): HTMLElement => useAppContext('usePortalContainer').portalContainer;
