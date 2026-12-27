import type { ChangeEvent } from 'react';
import type { Currency } from '@demo/platform';
import { useStore } from 'frontweave/react';
import type { Store } from 'frontweave/store';

const currencies: readonly Currency[] = ['EUR', 'USD'];

const toCurrency = (value: string): Currency | undefined => currencies.find((currency) => currency === value);

type CurrencySelectProps = { currency: Store<Currency> };

const CurrencySelect = ({ currency }: CurrencySelectProps) => {
	const selected = useStore(currency);

	const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
		const next = toCurrency(event.target.value);
		if (next !== undefined) {
			currency.set(next);
		}
	};

	return (
		<>
			<label htmlFor="currency" className="text-sm">
				Devise
			</label>
			<select
				id="currency"
				className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
				value={selected}
				onChange={handleChange}
			>
				{currencies.map((option) => (
					<option key={option} value={option}>
						{option}
					</option>
				))}
			</select>
		</>
	);
};

export default CurrencySelect;
