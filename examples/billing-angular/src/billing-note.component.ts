import { Component, signal } from '@angular/core';
import { injectLeaveGuard } from 'frontweave/angular-router';
import { BillingLeaveDialogComponent } from './billing-leave-dialog.component';

@Component({
	selector: 'app-billing-note',
	imports: [BillingLeaveDialogComponent],
	template: `
		<label>
			Note
			<textarea #note class="ui-input" [value]="draft()" (input)="edit(note.value)"></textarea>
		</label>
		<button type="button" class="ui-button" (click)="save()">Enregistrer la note</button>
		@if (isSaved()) {
			<p role="status">Note enregistrée</p>
		}
		@if (leaveGuard.isBlocked()) {
			<app-billing-leave-dialog (stay)="leaveGuard.cancel()" (leave)="leaveGuard.proceed()" />
		}
	`,
})
export class BillingNoteComponent {
	protected readonly draft = signal('');
	private readonly savedText = signal('');
	protected readonly isSaved = signal(false);
	protected readonly leaveGuard = injectLeaveGuard(() => this.draft() !== this.savedText());

	protected edit(text: string): void {
		this.draft.set(text);
		this.isSaved.set(false);
	}

	protected save(): void {
		this.savedText.set(this.draft());
		this.isSaved.set(true);
	}
}
