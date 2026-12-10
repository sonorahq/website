<script lang="ts">
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { shelf } from '$lib/mock/album';
	import { listenAgain, quickPicks } from '$lib/mock/screens';
	import { player } from '$lib/mock/player.svelte';
	import Card from '../Card.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Rail from '../Rail.svelte';

	const current = (id: string) => player.id === id;
</script>

<PageScroll>
	<div class="feed">
		<Picks title="Quick picks" items={quickPicks} key={(track) => track.id}>
			{#snippet row(track)}
				<Card
					title={track.title}
					meta={`Song · ${shelf.get(track.album)?.artist ?? track.artist}`}
					cover={track.cover}
					tint={current(track.id) ? 'var(--m-primary)' : ''}
					playing={current(track.id) && player.playing}
					onplay={() => player.select(track.id)}
					onpress={() => player.select(track.id)}
					oncontext={(event: MouseEvent) =>
						menu.at(event, `track-${track.id}`, () => trackMenu(track))}
				/>
			{/snippet}
		</Picks>

		<div class="shelves">
			<Rail title="Listen again" items={listenAgain} key={(track) => track.id}>
				{#snippet card(track, width)}
					<Card
						tile={width}
						flat
						weight={600}
						title={track.title}
						meta={track.artist}
						cover={track.cover}
						hue={shelf.get(track.album)?.tint}
						playing={current(track.id) && player.playing}
						onplay={() => player.select(track.id)}
						onpress={() => player.select(track.id)}
						oncontext={(event: MouseEvent) =>
							menu.at(event, `track-${track.id}`, () => trackMenu(track))}
					/>
				{/snippet}
			</Rail>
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
