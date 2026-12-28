<script lang="ts">
	import Control from './Control.svelte';
	import PageDots from './PageDots.svelte';

	/**
	 * The page dots of a deck and the two round arrows after them. A deck of one page draws none of
	 * it, and an arrow with nowhere to go is spent.
	 */
	let {
		pages,
		at = 0,
		label = '',
		previous = null,
		next = null,
		onturn
	}: {
		pages: number;
		/** The page the deck stands on, by fractions as it moves between two. */
		at?: number;
		/** What screen readers hear the pages belong to. */
		label?: string;
		/** The pages the arrows go to, counted from 0. */
		previous?: number | null;
		next?: number | null;
		onturn: (page: number) => void;
	} = $props();
</script>

{#if pages > 1}
	<div class="pager">
		<PageDots {pages} {at} {label} onpick={onturn} />
		<span class="arrows">
			<Control
				icon="chevron-left"
				title="Previous"
				variant="secondary"
				small
				size={26}
				swap="snap"
				disabled={previous === null}
				onclick={() => previous !== null && onturn(previous)}
			/>
			<Control
				icon="chevron-right"
				title="Next"
				variant="secondary"
				small
				size={26}
				swap="snap"
				disabled={next === null}
				onclick={() => next !== null && onturn(next)}
			/>
		</span>
	</div>
{/if}

<style>
	.pager {
		display: flex;
		flex: none;
		align-items: center;
		gap: 12px;
	}

	.arrows {
		display: flex;
		gap: 6px;
	}
</style>
