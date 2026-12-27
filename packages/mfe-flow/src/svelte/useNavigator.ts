import type { Navigator } from '../router/index.js';
import { useAppContext } from './appContext.js';

export const useNavigator = (): Navigator => useAppContext('useNavigator').navigator;
