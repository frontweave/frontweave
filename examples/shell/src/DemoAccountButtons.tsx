import { Button } from '@/components/ui/button';
import { demoAccounts, type Credentials } from './demoAccounts';

type DemoAccountButtonsProps = { onSelect(credentials: Credentials): void };

const DemoAccountButtons = ({ onSelect }: DemoAccountButtonsProps) => (
	<div className="my-3 flex flex-wrap gap-3">
		{demoAccounts.map(({ label, username, password }) => (
			<Button key={username} variant="outline" onClick={() => onSelect({ username, password })}>
				{label}
			</Button>
		))}
	</div>
);

export default DemoAccountButtons;
