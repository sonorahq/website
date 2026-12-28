<script lang="ts">
	import { clock, shelf, type Track } from '$lib/mock/album';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { listOf } from '$lib/mock/song';
	import Card from '../Card.svelte';
	import Heading from '../Heading.svelte';

	/** Where a song stands on its album: the songs around it, numbered as the album has them. */
	let { track }: { track: Track } = $props();

	/** How many songs show, and how many of them come before the open one. */
	const SHOWN = 9;
	const BEFORE = 4;

	const album = $derived(shelf.get(track.album));
	const songs = $derived(listOf(track.album));
	const start = $derived(
		Math.max(
			Math.min(songs.findIndex((song) => song.id === track.id) - BEFORE, songs.length - SHOWN),
			0
		)
	);

	/** Plays the album on from `song`, or pauses it when it is the song playing. */
	function play(song: Track) {
		if (player.id === song.id) return player.toggle();
		player.play(
			songs.slice(songs.indexOf(song)).map((one) => one.id),
			album?.title ?? '',
			'Album'
		);
	}
</script>

<section>
	<Heading
		title="On {album?.title}"
		onmore={() => route.go({ screen: 'album', id: track.album })}
	/>
	<div class="rows">
		{#each songs.slice(start, start + SHOWN) as song, at (song.id)}
			<Card
				number={String(start + at + 1)}
				title={song.title}
				trailing={clock(song.length)}
				chosen={song.id === track.id}
				tint={player.id === song.id ? 'var(--m-primary)' : ''}
				playing={player.id === song.id && player.playing}
				onplay={() => play(song)}
				onpress={() => play(song)}
				oncontext={(event) => menu.at(event, `place-${song.id}`, () => trackMenu(song))}
			/>
		{/each}
	</div>
</section>

<style>
	section {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 10.5px;
		min-width: 0;
		/* the title keeps the whole of its line, which a shelf's hangs out of */
		padding-top: 5.5px;
	}

	/* the rows' fill reaches past the page's edge so their text lines up with it */
	.rows {
		--card-round: var(--m-round-row);
		display: flex;
		flex-direction: column;
		gap: 3.5px;
		margin-inline: -8px;
	}
</style>
