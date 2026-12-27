import type { Navigator } from '../router/types.js';
import { useAppContext } from './appContext.js';

export const useNavigator = (): Navigator => useAppContext('useNavigator').navigator;
