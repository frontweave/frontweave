<script lang="ts">
	import type { Navigator } from 'mfe-flow/router';
	import { createCurrentPath } from 'mfe-flow/svelte';
	import StockDetail from './StockDetail.svelte';
	import StockList from './StockList.svelte';

	let { navigator, userName }: { navigator: Navigator; userName: string } = $props();

	const currentPath = createCurrentPath(navigator);
	const url = $derived(new URL(currentPath.current, 'http://localhost'));
	const detailId = $derived(url.pathname.match(/^\/([^/]+)$/)?.[1]);
	let count = $state(0);
</script>

<section data-testid="stock-app">
	<p>Framework : Svelte</p>
	<p data-testid="stock-user">{userName}</p>
	<button type="button" onclick={() => (count += 1)}>Compteur : {count}</button>
	{#if url.pathname === '/'}
		<StockList {navigator} />
	{:else if detailId !== undefined}
		<StockDetail {navigator} id={detailId} tab={url.searchParams.get('tab') ?? 'aucun'} />
	{:else}
		<h2>Introuvable</h2>
	{/if}
</section>

<style>
	section {
		border: 2px solid #7c3aed;
		margin-top: 1rem;
		padding: 1rem;
	}
</style>
