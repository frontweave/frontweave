import type { Currency, SessionUser } from '@demo/platform';
import type { Store } from 'frontweave/store';
import { Button } from '@/components/ui/button';
import CurrencySelect from './CurrencySelect';
import styles from './Header.module.css';
import ThemeMenu from './ThemeMenu';

type HeaderProps = { user: SessionUser; currency: Store<Currency>; onLogout(): void };

const Header = ({ user, currency, onLogout }: HeaderProps) => (
	<header className="flex items-center justify-between gap-3">
		<div className="flex items-center gap-3">
			<h1 className={styles.title}>frontweave multi-framework</h1>
			<p data-testid="session-user" className="text-sm text-muted-foreground">
				{`${user.firstName} ${user.lastName} (${user.role})`}
			</p>
		</div>
		<div className="flex items-center gap-3">
			<CurrencySelect currency={currency} />
			<ThemeMenu />
			<Button variant="outline" onClick={onLogout}>
				Se déconnecter
			</Button>
		</div>
	</header>
);

export default Header;
