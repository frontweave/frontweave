import { createContext, useContext, type ReactNode } from 'react';

export type Session = { userName: string };

type SessionProviderProps = Session & { children: ReactNode };

const SessionContext = createContext<Session | null>(null);

export const SessionProvider = ({ userName, children }: SessionProviderProps) => (
	<SessionContext value={{ userName }}>{children}</SessionContext>
);

export const useSession = (): Session => {
	const session = useContext(SessionContext);
	if (session === null) {
		throw new Error('useSession must be used inside a SessionProvider');
	}
	return session;
};
