<script lang="ts">
	import { homeShelves, quickPicks, type Entry } from '$lib/mock/screens';
	import { route } from '$lib/mock/route.svelte';
	import EntryCard from '../EntryCard.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Rail from '../Rail.svelte';

	const key = (entry: Entry) => `${entry.kind}-${entry.id}`;
</script>

<PageScroll>
	<div class="feed">
		<Picks
			title="Quick picks"
			items={quickPicks}
			{key}
			vacancy="Like a few songs and they will show up here"
		>
			{#snippet row(entry)}
				<EntryCard {entry} />
			{/snippet}
		</Picks>

		<div class="shelves">
			{#each homeShelves as shelf (shelf.title)}
				<Rail
					title={shelf.title}
					items={shelf.entries}
					{key}
					onmore={shelf.recents ? () => route.go({ screen: 'history' }) : undefined}
				>
					{#snippet card(entry, width)}
						<EntryCard {entry} tile={width} counted />
					{/snippet}
				</Rail>
			{/each}
		</div>
	</div>
</PageScroll>

<style>
	.feed {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 28px;
	}

	.shelves {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}
</style>
