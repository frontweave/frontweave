<script lang="ts">
	import type { Navigator } from 'mfe-flow/router';

	let { navigator, id, tab }: { navigator: Navigator; id: string; tab: string } = $props();
</script>

<h2>Stock {id}</h2>
<p data-testid="stock-tab">{tab}</p>
<a href={navigator.createHref(`/${id}?tab=historique`)}>Historique</a>
<a href={navigator.createHref('/')}>Retour à la liste</a>
<a href={`/billing/${id}`}>Voir dans le remote suivant</a>
