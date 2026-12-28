<script lang="ts">
	import { runtime } from '$lib/mock/album';
	import { library } from '$lib/mock/library.svelte';
	import { libraryColumns, playlists } from '$lib/mock/screens';
	import { menu } from '$lib/mock/menu.svelte';
	import { playlistMenu } from '$lib/mock/menus';
	import Control from '../Control.svelte';
	import HeroDownload from '../HeroDownload.svelte';
	import HeroPlay from '../HeroPlay.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Table from '../Table.svelte';

	let { id = 'quiet-hours' }: { id?: string } = $props();

	const list = $derived(library.list(id) ?? playlists[0]);
	const rows = $derived(library.songs(list.id));
	const ids = $derived(rows.map((track) => track.id));
	const total = $derived(rows.reduce((sum, track) => sum + track.length, 0));
	const count = $derived(`${rows.length} ${rows.length === 1 ? 'song' : 'songs'}`);
</script>

<PageScroll side={0}>
	<PageHero
		title={list.name}
		eyebrow="Playlist"
		cover={list.cover}
		fallback="list-music"
		accent
		band="cover"
		meta={total ? [list.owner, count, runtime(total)] : [list.owner, count]}
	>
		{#snippet actions()}
			<HeroPlay {ids} name={list.name} kind="Playlist" />
			<HeroDownload
				job={{
					key: `playlist-${list.id}`,
					subject: 'Playlist',
					name: list.name,
					cover: list.cover
				}}
				{ids}
			/>
			<Control
				variant="secondary"
				icon="ellipsis"
				title="More"
				selected={menu.owner === `hero-${list.id}`}
				onclick={(event: MouseEvent) =>
					menu.from(event.currentTarget as Element, `hero-${list.id}`, () => playlistMenu(list.id))}
			/>
		{/snippet}
	</PageHero>
	{#if rows.length}
		<Table
			columns={libraryColumns}
			{rows}
			playlist={list.id}
			origin={{ name: list.name, kind: 'Playlist' }}
		/>
	{/if}
</PageScroll>
