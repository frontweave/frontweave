import type { ChangeEvent } from 'react';
import type { Currency } from '@demo/platform';
import { useStore } from 'mfe-flow/react';
import type { Store } from 'mfe-flow/store';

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
			<label htmlFor="currency">Devise</label>
			<select id="currency" value={selected} onChange={handleChange}>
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
