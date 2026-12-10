<script lang="ts">
	import { menu } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, playlistMenu } from '$lib/mock/menus';
	import { albums, clock, records, shelf } from '$lib/mock/album';
	import {
		artists,
		favorites,
		folders,
		engaged,
		holding,
		libraryColumns,
		localTracks,
		loose,
		playlists
	} from '$lib/mock/screens';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import Card from '../Card.svelte';
	import Control from '../Control.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import { cardLayout } from '../Rail.svelte';
	import Table from '../Table.svelte';

	let { tab = 'Songs', folder = undefined }: { tab?: string; folder?: string } = $props();

	/** The desktop's `metrics.inset`, and the room a letter heading keeps above its title. */
	const INSET = 24;
	const HEAD_LEAD = 7;

	/** The saved songs with the local files mixed in, as the desktop merges them into one library. */
	const songs = [
		...favorites,
		...localTracks.filter((track) => !favorites.some((saved) => saved.id === track.id))
	];
	const total = $derived(songs.reduce((sum, track) => sum + track.length, 0));
	const mine = $derived(songs.some((track) => track.id === player.id));
	const held = $derived(mine && player.playing);

	type Entry =
		| { kind: 'album'; id: string; name: string; group: string }
		| { kind: 'artist'; id: string; name: string; group: string }
		| { kind: 'playlist'; id: string; name: string; group: string }
		| { kind: 'folder'; id: string; name: string; group: string };
	type Line = { heading: string } | { cards: Entry[] };

	/** The desktop's `initial`: a name's first letter in upper case, or `#` when it does not start with one. */
	const initial = (text: string) => {
		const first = [...text][0] ?? '';
		return /\p{L}/u.test(first) ? first.toLocaleUpperCase() : '#';
	};
	const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

	const opened = $derived(folders.find((one) => one.id === folder));

	/** What the tab lists in its order: albums by artist and artists by name under letter headings, playlists then folders as filed. */
	const entries = $derived.by((): Entry[] => {
		if (tab === 'Albums')
			return [...albums]
				.sort((one, other) => fold(one.artist).localeCompare(fold(other.artist)))
				.map((entry) => ({
					kind: 'album',
					id: entry.id,
					name: entry.title,
					group: initial(entry.artist)
				}));
		if (tab === 'Artists')
			return [...artists]
				.sort((one, other) => fold(one.name).localeCompare(fold(other.name)))
				.map((artist) => ({
					kind: 'artist',
					id: artist.id,
					name: artist.name,
					group: initial(artist.name)
				}));
		if (opened)
			return opened.playlists.map((id) => ({
				kind: 'playlist',
				id,
				name: playlists.find((list) => list.id === id)?.name ?? '',
				group: ''
			}));
		return [
			...loose.map((list) => ({
				kind: 'playlist' as const,
				id: list.id,
				name: list.name,
				group: ''
			})),
			...folders.map((one) => ({ kind: 'folder' as const, id: one.id, name: one.name, group: '' }))
		];
	});

	let width = $state(0);
	const layout = $derived(cardLayout(width));

	/** The desktop's deck: a heading wherever the group changes, then the cards in rows as wide as the grid. */
	const lines = $derived.by(() => {
		const out: Line[] = [];
		let row: Entry[] = [];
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

	const albumPlaying = (id: string) =>
		player.playing && engaged(shelf.get(id)?.title ?? '', 'Album');
	const playlistPlaying = (id: string) =>
		player.playing && engaged(playlists.find((list) => list.id === id)?.name ?? '', 'Playlist');

	function playAlbum(id: string) {
		const listed = records.get(id) ?? [];
		if (engaged(shelf.get(id)?.title ?? '', 'Album')) player.toggle();
		else
			player.play(
				listed.map((track) => track.id),
				shelf.get(id)?.title ?? '',
				'Album'
			);
	}

	function playList(id: string) {
		const list = playlists.find((one) => one.id === id);
		if (!list) return;
		if (engaged(list.name, 'Playlist')) player.toggle();
		else
			player.play(
				list.tracks.map((track) => track.id),
				list.name,
				'Playlist'
			);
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
			meta={[`${songs.length} songs`, clock(total)]}
		>
			{#snippet actions()}
				<Control
					variant="filled"
					icon={held ? 'pause-filled' : 'play-filled'}
					label={held ? 'Pause' : 'Play'}
					wide
					onclick={() => {
						if (held) player.pause();
						else if (mine) player.resume();
						else
							player.play(
								songs.map((track) => track.id),
								'Songs',
								'Library'
							);
					}}
				/>
				<Control
					variant="outline"
					icon="shuffle"
					title="Shuffle"
					onclick={() => player.playShuffled()}
				/>
			{/snippet}
		</PageHero>
		<Table columns={libraryColumns} rows={songs} origin={{ name: 'Songs', kind: 'Library' }} />
	</PageScroll>
{:else}
	<PageScroll lead={opened ? INSET : lead} bind:width>
		{#if opened}
			<div class="folder">
				<PageHero
					title={opened.name}
					eyebrow="Folder"
					cover={playlists.find((list) => list.id === opened.playlists[0])?.cover ?? ''}
					fallback="folder"
					glyph="folder"
					meta={[holding(opened)]}
				>
					{#snippet actions()}
						<Control
							variant="filled"
							icon="shuffle"
							label="Shuffle"
							onclick={() => player.playShuffled()}
						/>
					{/snippet}
				</PageHero>
			</div>
		{/if}
		<div class="deck">
			{#each lines as line, at (at)}
				{#if 'heading' in line}
					<h2>{line.heading}</h2>
				{:else}
					<div class="row" style:gap="{layout.gap}px">
						{#each line.cards as entry (entry.id)}
							{#if entry.kind === 'album'}
								{@const record = shelf.get(entry.id)}
								<Card
									tile={layout.card}
									flat
									weight={600}
									underline
									title={entry.name}
									meta="{record?.released} · {record?.artist}"
									cover={record?.cover}
									hue={record?.tint}
									playing={albumPlaying(entry.id)}
									onplay={() => playAlbum(entry.id)}
									onpress={() => route.go({ screen: 'album', id: entry.id })}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `album-${entry.id}`, () => albumMenu(entry.id))}
								/>
							{:else if entry.kind === 'artist'}
								{@const artist = artists.find((one) => one.id === entry.id)}
								<Card
									tile={layout.card}
									flat
									circle
									weight={600}
									underline
									fallback="user-round"
									cover={artist?.image}
									title={entry.name}
									meta="Artist"
									onpress={() => route.go({ screen: 'artist', id: entry.id })}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `artist-${entry.id}`, () => artistMenu(entry.id))}
								/>
							{:else if entry.kind === 'playlist'}
								{@const list = playlists.find((one) => one.id === entry.id)}
								<Card
									tile={layout.card}
									flat
									weight={600}
									underline
									fallback="list-music"
									cover={list?.cover}
									title={entry.name}
									meta={list?.owner}
									playing={playlistPlaying(entry.id)}
									onplay={() => playList(entry.id)}
									onpress={() => route.go({ screen: 'playlist', id: entry.id })}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `playlist-${entry.id}`, () => playlistMenu(entry.id))}
								/>
							{:else}
								{@const filed = folders.find((one) => one.id === entry.id)}
								<Card
									tile={layout.card}
									flat
									weight={600}
									underline
									fallback="folder"
									glyph="folder"
									cover={playlists.find((list) => list.id === filed?.playlists[0])?.cover ?? ''}
									title={entry.name}
									meta={filed ? holding(filed) : ''}
									onpress={() => route.go({ screen: 'library', tab: 'Playlists', id: entry.id })}
								/>
							{/if}
						{/each}
					</div>
				{/if}
			{/each}
		</div>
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

	.deck {
		display: flex;
		flex: none;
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
