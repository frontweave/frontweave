import { useId } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const SERVICES = ['Ventes', 'Support', 'Technique'] as const;

export type Service = (typeof SERVICES)[number];

export const DEFAULT_SERVICE: Service = 'Ventes';

const isService = (value: string): value is Service => SERVICES.some((service) => service === value);

type ServiceSelectProps = { value: Service; onValueChange(service: Service): void };

const ServiceSelect = ({ value, onValueChange }: ServiceSelectProps) => {
	const id = useId();

	const handleValueChange = (next: string) => {
		if (isService(next)) {
			onValueChange(next);
		}
	};

	return (
		<div className="team:grid team:gap-2">
			<Label htmlFor={id}>Service</Label>
			<Select value={value} onValueChange={handleValueChange}>
				<SelectTrigger id={id} className="team:w-full">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{SERVICES.map((service) => (
						<SelectItem key={service} value={service}>
							{service}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
};

export default ServiceSelect;
