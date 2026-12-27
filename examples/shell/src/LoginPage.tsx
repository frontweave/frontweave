import { useState, type FormEvent } from 'react';
import { HttpError, type SessionController } from '@demo/platform';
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
			<form className="ui-card" onSubmit={handleSubmit}>
				<label htmlFor="login-username">Identifiant</label>
				<input
					id="login-username"
					className="ui-input"
					autoComplete="username"
					value={username}
					onChange={(event) => setUsername(event.target.value)}
				/>
				<label htmlFor="login-password">Mot de passe</label>
				<input
					id="login-password"
					className="ui-input"
					type="password"
					autoComplete="current-password"
					value={password}
					onChange={(event) => setPassword(event.target.value)}
				/>
				<button type="submit" className="ui-button">
					Se connecter
				</button>
			</form>
			{error !== undefined && <p role="alert" className="ui-alert">{error}</p>}
			<DemoAccountButtons onSelect={attempt} />
		</>
	);
};

export default LoginPage;
