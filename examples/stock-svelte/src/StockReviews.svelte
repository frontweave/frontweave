<script lang="ts">
	import type { Review } from '@demo/platform';
	import StockNote from './StockNote.svelte';

	let { reviews }: { reviews: readonly Review[] } = $props();
</script>

<ul>
	{#each reviews as review}
		<li>
			<p>{review.reviewerName}, {review.rating}/5</p>
			<p>{review.comment}</p>
		</li>
	{/each}
</ul>
<StockNote />
