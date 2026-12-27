import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { accents, toAccent, useTheme, type Accent } from './useTheme';

const accentLabels: Record<Accent, string> = { neutral: 'Neutre', blue: 'Bleu', rose: 'Rose' };

const ThemeMenu = () => {
	const { dark, toggleDark, accent, selectAccent } = useTheme();

	const handleAccentChange = (value: string): void => {
		const next = toAccent(value);
		if (next !== undefined) {
			selectAccent(next);
		}
	};

	return (
		<>
			<Button variant="outline" onClick={toggleDark}>
				{dark ? 'Thème clair' : 'Thème sombre'}
			</Button>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="outline">Style</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuRadioGroup value={accent} onValueChange={handleAccentChange}>
						{accents.map((option) => (
							<DropdownMenuRadioItem key={option} value={option}>
								{accentLabels[option]}
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				</DropdownMenuContent>
			</DropdownMenu>
		</>
	);
};

export default ThemeMenu;
