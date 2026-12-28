<script lang="ts">
	import { runtime } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { artistColumns, artists, songsCover, songsOf } from '$lib/mock/screens';
	import HeroPlay from '../HeroPlay.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Table from '../Table.svelte';

	/** Every song of an artist by release, newest first, or the liked ones among them. */
	let {
		id = 'chopin',
		favorites = false
	}: {
		id?: string;
		/** Narrows the page down to the songs the listener likes. */
		favorites?: boolean;
	} = $props();

	const artist = $derived(artists.find((one) => one.id === id) ?? artists[0]);
	const rows = $derived(songsOf(artist.id).filter((track) => !favorites || player.likes(track.id)));
	const total = $derived(rows.reduce((sum, track) => sum + track.length, 0));
	const count = $derived(`${rows.length} ${rows.length === 1 ? 'song' : 'songs'}`);
	const title = $derived(favorites ? 'Your favorite songs' : 'Songs');
	const cover = $derived(favorites ? (rows[0]?.cover ?? '') : songsCover(artist.id));
</script>

<PageScroll side={0}>
	<PageHero
		{title}
		{cover}
		fallback="music"
		band={cover ? 'cover' : null}
		meta={total ? [artist.name, count, runtime(total)] : [artist.name, count]}
		onlead={() => route.go({ screen: 'artist', id: artist.id })}
	>
		{#snippet actions()}
			<HeroPlay ids={rows.map((track) => track.id)} name="{artist.name} · {title}" kind="Artist" />
		{/snippet}
	</PageHero>
	{#if rows.length}
		<Table
			columns={artistColumns}
			{rows}
			artist={artist.name}
			origin={{ name: `${artist.name} · ${title}`, kind: 'Artist' }}
		/>
	{:else}
		<p>{favorites ? 'No favorites yet' : 'Nothing to play from this artist yet'}</p>
	{/if}
</PageScroll>

<style>
	p {
		margin: 0;
		padding: 7px 24px;
		color: var(--m-muted-foreground);
	}
</style>
