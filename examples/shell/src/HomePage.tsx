import { useState } from 'react';
import type { Platform } from '@demo/platform';
import type { Navigator } from 'frontweave/router';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet';
import RemotePopupLayer from './RemotePopupLayer';
import PreviewWidget, { type PreviewName } from './PreviewWidget';

type HomePageProps = { navigator: Navigator; platform: Platform };

const HomePage = ({ navigator, platform }: HomePageProps) => {
	const [open, setOpen] = useState(false);
	const [remotePopupOpen, setRemotePopupOpen] = useState(false);
	const [opening, setOpening] = useState(0);
	const [preview, setPreview] = useState<PreviewName>('stock');

	const openPreview = (name: PreviewName): void => {
		setPreview(name);
		setOpening((current) => current + 1);
		setOpen(true);
	};

	return (
		<>
			<h2>Accueil</h2>
			<div className="my-3 flex flex-wrap items-center gap-3">
				<Button variant="outline" onClick={() => openPreview('stock')}>
					Aperçu du stock
				</Button>
				<Button variant="outline" onClick={() => openPreview('orders')}>
					Aperçu de la commande 1
				</Button>
				<Button variant="outline" onClick={() => openPreview('team')}>
					Modifier un membre
				</Button>
			</div>
			<Sheet key={opening} open={open} onOpenChange={setOpen}>
				<SheetContent
					side="right"
					showCloseButton={false}
					className="overflow-y-auto data-[side=right]:sm:max-w-xl"
				>
					<SheetHeader>
						<SheetTitle>Aperçu</SheetTitle>
						<SheetDescription>Application distante affichée dans un panneau.</SheetDescription>
					</SheetHeader>
					<div className="px-4">
						<PreviewWidget
							preview={preview}
							navigator={navigator}
							platform={platform}
							onPopupOpenChange={setRemotePopupOpen}
						/>
						{remotePopupOpen && <RemotePopupLayer />}
					</div>
					<SheetFooter>
						<SheetClose asChild>
							<Button variant="outline">Fermer</Button>
						</SheetClose>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</>
	);
};

export default HomePage;
