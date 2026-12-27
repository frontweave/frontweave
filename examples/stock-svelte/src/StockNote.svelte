<script lang="ts">
	import { useLeaveGuard } from 'frontweave/svelte';
	import LeaveDialog from './LeaveDialog.svelte';

	let draft = $state('');
	let savedText = $state('');
	let isSaved = $state(false);
	const leave = useLeaveGuard(() => draft !== savedText);

	const save = (): void => {
		savedText = draft;
		isSaved = true;
	};
</script>

<label>
	Note
	<textarea class="ui-input" bind:value={draft} oninput={() => (isSaved = false)}></textarea>
</label>
<button type="button" class="ui-button" onclick={save}>Enregistrer la note</button>
{#if isSaved}
	<p role="status">Note enregistrée</p>
{/if}
{#if leave.isBlocked}
	<LeaveDialog onStay={leave.cancel} onLeave={leave.proceed} />
{/if}
