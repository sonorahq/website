<script lang="ts">
	import { albums, clock, type Album, type Track } from '$lib/mock/album';
	import { menu } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, trackMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { artists, engaged, popularOf } from '$lib/mock/screens';
	import { kinds, playRadio, listOf } from '$lib/mock/song';
	import { tools } from '$lib/mock/tools.svelte';
	import Card from '../Card.svelte';
	import Heading from '../Heading.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Rail from '../Rail.svelte';

	/** The page a genre of the search opens, a shelf of each kind of thing the catalogue has of it, or a few rows of each in lanes as its list view. */
	let { id = '' }: { id?: string } = $props();

	type Maker = (typeof artists)[number];

	/** The least width of a lane, the most that stand side by side and how many rows each has. */
	const LANE = 260;
	const LANES = 5;
	const ROWS = 3;

	let width = $state(0);
	const lanes = $derived(Math.min(Math.max(Math.floor(width / LANE), 1), LANES));
	const listed = $derived(tools.mode === 'List');

	const kind = $derived(kinds.find((one) => one.id === id) ?? kinds[0]);
	const held = $derived(albums.filter((album) => kind.albums.includes(album.id)));
	const songs = $derived(kind.albums.flatMap(listOf));
	const makers = $derived(
		artists.filter((artist) => held.some((album) => album.artist === artist.name))
	);

	function play(ids: string[], name: string, from: string) {
		if (engaged(name, from)) player.toggle();
		else player.play(ids, name, from);
	}
</script>

{#snippet song(track: Track)}
	<Card
		filled={listed}
		title={track.title}
		meta={track.artist}
		cover={track.cover}
		trailing={clock(track.length)}
		tint={player.id === track.id ? 'var(--m-primary)' : ''}
		playing={player.id === track.id && player.playing}
		onplay={() => playRadio(track)}
		onpress={() => playRadio(track)}
		oncontext={(event) => menu.at(event, `genre-${track.id}`, () => trackMenu(track))}
	/>
{/snippet}

{#snippet release(album: Album, tile = 0)}
	<Card
		flat={!!tile}
		filled={!tile}
		{tile}
		weight={tile ? 500 : 400}
		title={album.title}
		meta={album.artist}
		cover={album.cover}
		playing={engaged(album.title, 'Album') && player.playing}
		onplay={() =>
			play(
				listOf(album.id).map((track) => track.id),
				album.title,
				'Album'
			)}
		onpress={() => route.go({ screen: 'album', id: album.id })}
		oncontext={(event) => menu.at(event, `genre-${album.id}`, () => albumMenu(album.id))}
	/>
{/snippet}

{#snippet maker(artist: Maker, tile = 0)}
	<Card
		flat={!!tile}
		filled={!tile}
		circle
		centered={!!tile}
		{tile}
		title={artist.name}
		cover={artist.image}
		fallback="user-round"
		playing={engaged(artist.name, 'Artist') && player.playing}
		onplay={() =>
			play(
				popularOf(artist.id).map((track) => track.id),
				artist.name,
				'Artist'
			)}
		onpress={() => route.go({ screen: 'artist', id: artist.id })}
		oncontext={(event) => menu.at(event, `genre-${artist.id}`, () => artistMenu(artist.id))}
	/>
{/snippet}

<PageScroll bind:width>
	<div class="genre">
		<h1>{kind.name}</h1>
		{#if listed}
			{@const most = lanes * ROWS}
			<section>
				<Heading title="Songs" />
				<div class="lanes" style:--lanes={lanes}>
					{#each songs.slice(0, most) as track (track.id)}{@render song(track)}{/each}
				</div>
			</section>
			<section>
				<Heading title="Albums" />
				<div class="lanes" style:--lanes={lanes}>
					{#each held.slice(0, most) as album (album.id)}{@render release(album)}{/each}
				</div>
			</section>
			<section>
				<Heading title="Artists" />
				<div class="lanes" style:--lanes={lanes}>
					{#each makers.slice(0, most) as artist (artist.id)}{@render maker(artist)}{/each}
				</div>
			</section>
		{:else}
			<Picks title="Songs" items={songs} key={(track) => track.id} row={song} />
			<Rail title="Albums" items={held} key={(album) => album.id} card={release} />
			<Rail title="Artists" items={makers} key={(artist) => artist.id} tiles="faces" card={maker} />
		{/if}
	</div>
</PageScroll>

<style>
	.genre {
		display: flex;
		flex-direction: column;
		gap: 28px;
		min-width: 0;
	}

	section {
		display: flex;
		flex-direction: column;
		gap: 10.5px;
	}

	.lanes {
		display: grid;
		grid-template-columns: repeat(var(--lanes), minmax(0, 1fr));
		gap: 7px;
	}

	h1 {
		margin: 0;
		font-size: 30px;
		font-weight: 600;
		letter-spacing: normal;
		line-height: 1.618;
	}
</style>
