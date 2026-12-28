<script lang="ts">
	import { records, runtime } from '$lib/mock/album';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { createSheet, library } from '$lib/mock/library.svelte';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, playlistMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import {
		albumsColumns,
		artists,
		artistsColumns,
		engaged,
		favorites,
		holding,
		keptOn,
		libraryAlbums,
		libraryColumns,
		localTracks,
		playlists,
		playlistsColumns,
		playShuffled,
		popularOf,
		type Entry,
		type Playlist
	} from '$lib/mock/screens';
	import {
		arranged,
		sourceAxes,
		textOf,
		tools,
		trackAxes,
		type Axis,
		type Listing,
		type Row
	} from '$lib/mock/tools.svelte';
	import Control from '../Control.svelte';
	import EntryCard from '../EntryCard.svelte';
	import HeroPlay from '../HeroPlay.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import { cardLayout } from '../Rail.svelte';
	import Table, { type Subject } from '../Table.svelte';

	let { tab = 'Songs', folder = undefined }: { tab?: string; folder?: string } = $props();

	/** The desktop's `metrics.inset`, and the room a letter heading keeps above its title. */
	const INSET = 24;
	const HEAD_LEAD = 7;

	/** The saved songs with the local files mixed in, as the desktop merges them into one library. */
	const songs = [
		...favorites,
		...localTracks.filter((track) => !favorites.some((saved) => saved.id === track.id))
	];
	const local = new Set(localTracks.map((track) => track.id));
	const total = songs.reduce((sum, track) => sum + track.length, 0);

	/** The desktop's `initial`: a name's first letter in upper case, or `#` when it does not start with one. */
	const initial = (text: string) => {
		const first = [...text][0] ?? '';
		return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : '#';
	};

	const opened = $derived(folder ? library.folder(folder) : undefined);
	const kindOf: Record<string, Entry['kind']> = { Albums: 'album', Artists: 'artist' };

	const listRow = (list: Playlist): Row => ({
		id: list.id,
		title: list.name,
		cover: list.cover,
		owner: list.owner,
		added: list.id.startsWith('made-') ? 'Today' : keptOn(playlists.indexOf(list)),
		tracks: library.songs(list.id).length
	});

	/** What the section lists, a row for each album, artist or playlist, with the folders in front. */
	const rows = $derived.by((): Row[] => {
		if (tab === 'Albums')
			return libraryAlbums.map((album, at) => ({
				id: album.id,
				title: album.title,
				cover: album.cover,
				artist: album.artist,
				released: album.released,
				added: keptOn(at),
				tracks: records.get(album.id)?.length ?? 0
			}));
		if (tab === 'Artists')
			return artists.map((artist, at) => ({
				id: artist.id,
				title: artist.name,
				cover: artist.image,
				added: keptOn(at + 2)
			}));
		if (opened)
			return opened.playlists.flatMap((id) => {
				const list = library.list(id);
				return list ? [listRow(list)] : [];
			});
		return [
			...library.folders.map((one) => ({
				id: one.id,
				title: one.name,
				cover: library.list(one.playlists[0])?.cover ?? '',
				owner: holding(one),
				folder: true
			})),
			...library.loose.map(listRow)
		];
	});

	const isFolder = (row: Row) => row.folder === true;
	const entryOf = (row: Row): Entry => ({
		kind: isFolder(row) ? 'folder' : (kindOf[tab] ?? 'playlist'),
		id: row.id
	});

	const songsIn = (row: Row): string[] => {
		if (isFolder(row)) return [];
		const songs =
			tab === 'Albums'
				? records.get(row.id)
				: tab === 'Artists'
					? popularOf(row.id)
					: library.songs(row.id);
		return (songs ?? []).map((track) => track.id);
	};

	const axes = $derived.by((): Axis[] => {
		const counts: Axis = {
			key: 'tracks',
			label: 'Tracks',
			range: { of: (row) => Number(row.tracks ?? 0), stepped: true }
		};
		const liked: Axis = {
			key: 'favorites',
			label: 'Favorites only',
			keeps: (row) => library.saved(row.id)
		};
		const done = sourceAxes((row) => songsIn(row).length > 0 && !!downloads.holds(songsIn(row)));
		if (tab === 'Artists') return [liked];
		if (tab === 'Albums')
			return [
				{ key: 'year', label: 'Year', range: { of: (row) => Number(row.released), stepped: true } },
				counts,
				liked,
				...done
			];
		return [
			counts,
			{ key: 'owned', label: 'By you', keeps: (row) => row.owner === 'You' },
			...done
		];
	});
	const words = (row: Row) =>
		[row.title, row.artist, row.released, row.owner].map((word) => String(word ?? ''));

	const listing = $derived<Listing>({
		columns:
			tab === 'Albums' ? albumsColumns : tab === 'Artists' ? artistsColumns : playlistsColumns,
		rows,
		axes,
		words,
		random: tab !== 'Playlists',
		leads: tab === 'Playlists' ? isFolder : undefined
	});
	const grid = $derived(tab !== 'Songs' && tools.mode === 'Grid');

	$effect(() => {
		if (grid) return tools.offer(listing);
	});

	/** What a row of the list view opens, plays and offers, as its card does. */
	function subject(row: Row): Subject {
		const { kind, id } = entryOf(row);
		const from = { album: 'Album', artist: 'Artist', playlist: 'Playlist' }[kind as string];
		const ids = songsIn(row);
		const current = !!from && engaged(row.title, from);
		const sheets: Record<string, () => Sheet> = {
			album: () => albumMenu(id),
			artist: () => artistMenu(id),
			playlist: () => playlistMenu(id)
		};
		return {
			current,
			play:
				from && ids.length
					? () => (current ? player.toggle() : player.play(ids, row.title, from))
					: undefined,
			open: () =>
				route.go(
					kind === 'folder' ? { screen: 'library', tab: 'Playlists', id } : { screen: kind, id }
				),
			menu: (event) =>
				sheets[kind] ? menu.at(event, `${kind}-${id}`, sheets[kind]) : create(event),
			held: menu.owner === `${kind}-${id}`,
			fallback:
				kind === 'artist'
					? 'user-round'
					: kind === 'playlist'
						? 'list-music'
						: kind === 'folder'
							? 'folder'
							: 'music',
			circle: kind === 'artist'
		};
	}

	/** An entry under the heading it is filed beneath, which only an order by name or year gives. */
	type Filed = Entry & { group: string };
	type Line = { heading: string } | { cards: Filed[] };

	/** What the tab lists as cards, in the order and under the filters of the title bar. */
	const entries = $derived.by((): Filed[] => {
		const { sorting } = tools.here;
		const group = (row: Row) => {
			if (tab === 'Playlists' || !sorting) return '';
			if (sorting.key === 'released') return String(row.released);
			if (sorting.key !== 'title' && sorting.key !== 'artist') return '';
			return initial(textOf(row, sorting.key));
		};
		const shown = arranged(listing, tools.here, tools.query).map(({ row }) => ({
			...entryOf(row),
			group: group(row)
		}));
		// the cards end with the folders, which the list view starts with
		return shown.sort(
			(one, other) => Number(one.kind === 'folder') - Number(other.kind === 'folder')
		);
	});

	let width = $state(0);
	const layout = $derived(cardLayout(width));

	/** The desktop's deck: a heading wherever the group changes, then the cards in rows as wide as the grid. */
	const lines = $derived.by(() => {
		const out: Line[] = [];
		let row: Filed[] = [];
		let group = '';
		for (const entry of entries) {
			if (entry.group && entry.group !== group) {
				if (row.length) out.push({ cards: row });
				row = [];
				out.push({ heading: entry.group });
			}
			group = entry.group;
			row.push(entry);
			if (row.length === layout.columns) {
				out.push({ cards: row });
				row = [];
			}
		}
		if (row.length) out.push({ cards: row });
		return out;
	});

	const lead = $derived(lines[0] && 'heading' in lines[0] ? INSET - HEAD_LEAD : INSET);

	const filed = $derived(
		(opened?.playlists ?? []).flatMap((id) => library.songs(id).map((track) => track.id))
	);

	/** A right click between the cards of the Playlists tab offers what the New playlist button does. */
	function create(event: MouseEvent) {
		if (tab !== 'Playlists' || opened || (event.target as Element).closest('button, a')) return;
		const more = createSheet();
		menu.at(event, 'library-create', () => ({
			...more,
			items: [
				{
					id: 'new-playlist',
					label: 'New playlist',
					icon: 'plus',
					onclick: () => library.name('playlist')
				},
				...(more.items ?? [])
			]
		}));
	}
