import { demoAccounts, type Credentials } from './demoAccounts';

type DemoAccountButtonsProps = { onSelect(credentials: Credentials): void };

const DemoAccountButtons = ({ onSelect }: DemoAccountButtonsProps) => (
	<div>
		{demoAccounts.map(({ label, username, password }) => (
			<button key={username} type="button" className="ui-button" onClick={() => onSelect({ username, password })}>
				{label}
			</button>
		))}
	</div>
);

export default DemoAccountButtons;
