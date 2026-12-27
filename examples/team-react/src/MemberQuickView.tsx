import { useState } from 'react';
import type { Member } from '@demo/platform';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import ServiceSelect, { DEFAULT_SERVICE, type Service } from './ServiceSelect';
import { memberName } from './member';

type MemberQuickViewProps = { member: Member };

const MemberQuickView = ({ member }: MemberQuickViewProps) => {
	const [service, setService] = useState<Service>(DEFAULT_SERVICE);

	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button variant="outline">Aperçu rapide</Button>
			</SheetTrigger>
			<SheetContent showCloseButton={false}>
				<SheetHeader>
					<SheetTitle>Fiche rapide</SheetTitle>
					<SheetDescription>{memberName(member)}</SheetDescription>
				</SheetHeader>
				<div className="team:grid team:gap-4 team:p-4">
					<p>{member.email}</p>
					<ServiceSelect value={service} onValueChange={setService} />
				</div>
				<div className="team:flex team:justify-end team:p-4">
					<SheetClose asChild>
						<Button variant="outline">Fermer</Button>
					</SheetClose>
				</div>
			</SheetContent>
		</Sheet>
	);
};

export default MemberQuickView;
