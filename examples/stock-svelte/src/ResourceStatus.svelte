<script lang="ts">
	import StockTitle from './StockTitle.svelte';

	let { status, onRetry }: { status: 'loading' | 'notFound' | 'failed'; onRetry: () => void } = $props();
</script>

{#if status === 'loading'}
	<p role="status">Chargement</p>
{:else if status === 'notFound'}
	<StockTitle>Introuvable</StockTitle>
{:else}
	<p role="alert">Erreur de chargement</p>
	<button class="ui-button" type="button" onclick={onRetry}>Réessayer</button>
{/if}
