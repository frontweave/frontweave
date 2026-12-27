import { configureStore } from '@reduxjs/toolkit';
import type { Platform } from '@demo/platform';
import { teamApi } from './teamApi';
import type { TeamExtra } from './teamBaseQuery';

export const createTeamStore = (platform: Platform) => {
	const extraArgument: TeamExtra = { platform };

	return configureStore({
		reducer: { [teamApi.reducerPath]: teamApi.reducer },
		middleware: (getDefaultMiddleware) =>
			getDefaultMiddleware({ thunk: { extraArgument } }).concat(teamApi.middleware),
		devTools: { name: 'team' },
	});
};
