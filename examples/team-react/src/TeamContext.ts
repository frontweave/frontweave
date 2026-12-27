import { createContext, useContext } from 'react';
import type { Platform } from '@demo/platform';
import type { Navigator } from 'mfe-flow/router';

export type TeamContextValue = { platform: Platform; navigator: Navigator };

export const TeamContext = createContext<TeamContextValue | undefined>(undefined);

export const useTeam = (): TeamContextValue => {
	const value = useContext(TeamContext);
	if (value === undefined) {
		throw new Error('Team pages must be rendered inside TeamApp');
	}
	return value;
};
