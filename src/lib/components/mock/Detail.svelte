<script lang="ts">
	import { menu } from '$lib/mock/menu.svelte';
	import { albumMenu } from '$lib/mock/menus';
	import { album as first, albums, records, runtime, shelf } from '$lib/mock/album';
	import { route } from '$lib/mock/route.svelte';
	import { albumColumns, albumsOf, artists, versionsOf, type Entry } from '$lib/mock/screens';
	import { library } from '$lib/mock/library.svelte';
	import Control from './Control.svelte';
	import EntryCard from './EntryCard.svelte';
	import HeroDownload from './HeroDownload.svelte';
	import HeroPlay from './HeroPlay.svelte';
	import PageHero from './PageHero.svelte';
	import PageScroll from './PageScroll.svelte';
	import Rail from './Rail.svelte';
	import Table from './Table.svelte';

	let { id = 'airs' }: { id?: string } = $props();

	const album = $derived(shelf.get(id) ?? first);
	const rows = $derived(records.get(id) ?? []);
	const total = $derived(rows.reduce((sum, track) => sum + track.length, 0));
	const ids = $derived(rows.map((track) => track.id));
	const meta = $derived([
		album.artist,
		album.date ?? album.released,
		`${rows.length} ${rows.length === 1 ? 'song' : 'songs'}`,
		runtime(total)
	]);
	const notices = $derived(album.label ? [`℗ ${album.label}`] : []);
	const artist = $derived(artists.find((one) => one.name === album.artist));

	const covers = (list: { id: string }[]): Entry[] =>
		list.map((entry) => ({ kind: 'album', id: entry.id }));
	const versions = $derived(versionsOf(album.id));
	const own = $derived(
		artist ? albumsOf(artist.id).filter((entry) => entry.id !== (album.version ?? album.id)) : []
	);
	/** More of the artist's own releases where they have some, or else what a listener may like as well. */
	const alike = $derived(
		own.length > 1
			? { title: `More by ${album.artist}`, entries: covers(own) }
			: {
					title: 'You might also like',
					entries: covers(
						albums.filter(
							(entry) =>
								entry.artist !== album.artist && entry.release === 'Album' && !entry.version
						)
					)
				}
	);
	const kin = $derived(
		artists
			.filter((one) => one.name !== album.artist)
			.map((one): Entry => ({ kind: 'artist', id: one.id }))
	);
	const key = (entry: Entry) => entry.id;
</script>

<PageScroll side={0}>
	<PageHero
		title={album.title}
		eyebrow={album.release}
		cover={album.cover}
		band="cover"
		{meta}
		onlead={artist && (() => route.go({ screen: 'artist', id: artist.id }))}
	>
		{#snippet actions()}
			<HeroPlay {ids} name={album.title} kind="Album" />
			<Control
				variant="secondary"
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
				{ids}
			/>
			<Control
				variant="secondary"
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
		{#if versions.length}
			<Rail title="Other versions" items={covers(versions)} {key}>
				{#snippet card(entry, width)}<EntryCard {entry} tile={width} />{/snippet}
			</Rail>
		{/if}
		<Rail title={alike.title} items={alike.entries} {key}>
			{#snippet card(entry, width)}<EntryCard {entry} tile={width} />{/snippet}
		</Rail>
		<Rail title="Similar artists" items={kin} {key}>
			{#snippet card(entry, width)}<EntryCard {entry} tile={width} />{/snippet}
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
