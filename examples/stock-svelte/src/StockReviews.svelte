<script lang="ts">
	import type { Review } from '@demo/platform';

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
