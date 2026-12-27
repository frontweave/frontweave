<script lang="ts">
	let { onStay, onLeave }: { onStay: () => void; onLeave: () => void } = $props();
</script>

<div role="alertdialog" aria-label="Modifications non enregistrées" class="ui-card">
	<p>Vous avez des modifications non enregistrées.</p>
	<button type="button" class="ui-button" onclick={onStay}>Rester</button>
	<button type="button" class="ui-button" onclick={onLeave}>Quitter sans enregistrer</button>
</div>
