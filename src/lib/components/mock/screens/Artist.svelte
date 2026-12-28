<script lang="ts">
	import { onDestroy } from 'svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { artistMenu, trackMenu } from '$lib/mock/menus';
	import {
		ABOUT_FALLBACK,
		albumsOf,
		announced,
		artistColumns,
		artists,
		popularOf,
		songsOf,
		type Entry
	} from '$lib/mock/screens';
	import { albums, clock } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { library } from '$lib/mock/library.svelte';
	import { tools } from '$lib/mock/tools.svelte';
	import About from '../About.svelte';
	import Card from '../Card.svelte';
	import Control from '../Control.svelte';
	import EntryCard from '../EntryCard.svelte';
	import Heading from '../Heading.svelte';
	import HeroPlay from '../HeroPlay.svelte';
	import Modal from '../Modal.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Rail, { cardLayout } from '../Rail.svelte';
	import TabBar from '../TabBar.svelte';
	import Table from '../Table.svelte';

	/** How many rows of releases show before Show all, and how many popular songs a list and a deck show. */
	const RELEASE_ROWS = 2;
	const LISTED = 5;
	const POPULAR = 10;
	const DIALOG = 630;

	type Filter = 'All' | 'Singles' | 'Albums' | 'EPs';
	const FILTERS: { id: Filter; kind: string }[] = [
		{ id: 'All', kind: '' },
		{ id: 'Singles', kind: 'Single' },
		{ id: 'Albums', kind: 'Album' },
		{ id: 'EPs', kind: 'EP' }
	];

	let { id = 'chopin' }: { id?: string } = $props();

	let spread = $state(false);
	let filter = $state<Filter>('All');
	let telling = $state(false);
	let width = $state(0);
	let now = $state(Date.now());

	const artist = $derived(artists.find((one) => one.id === id) ?? artists[0]);
	const popular = $derived(popularOf(artist.id));
	const releases = $derived(albumsOf(artist.id));
	const liked = $derived(songsOf(artist.id).filter((track) => player.likes(track.id)).length);
	const grid = $derived(cardLayout(width - 48));

	/** The desktop's `release_filters`: All, and each kind the artist has released. */
	const filters = $derived(
		FILTERS.filter((one) => !one.kind || releases.some((entry) => entry.release === one.kind))
	);
	const matching = $derived(
		releases.filter((entry) => {
			const kind = FILTERS.find((one) => one.id === filter)?.kind;
			return !kind || entry.release === kind;
		})
	);
	const shown = $derived(spread ? matching : matching.slice(0, grid.columns * RELEASE_ROWS));
	const rows = $derived(
		Array.from({ length: Math.ceil(shown.length / grid.columns) }, (_, at) =>
			shown.slice(at * grid.columns, (at + 1) * grid.columns)
		)
	);
	const appears = $derived(
		albums
			.filter(
				(entry) => entry.artist !== artist.name && entry.release === 'Album' && !entry.version
			)
			.map((entry): Entry => ({ kind: 'album', id: entry.id }))
	);

	const upcoming = $derived(announced[artist.id]);
	const left = $derived(upcoming ? Math.max(Math.floor((upcoming.at - now) / 1000), 0) : 0);

	/** The desktop's `release-countdown-left` sentence. */
	function countdown(seconds: number) {
		const unit = (value: number, name: string) => `${value} ${name}${value === 1 ? '' : 's'}`;
		return `Out in ${unit(Math.floor(seconds / 86400), 'day')}, ${unit(Math.floor(seconds / 3600) % 24, 'hour')}, ${unit(Math.floor(seconds / 60) % 60, 'minute')} and ${unit(seconds % 60, 'second')}`;
	}

	/** Redraws at each second boundary while a release is on its way, as the desktop's tick does. */
	let tick = 0;
	function schedule() {
		tick = window.setTimeout(
			() => {
				now = Date.now();
				schedule();
			},
			1000 - (Date.now() % 1000)
		);
	}
	$effect(() => {
		if (!upcoming) return;
		schedule();
		return () => clearTimeout(tick);
	});
	onDestroy(() => clearTimeout(tick));

	$effect(() => {
		void artist;
		spread = false;
		filter = 'All';
		telling = false;
	});

	/** Opens the page of every song of the artist, or of the liked ones among them. */
	const open = (favorites = false) =>
		route.go({ screen: 'artist-songs', id: artist.id, tab: favorites ? 'Favorites' : undefined });

	function start(place: number) {
		const track = popular[place];
		if (!track) return;
		if (track.id === player.id) player.toggle();
		else
			player.play(
				popular.slice(place).map((one) => one.id),
				artist.name,
				'Artist'
			);
	}
</script>

