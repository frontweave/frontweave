import { useEffect, useState } from 'react';

const ThemeToggle = () => {
	const [dark, setDark] = useState(false);

	useEffect(() => {
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
	}, [dark]);

	return (
		<button type="button" className="ui-button" onClick={() => setDark((value) => !value)}>
			{dark ? 'Thème clair' : 'Thème sombre'}
		</button>
	);
};

export default ThemeToggle;
