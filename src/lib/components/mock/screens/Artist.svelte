<script lang="ts">
	import { onDestroy } from 'svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, trackMenu } from '$lib/mock/menus';
	import {
		ABOUT_FALLBACK,
		albumsOf,
		announced,
		artistColumns,
		artists,
		engaged,
		popularOf
	} from '$lib/mock/screens';
	import { albums, clock, records } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { library } from '$lib/mock/library.svelte';
	import About from '../About.svelte';
	import Card from '../Card.svelte';
	import Control from '../Control.svelte';
	import Modal from '../Modal.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Rail, { cardLayout } from '../Rail.svelte';
	import TabBar from '../TabBar.svelte';
	import Table from '../Table.svelte';

	/** How many rows of releases show before Show all, and the popular songs a list shows folded and unfolded. */
	const RELEASE_ROWS = 2;
	const LISTED = 5;
	const LISTED_MAX = 10;
	const DIALOG = 630;

	type Filter = 'All' | 'Singles' | 'Albums' | 'EPs';
	const FILTERS: { id: Filter; kind: string }[] = [
		{ id: 'All', kind: '' },
		{ id: 'Singles', kind: 'Single' },
		{ id: 'Albums', kind: 'Album' },
		{ id: 'EPs', kind: 'Ep' }
	];

	let { id = 'chopin', mode = 'Grid' }: { id?: string; mode?: 'Grid' | 'List' } = $props();

	let expanded = $state(false);
	let spread = $state(false);
	let filter = $state<Filter>('All');
	let telling = $state(false);
	let width = $state(0);
	let now = $state(Date.now());

	const artist = $derived(artists.find((one) => one.id === id) ?? artists[0]);
	const popular = $derived(popularOf(artist.id));
	const releases = $derived(albumsOf(artist.id));
	const mine = $derived(popular.some((track) => track.id === player.id));
	const holding = $derived(mine && player.playing);
	const listed = $derived(popular.slice(0, expanded ? LISTED_MAX : LISTED));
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
	const appears = $derived(albums.filter((entry) => entry.artist !== artist.name).slice(0, 6));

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
		expanded = false;
		spread = false;
		filter = 'All';
		telling = false;
	});

	const playingAlbum = (entry: string) =>
		player.playing && engaged(albums.find((one) => one.id === entry)?.title ?? '', 'Album');
	function playAlbum(entry: (typeof albums)[number]) {
		const tracks = records.get(entry.id) ?? [];
		if (engaged(entry.title, 'Album')) player.toggle();
		else
			player.play(
				tracks.map((track) => track.id),
				entry.title,
				'Album'
			);
	}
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
				<Control
					variant="filled"
					icon={holding ? 'pause-filled' : 'play-filled'}
					label={holding ? 'Pause' : 'Play'}
					wide
					onclick={() => {
						if (holding) player.pause();
						else if (mine) player.resume();
						else start(0);
					}}
				/>
				<Control variant="outline" icon="shuffle" title="Shuffle" />
				<Control
					variant="outline"
					icon={library.saved(artist.id) ? 'heart-filled' : 'heart'}
					title={library.saved(artist.id) ? 'Remove from Favorites' : 'Add to Favorites'}
					tint={library.saved(artist.id) ? 'primary' : ''}
					onclick={() => library.toggle(artist.id)}
				/>
				<Control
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
			{#if mode === 'List'}
				<h2 class="bold popular">Popular</h2>
				<div class="listed">
					<Table framed columns={artistColumns} rows={listed} artist={artist.name} />
					{#if popular.length > LISTED}
						<span class="toggle">
							<Control
								small
								label={expanded ? 'Show less' : 'Show all'}
								trailing={expanded ? 'chevron-up' : 'chevron-down'}
								onclick={() => (expanded = !expanded)}
							/>
						</span>
					{/if}
				</div>
			{:else}
				<Picks title="Popular" items={popular} key={(track) => track.id}>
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

			{#if upcoming && left > 0}
				<section class="section">
					<h2 class="countdown">Release countdown</h2>
					<Card
						title={upcoming.title}
						cover={upcoming.cover}
						meta={countdown(left)}
						onpress={() => {}}
					/>
				</section>
			{/if}

			{#if releases.length}
				<section class="section releases">
					<h2 class="bold">Releases</h2>
					{#if filters.length}
						<TabBar
							label="Releases"
							options={filters.map((one) => ({ id: one.id, label: one.id }))}
							chosen={filter}
							onpick={(next) => {
								filter = next;
								spread = false;
							}}
						/>
					{/if}
					<div class="grid">
						{#each rows as row, at (at)}
							<div class="row" style:gap="{grid.gap}px">
								{#each row as entry (entry.id)}
									<Card
										tile={grid.card}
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
								{/each}
							</div>
						{/each}
					</div>
					{#if matching.length > grid.columns * RELEASE_ROWS}
						<span class="toggle">
							<Control
								small
								label={spread ? 'Show less' : 'Show all'}
								trailing={spread ? 'chevron-up' : 'chevron-down'}
								onclick={() => (spread = !spread)}
							/>
						</span>
					{/if}
				</section>
			{/if}

			{#if appears.length}
				<div class="section">
					<Rail title="Appears on" items={appears} key={(entry) => entry.id}>
						{#snippet card(entry, tile)}
							<Card
								{tile}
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
				</div>
			{/if}

			<div class="section">
				<About
					name={artist.name}
					cover={artist.image}
					biography={artist.biography}
					onpress={() => (telling = true)}
				/>
			</div>
		</div>
	</PageScroll>

	{#if telling}
		<Modal
			title="About the artist"
			detail={artist.name}
			width={DIALOG}
			ondismiss={() => (telling = false)}
		>
			{#snippet body()}
				{artist.biography || ABOUT_FALLBACK}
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

	h2 {
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: normal;
	}

	h2.bold {
		font-weight: 700;
	}

	.popular {
		padding-bottom: 10.5px;
	}

	.countdown {
		padding-bottom: 7px;
	}

	.section {
		display: flex;
		flex: none;
		flex-direction: column;
		padding-top: 21px;
	}

	.releases {
		align-items: flex-start;
		gap: 10.5px;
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

	.listed {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 7px;
	}

	.toggle {
		display: flex;
	}
</style>
