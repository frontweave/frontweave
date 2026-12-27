import type { Currency, SessionUser } from '@demo/platform';
import type { Store } from 'mfe-flow/store';
import CurrencySelect from './CurrencySelect';
import styles from './Header.module.css';
import ThemeToggle from './ThemeToggle';

type HeaderProps = { user: SessionUser; currency: Store<Currency>; onLogout(): void };

const Header = ({ user, currency, onLogout }: HeaderProps) => (
	<header>
		<h1 className={styles.title}>mfe-flow multi-framework</h1>
		<p data-testid="session-user">{`${user.firstName} ${user.lastName} (${user.role})`}</p>
		<div className="ui-actions">
			<CurrencySelect currency={currency} />
			<ThemeToggle />
			<button type="button" className="ui-button" onClick={onLogout}>
				Se déconnecter
			</button>
		</div>
	</header>
);

export default Header;