{#snippet favorites()}
	<Control
		small
		icon="heart"
		label={`${liked} ${liked === 1 ? 'song' : 'songs'} in your Favorites`}
		trailing="chevron-right"
		onclick={() => open(true)}
	/>
{/snippet}

<div class="frame">
	<PageScroll side={0}>
		<PageHero
			title={artist.name}
			cover={artist.image}
			fallback="user-round"
			circle
			band="portrait"
			banner={artist.image}
			meta={[`${artist.listeners} monthly listeners`]}
		>
			{#snippet actions()}
				<HeroPlay ids={popular.map((track) => track.id)} name={artist.name} kind="Artist" />
				<Control
					variant="secondary"
					icon={library.saved(artist.id) ? 'heart-filled' : 'heart'}
					title={library.saved(artist.id) ? 'Remove from Favorites' : 'Add to Favorites'}
					tint={library.saved(artist.id) ? 'primary' : ''}
					onclick={() => library.toggle(artist.id)}
				/>
				<Control
					variant="secondary"
					icon="ellipsis"
					title="More"
					selected={menu.owner === `hero-${artist.id}`}
					onclick={(event: MouseEvent) =>
						menu.from(event.currentTarget as Element, `hero-${artist.id}`, () =>
							artistMenu(artist.id, { here: true })
						)}
				/>
			{/snippet}
		</PageHero>

		<!-- the body measures with its side padding, which the grid takes off again -->
		<div class="body" bind:clientWidth={width}>
			{#if tools.mode === 'List'}
				<div class="popular">
					<Heading title="Popular" />
					{#if liked}{@render favorites()}{/if}
				</div>
				<Table
					framed
					columns={artistColumns}
					rows={popular.slice(0, LISTED)}
					artist={artist.name}
				/>
			{:else}
				<Picks
					title="Popular"
					items={popular.slice(0, POPULAR)}
					key={(track) => track.id}
					vacancy="Nothing to play from this artist yet"
					action={liked ? favorites : undefined}
				>
					{#snippet row(track, place)}
						<Card
							title={track.title}
							cover={track.cover}
							trailing={clock(track.length)}
							tint={track.id === player.id ? 'var(--m-primary)' : ''}
							playing={track.id === player.id && player.playing}
							onplay={() => start(place)}
							onpress={() => start(place)}
							oncontext={(event: MouseEvent) =>
								menu.at(event, `track-${track.id}`, () => trackMenu(track))}
						/>
					{/snippet}
				</Picks>
			{/if}
			{#if popular.length}
				<div class="line all">
					<Control row small label="Show all" trailing="chevron-right" onclick={() => open()} />
				</div>
			{/if}

			{#if upcoming && left > 0}
				<section class="countdown">
					<Heading title="Release countdown" />
					<Card
						title={upcoming.title}
						cover={upcoming.cover}
						meta={countdown(left)}
						onpress={() => {}}
					/>
				</section>
			{/if}

			{#if releases.length}
				<section>
					<Heading title="Releases" />
					<TabBar
						label="Releases"
						options={filters.map((one) => ({ id: one.id, label: one.id }))}
						chosen={filter}
						onpick={(next) => {
							filter = next;
							spread = false;
						}}
					/>
					<div class="grid">
						{#each rows as row, at (at)}
							<div class="row" style:gap="{grid.gap}px">
								{#each row as entry (entry.id)}
									<EntryCard entry={{ kind: 'album', id: entry.id }} tile={grid.card} />
								{/each}
							</div>
						{/each}
					</div>
					{#if matching.length > grid.columns * RELEASE_ROWS}
						<div class="line">
							<Control
								row
								small
								label={spread ? 'Show less' : 'Show all'}
								trailing={spread ? 'chevron-up' : 'chevron-down'}
								onclick={() => (spread = !spread)}
							/>
						</div>
					{/if}
				</section>
			{/if}

			{#if appears.length}
				<div class="rail">
					<Rail title="Appears on" items={appears} key={(entry) => entry.id}>
						{#snippet card(entry, tile)}<EntryCard {entry} {tile} />{/snippet}
					</Rail>
				</div>
			{/if}

			<section>
				<Heading title="About" />
				<About
					name={artist.name}
					cover={artist.image}
					biography={artist.biography}
					onpress={() => (telling = true)}
				/>
			</section>
		</div>
	</PageScroll>

	{#if telling}
		<Modal title="About" detail={artist.name} width={DIALOG} ondismiss={() => (telling = false)}>
			{#snippet body()}
				<p>{artist.biography || ABOUT_FALLBACK}</p>
			{/snippet}
			{#snippet actions()}
				<Control variant="filled" label="Dismiss" onclick={() => (telling = false)} />
			{/snippet}
		</Modal>
	{/if}
</div>

<style>
	.frame {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.body {
		display: flex;
		flex: none;
		flex-direction: column;
		padding: 0 24px;
	}

	.popular {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 10.5px;
		padding-bottom: 10.5px;
	}

	/* a button as wide as the page, whose fill reaches past its label and its chevron */
	.line {
		display: grid;
		align-self: stretch;
		margin-inline: -8px;
	}

	.all {
		padding-top: 7px;
	}

	section {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: flex-start;
		gap: 10.5px;
		padding-top: 21px;
	}

	.countdown {
		align-items: stretch;
		gap: 7px;
	}

	.rail {
		padding-top: 21px;
	}

	.grid {
		display: flex;
		width: 100%;
		flex-direction: column;
		gap: 21px;
	}

	.row {
		display: flex;
		width: 100%;
	}

	p {
		margin: 0;
		line-height: 1.618;
	}
</style>
