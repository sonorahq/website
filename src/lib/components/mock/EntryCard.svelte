<script lang="ts">
	import { catalogue, records, shelf } from '$lib/mock/album';
	import { library } from '$lib/mock/library.svelte';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, playlistMenu, trackMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route, type Stop } from '$lib/mock/route.svelte';
	import { artists, engaged, holding, popularOf, stations, type Entry } from '$lib/mock/screens';
	import Card from './Card.svelte';

	/**
	 * The card of anything the catalogue holds: what it says, what its play button starts, the page
	 * a press opens and the menu of a right click. A song and a station have no page, so a press
	 * plays them.
	 */
	let {
		entry,
		tile = 0,
		counted = false
	}: {
		entry: Entry;
		/** Stands the card as a tile this wide. Without it the card is a row that names its kind. */
		tile?: number;
		/** Says how many songs a playlist holds after its owner. */
		counted?: boolean;
	} = $props();

	type Face = {
		title: string;
		/** The word a row puts before `meta`. */
		label: string;
		meta: string;
		cover: string;
		fallback: string;
		circle?: boolean;
		glyph?: string;
		hue?: { hue: number; saturation: number };
		/** What the play button starts, named as the queue names it. */
		plays?: { ids: string[]; kind: string };
		to?: Stop;
		sheet?: () => Sheet;
	};

	const face = $derived.by((): Face | null => {
		const { kind, id } = entry;
		if (kind === 'song') {
			const track = catalogue.get(id);
			if (!track) return null;
			return {
				title: track.title,
				label: 'Song',
				meta: track.artist,
				cover: track.cover,
				fallback: 'music',
				hue: shelf.get(track.album)?.tint,
				sheet: () => trackMenu(track)
			};
		}
		if (kind === 'album') {
			const album = shelf.get(id);
			if (!album) return null;
			return {
				title: album.title,
				label: album.release,
				meta: tile ? `${album.released} · ${album.artist}` : album.artist,
				cover: album.cover,
				fallback: 'music',
				hue: album.tint,
				plays: { ids: (records.get(id) ?? []).map((track) => track.id), kind: 'Album' },
				to: { screen: 'album', id },
				sheet: () => albumMenu(id)
			};
		}
		if (kind === 'playlist') {
			const list = library.list(id);
			if (!list) return null;
			return {
				title: list.name,
				label: 'Playlist',
				meta: counted || !tile ? `${list.owner} · ${list.tracks.length} songs` : list.owner,
				cover: list.cover,
				fallback: 'list-music',
				plays: { ids: list.tracks.map((track) => track.id), kind: 'Playlist' },
				to: { screen: 'playlist', id },
				sheet: () => playlistMenu(id)
			};
		}
		if (kind === 'artist') {
			const artist = artists.find((one) => one.id === id);
			if (!artist) return null;
			return {
				title: artist.name,
				label: '',
				meta: 'Artist',
				cover: artist.image,
				fallback: 'user-round',
				circle: true,
				plays: { ids: popularOf(id).map((track) => track.id), kind: 'Artist' },
				to: { screen: 'artist', id },
				sheet: () => artistMenu(id)
			};
		}
		if (kind === 'station') {
			const station = stations.find((one) => one.id === id);
			if (!station) return null;
			return {
				title: station.name,
				label: '',
				meta: 'Station',
				cover: station.cover,
				fallback: 'radio',
				plays: { ids: station.tracks, kind: 'Station' }
			};
		}
		const folder = library.folder(id);
		if (!folder) return null;
		return {
			title: folder.name,
			label: '',
			meta: holding(folder),
			cover: library.list(folder.playlists[0])?.cover ?? '',
			fallback: 'folder',
			glyph: 'folder',
			to: { screen: 'library', tab: 'Playlists', id }
		};
	});

	const current = $derived(
		entry.kind === 'song'
			? player.id === entry.id
			: !!face?.plays && engaged(face.title, face.plays.kind)
	);

	function play() {
		if (entry.kind === 'song') player.select(entry.id);
		else if (current) player.toggle();
		else if (face?.plays) player.play(face.plays.ids, face.title, face.plays.kind);
	}
</script>

{#if face}
	<Card
		{tile}
		flat={!!tile}
		circle={face.circle}
		weight={tile ? 500 : 400}
		underline={!!tile && !!face.to}
		title={face.title}
		meta={!tile && face.label ? `${face.label} · ${face.meta}` : face.meta}
		cover={face.cover}
		fallback={face.fallback}
		glyph={face.glyph}
		hue={face.hue}
		tint={!tile && current ? 'var(--m-primary)' : ''}
		playing={current && player.playing}
		onplay={face.plays || entry.kind === 'song' ? play : undefined}
		onpress={() => (face.to ? route.go(face.to) : play())}
		oncontext={face.sheet &&
			((event: MouseEvent) => menu.at(event, `${entry.kind}-${entry.id}`, face.sheet!))}
	/>
{/if}
