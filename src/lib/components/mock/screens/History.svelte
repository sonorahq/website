<script lang="ts">
	import { clock } from '$lib/mock/album';
	import { historyColumns, played } from '$lib/mock/screens';
	import Control from '../Control.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Table from '../Table.svelte';

	const total = played.reduce((sum, track) => sum + track.length, 0);
</script>

<PageScroll side={0}>
	<PageHero
		title="Recents"
		eyebrow="Playlist"
		fallback="rotate-ccw-clock"
		accent
		band="accent"
		meta={[`${played.length} songs`, clock(total)]}
	>
		{#snippet actions()}
			<Control variant="outline" icon="trash-2" label="Clear history" />
		{/snippet}
	</PageHero>
	<Table
		columns={historyColumns}
		rows={played}
		history
		origin={{ name: 'Recents', kind: 'Playlist' }}
	/>
</PageScroll>
