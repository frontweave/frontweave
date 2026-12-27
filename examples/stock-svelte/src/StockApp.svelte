<script lang="ts">
	import type { PlatformProps } from '@demo/platform';
	import type { Navigator } from 'mfe-flow/router';
	import { createCurrentPath, createStoreValue } from 'mfe-flow/svelte';
	import StockCategory from './StockCategory.svelte';
	import StockDetail from './StockDetail.svelte';
	import StockSearch from './StockSearch.svelte';
	import StockTitle from './StockTitle.svelte';
	import { matchRoute } from './route';

	let { navigator, platform }: { navigator: Navigator } & PlatformProps = $props();

	const currentPath = createCurrentPath(navigator);
	const route = $derived(matchRoute(currentPath.current));
	const sessionState = createStoreValue(platform.session.state);
	const firstName = $derived(sessionState.current.status === 'authenticated' ? sessionState.current.user.firstName : '');
	let count = $state(0);
</script>

<section class="ui-card" data-testid="stock-app">
	<p>Framework : Svelte</p>
	<p data-testid="stock-user">{firstName}</p>
	<button type="button" class="ui-button" onclick={() => (count += 1)}>Compteur : {count}</button>
	{#if route.name === 'search'}
		<StockSearch {navigator} {platform} query={route.query} />
	{:else if route.name === 'category'}
		<StockCategory {navigator} {platform} slug={route.slug} />
	{:else if route.name === 'product'}
		<StockDetail {navigator} {platform} id={route.id} tab={route.tab} />
	{:else}
		<StockTitle>Introuvable</StockTitle>
	{/if}
</section>

<style>
	section {
		border: 2px solid #7c3aed;
		margin-top: 1rem;
		padding: 1rem;
	}
</style>
