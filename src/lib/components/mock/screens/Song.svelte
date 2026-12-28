<script lang="ts">
	import { catalogue, clock, shelf } from '$lib/mock/album';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { library } from '$lib/mock/library.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { songMenu, trackMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { playlists } from '$lib/mock/screens';
	import {
		artistOf,
		creditsOf,
		factsOf,
		historyOf,
		kindsOf,
		playRadio,
		short,
		similarTo,
		listOf,
		startRadio
	} from '$lib/mock/song';
	import Card from '../Card.svelte';
	import Control from '../Control.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Credits from '../song/Credits.svelte';
	import FinePrint from '../song/FinePrint.svelte';
	import Place from '../song/Place.svelte';
	import Waveform from '../song/Waveform.svelte';
	import Yours from '../song/Yours.svelte';

	/** The page of one song: its place on its album, who made it, what the listener did with it and songs like it. */
	let { id = 'n2', room = 729 }: { id?: string; room?: number } = $props();

	/** The desktop's `Room::Wide`, from which the credits stand beside the album. */
	const WIDE = 740;

	const track = $derived(catalogue.get(id) ?? [...catalogue.values()][0]);
	const album = $derived(shelf.get(track.album));
	const artist = $derived(artistOf(track.artist));
	const credits = $derived(creditsOf(track));
	const similar = $derived(similarTo(track));
	const placed = $derived(listOf(track.album).length > 1);
	const mine = $derived(
		historyOf(track).plays > 0 ||
			player.likes(track.id) ||
			downloads.state(track.id) === 'done' ||
			playlists.some((list) => library.holds(list.id, track.id))
	);
	const sided = $derived(credits.length > 0 || mine);
	const wide = $derived(room >= WIDE && sided);
	const current = $derived(player.id === track.id);
	const holding = $derived(current && player.playing);
	const loved = $derived(player.likes(track.id));

	/** Plays this song alone, or pauses and resumes it while it is the one playing. */
	function play() {
		if (current) player.toggle();
		else player.play([track.id], track.title, 'Song');
	}
</script>

{#snippet more()}
	<Picks title="More like this" items={similar} key={(song) => song.id} rows={3}>
		{#snippet row(song)}
			<Card
				title={song.title}
				meta={song.artist}
				cover={song.cover}
				trailing={clock(song.length)}
				tint={player.id === song.id ? 'var(--m-primary)' : ''}
				playing={player.id === song.id && player.playing}
				onplay={() => playRadio(song)}
				onpress={() => playRadio(song)}
				oncontext={(event) => menu.at(event, `similar-${song.id}`, () => trackMenu(song))}
			/>
		{/snippet}
	</Picks>
{/snippet}

<PageScroll side={0}>
	<PageHero
		title={track.title}
		eyebrow="Song"
		cover={track.cover}
		band="cover"
		meta={[
			track.artist,
			album?.title ?? '',
			album?.date ?? album?.released ?? '',
			clock(track.length),
			`${short(track.plays)} streams`
		]}
		led
		onlead={artist ? () => route.go({ screen: 'artist', id: artist.id }) : undefined}
		links={{ 1: () => route.go({ screen: 'album', id: track.album }) }}
	>
		{#snippet actions()}
			<Control
				variant="filled"
				icon={holding ? 'pause-filled' : 'play-filled'}
				label={holding ? 'Pause' : 'Play'}
				wide
				onclick={play}
			/>
			<Control
				variant="secondary"
				icon={loved ? 'heart-filled' : 'heart'}
				tint={loved ? 'primary' : ''}
				title={loved ? 'Remove from Favorites' : 'Add to Favorites'}
				onclick={() => player.toggleLike(track.id)}
			/>
			<Control
				variant="secondary"
				icon="radio"
				title="Start radio"
				onclick={() => startRadio(track.title, [track])}
			/>
			<Control
				variant="secondary"
				icon="ellipsis"
				title="More"
				expanded={menu.owner === `hero-${track.id}`}
				onclick={(event) =>
					menu.from(event.currentTarget as Element, `hero-${track.id}`, () => songMenu(track))}
			/>
		{/snippet}
	</PageHero>

	<div class="body">
		{#if accounts.active === 'soundcloud'}<Waveform {track} />{/if}
		{#if placed || sided}
			<div class="columns" class:wide>
				{#if placed || wide}
					<div class="main">
						{#if placed}<Place {track} />{:else}{@render more()}{/if}
					</div>
				{/if}
				{#if sided}
					<div class="rail">
						{#if credits.length}<div class="part"><Credits {credits} /></div>{/if}
						{#if mine}<div class="part"><Yours {track} /></div>{/if}
					</div>
				{/if}
			</div>
		{/if}
		{#if placed || !wide}{@render more()}{/if}
		<FinePrint chips={kindsOf(track.album)} facts={factsOf(track)} notice="Public domain" />
	</div>
</PageScroll>

<style>
	.body,
	.columns {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 35px;
		min-width: 0;
	}

	.body {
		padding-inline: 24px;
	}

	.columns.wide {
		flex-direction: row;
		align-items: flex-start;
	}

	.main {
		display: flex;
		min-width: 0;
		flex-direction: column;
	}

	.wide .main {
		flex: 1;
	}

	.rail {
		min-width: 0;
		box-sizing: border-box;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
	}

	.wide .rail {
		flex: none;
		width: 36%;
	}

	.part {
		padding: 14px;
	}

	.part + .part {
		border-top: 1px solid var(--m-border);
	}
</style>