</script>

{#if tab === 'Songs'}
	<PageScroll side={0}>
		<PageHero
			title="Songs"
			eyebrow="Your Library"
			fallback="music"
			accent
			band="accent"
			meta={[`${songs.length} songs`, runtime(total)]}
		>
			{#snippet actions()}
				<HeroPlay ids={songs.map((track) => track.id)} name="Songs" kind="Library" />
			{/snippet}
		</PageHero>
		<Table
			columns={libraryColumns}
			rows={songs}
			origin={{ name: 'Songs', kind: 'Library' }}
			axes={trackAxes((id) => local.has(id))}
			random
		/>
	</PageScroll>
{:else}
	<PageScroll lead={opened ? INSET : grid ? lead : 0} side={grid ? INSET : 0} bind:width>
		{#if opened}
			<div class="folder" class:flush={!grid}>
				<PageHero
					title={opened.name}
					eyebrow="Folder"
					cover={library.list(opened.playlists[0])?.cover ?? ''}
					fallback="folder"
					glyph="folder"
					meta={[holding(opened)]}
				>
					{#snippet actions()}
						<Control
							variant="filled"
							icon="shuffle"
							label="Shuffle"
							disabled={!filed.length}
							onclick={() => playShuffled(filed, opened.name, 'Folder')}
						/>
					{/snippet}
				</PageHero>
			</div>
		{/if}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		{#if grid}<div class="deck" oncontextmenu={create}>
				{#each lines as line, at (at)}
					{#if 'heading' in line}
						<h2>{line.heading}</h2>
					{:else}
						<div class="row" style:gap="{layout.gap}px">
							{#each line.cards as entry (entry.id)}
								<EntryCard {entry} tile={layout.card} />
							{/each}
						</div>
					{/if}
				{:else}
					{#if rows.length}<p role="status">No matches</p>{/if}
				{/each}
			</div>{:else}
			<Table
				columns={listing.columns}
				{rows}
				{axes}
				{words}
				{subject}
				random={listing.random}
				leads={listing.leads}
			/>
		{/if}
	</PageScroll>
{/if}

<style>
	.folder {
		display: flex;
		flex: none;
		flex-direction: column;
		margin-inline: -24px;
		margin-bottom: 21px;
	}

	.folder.flush {
		margin-inline: 0;
		margin-bottom: 0;
	}

	p {
		margin: 0;
		padding: 28px 0;
		color: var(--m-muted-foreground);
		text-align: center;
	}

	.deck {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 21px;
	}

	h2 {
		margin: 0;
		padding-top: 7px;
		font-size: 24px;
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: normal;
	}

	.row {
		display: flex;
		width: 100%;
	}
</style>
