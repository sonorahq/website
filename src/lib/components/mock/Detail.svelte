<script lang="ts">
	import { menu } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu } from '$lib/mock/menus';
	import { album as first, albums, records, runtime, shelf } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { albumColumns, artists, engaged } from '$lib/mock/screens';
	import { library } from '$lib/mock/library.svelte';
	import Card from './Card.svelte';
	import Control from './Control.svelte';
	import HeroDownload from './HeroDownload.svelte';
	import PageHero from './PageHero.svelte';
	import PageScroll from './PageScroll.svelte';
	import Rail from './Rail.svelte';
	import Table from './Table.svelte';

	let { id = 'airs' }: { id?: string } = $props();

	const album = $derived(shelf.get(id) ?? first);
	const rows = $derived(records.get(id) ?? []);
	const total = $derived(rows.reduce((sum, track) => sum + track.length, 0));
	const mine = $derived(rows.some((track) => track.id === player.id));
	const holding = $derived(mine && player.playing);
	const meta = $derived([album.artist, album.released, `${rows.length} songs`, runtime(total)]);
	const notices = $derived(album.label ? [`℗ ${album.label}`] : []);

	const alike = $derived(albums.filter((entry) => entry.id !== album.id));
	const kin = $derived(artists.filter((artist) => artist.name !== album.artist));
	const playingAlbum = (entry: string) =>
		player.playing && engaged(shelf.get(entry)?.title ?? '', 'Album');
	const playAlbum = (entry: (typeof albums)[number]) => {
		const listed = records.get(entry.id) ?? [];
		if (engaged(entry.title, 'Album')) player.toggle();
		else
			player.play(
				listed.map((track) => track.id),
				entry.title,
				'Album'
			);
	};
</script>

<PageScroll side={0}>
	<PageHero
		title={album.title}
		eyebrow={album.eyebrow ?? 'Album'}
		cover={album.cover}
		band="cover"
		{meta}
	>
		{#snippet actions()}
			<Control
				variant="filled"
				icon={holding ? 'pause-filled' : 'play-filled'}
				label={holding ? 'Pause' : 'Play'}
				wide
				onclick={() => {
					if (holding) player.pause();
					else if (mine) player.resume();
					else
						player.play(
							rows.map((track) => track.id),
							album.title,
							'Album'
						);
				}}
			/>
			<Control
				variant="outline"
				icon="shuffle"
				title="Shuffle"
				onclick={() => player.playShuffled()}
			/>
			<Control
				variant="outline"
				icon={library.saved(album.id) ? 'heart-filled' : 'heart'}
				title={library.saved(album.id) ? 'Remove from Favorites' : 'Add to Favorites'}
				tint={library.saved(album.id) ? 'primary' : ''}
				onclick={() => library.toggle(album.id)}
			/>
			<HeroDownload
				job={{
					key: `album-${album.id}`,
					subject: 'Album',
					name: album.title,
					cover: album.cover
				}}
				ids={rows.map((track) => track.id)}
			/>
			<Control
				icon="ellipsis"
				title="More"
				selected={menu.owner === `hero-${album.id}`}
				onclick={(event: MouseEvent) =>
					menu.from(event.currentTarget as Element, `hero-${album.id}`, () => albumMenu(album.id))}
			/>
		{/snippet}
	</PageHero>

	<Table
		columns={albumColumns}
		{rows}
		album={album.id}
		origin={{ name: album.title, kind: 'Album' }}
	/>

	{#if notices.length}
		<div class="notices">
			{#each notices as line (line)}
				<span>{line}</span>
			{/each}
		</div>
	{/if}

	<div class="rails">
		<Rail title="You might also like" items={alike} key={(entry) => entry.id}>
			{#snippet card(entry, width)}
				<Card
					tile={width}
					flat
					weight={600}
					underline
					title={entry.title}
					meta="{entry.released} · {entry.artist}"
					cover={entry.cover}
					hue={entry.tint}
					playing={playingAlbum(entry.id)}
					onplay={() => playAlbum(entry)}
					onpress={() => route.go({ screen: 'album', id: entry.id })}
					oncontext={(event: MouseEvent) =>
						menu.at(event, `album-${entry.id}`, () => albumMenu(entry.id))}
				/>
			{/snippet}
		</Rail>
		<Rail title="Similar artists" items={kin} key={(artist) => artist.id}>
			{#snippet card(artist, width)}
				<Card
					tile={width}
					flat
					circle
					weight={600}
					underline
					title={artist.name}
					meta="Artist"
					fallback="user-round"
					cover={artist.image}
					onpress={() => route.go({ screen: 'artist', id: artist.id })}
					oncontext={(event: MouseEvent) =>
						menu.at(event, `artist-${artist.id}`, () => artistMenu(artist.id))}
				/>
			{/snippet}
		</Rail>
	</div>
</PageScroll>

<style>
	.notices {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 3.5px;
		min-width: 0;
		padding: 7px 16px 0;
		font-size: 11px;
		color: var(--m-muted-foreground);
	}

	.rails {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 35px;
		padding: 35px 24px 0;
	}
</style>
