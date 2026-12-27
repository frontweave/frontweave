type LeaveDialogProps = { onStay(): void; onLeave(): void };

const LeaveDialog = ({ onStay, onLeave }: LeaveDialogProps) => (
	<div role="alertdialog" aria-label="Modifications non enregistrées" className="ui-card">
		<p>Vous avez des modifications non enregistrées.</p>
		<button type="button" className="ui-button" onClick={onStay}>
			Rester
		</button>
		<button type="button" className="ui-button" onClick={onLeave}>
			Quitter sans enregistrer
		</button>
	</div>
);

export default LeaveDialog;
