import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type LeaveDialogProps = { open: boolean; onStay(): void; onLeave(): void };

const LeaveDialog = ({ open, onStay, onLeave }: LeaveDialogProps) => (
	<AlertDialog open={open}>
		<AlertDialogContent
			onEscapeKeyDown={(event) => {
				event.preventDefault();
				onStay();
			}}
		>
			<AlertDialogHeader>
				<AlertDialogTitle>Modifications non enregistrées</AlertDialogTitle>
				<AlertDialogDescription>Vous avez des modifications non enregistrées.</AlertDialogDescription>
			</AlertDialogHeader>
			<AlertDialogFooter>
				<AlertDialogCancel onClick={onStay}>Rester</AlertDialogCancel>
				<AlertDialogAction variant="destructive" onClick={onLeave}>
					Quitter sans enregistrer
				</AlertDialogAction>
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
);

export default LeaveDialog;
