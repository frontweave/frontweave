import { useState, type FormEvent } from 'react';
import { HttpError, type SessionController } from '@demo/platform';
import { Button } from '@/components/ui/button';
import DemoAccountButtons from './DemoAccountButtons';
import type { Credentials } from './demoAccounts';

type LoginPageProps = { controller: SessionController };

const toLoginError = (failure: unknown): string =>
	failure instanceof HttpError && failure.status >= 400 && failure.status < 500
		? 'Identifiants invalides'
		: 'Service indisponible';

const LoginPage = ({ controller }: LoginPageProps) => {
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState<string | undefined>(undefined);

	const attempt = (credentials: Credentials): void => {
		setError(undefined);
		void controller.login(credentials).catch((failure: unknown) => {
			setError(toLoginError(failure));
		});
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		attempt({ username, password });
	};

	return (
		<>
			<h2>Connexion</h2>
			<form className="flex max-w-sm flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground" onSubmit={handleSubmit}>
				<label htmlFor="login-username" className="text-sm font-medium">
					Identifiant
				</label>
				<input
					id="login-username"
					className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
					autoComplete="username"
					value={username}
					onChange={(event) => setUsername(event.target.value)}
				/>
				<label htmlFor="login-password" className="text-sm font-medium">
					Mot de passe
				</label>
				<input
					id="login-password"
					className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
					type="password"
					autoComplete="current-password"
					value={password}
					onChange={(event) => setPassword(event.target.value)}
				/>
				<Button type="submit">Se connecter</Button>
			</form>
			{error !== undefined && (
				<p role="alert" className="my-3 text-sm text-destructive">
					{error}
				</p>
			)}
			<DemoAccountButtons onSelect={attempt} />
		</>
	);
};

export default LoginPage;
