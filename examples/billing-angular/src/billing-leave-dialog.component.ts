import { Component, output } from '@angular/core';

@Component({
	selector: 'app-billing-leave-dialog',
	template: `
		<div role="alertdialog" aria-label="Modifications non enregistrées" class="ui-card">
			<p>Vous avez des modifications non enregistrées.</p>
			<button type="button" class="ui-button" (click)="stay.emit()">Rester</button>
			<button type="button" class="ui-button" (click)="leave.emit()">Quitter sans enregistrer</button>
		</div>
	`,
})
export class BillingLeaveDialogComponent {
	readonly stay = output<void>();
	readonly leave = output<void>();
}
