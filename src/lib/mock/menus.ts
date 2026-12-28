/** The right-click and More menus of songs, albums, playlists and artists, as the desktop builds them. */
import { records, shelf, type Track } from '$lib/mock/album';
import { downloads } from '$lib/mock/downloads.svelte';
import { library, pinOf } from '$lib/mock/library.svelte';
import { lyricsFor } from '$lib/mock/lyrics';
import { accounts } from '$lib/mock/accounts.svelte';
import type { Item, Sheet, Tile } from '$lib/mock/menu.svelte';
import { player } from '$lib/mock/player.svelte';
import { route } from '$lib/mock/route.svelte';
import { artists, popularOf } from '$lib/mock/screens';
import { settings } from '$lib/mock/settings.svelte';
import { startRadio } from '$lib/mock/song';
import { copyText } from '$lib/mock/toasts.svelte';

/** The narrowest an item menu draws, the desktop's `ITEM_MENU_WIDTH`. Longer rows widen it. */
const ITEM_WIDTH = 196;
/** The width of a submenu, the desktop's `SUBMENU_WIDTH`. */
const SUBMENU_WIDTH = 220;
/** The glyph of an entry that opens a page, the desktop's `OPEN_ICON`. */
const OPEN_ICON = 'square-arrow-out-up-right';

const artistOf = (name: string) => artists.find((artist) => artist.name === name);

/** Joins the non-empty groups of a menu with a separator between each. */
function sections(groups: Item[][]): Item[] {
	return groups
		.filter((group) => group.length)
		.flatMap((group, at) => (at ? [{ id: `section-${at}`, separator: true }, ...group] : group));
}

/** Where each service searches, since the mock's own songs have no page there to link to. */
const searches: Record<string, string> = {
	spotify: 'https://open.spotify.com/search/',
	youtubemusic: 'https://music.youtube.com/search?q=',
	applemusic: 'https://music.apple.com/search?term=',
	tidal: 'https://tidal.com/search?q=',
	deezer: 'https://www.deezer.com/search/',
	soundcloud: 'https://soundcloud.com/search?q='
};

const shareable = (kind: string, id: string) => `https://sono.rs/${kind}/${id}`;
const copyLink = (link: string) => copyText(link, 'Link copied');

/** The Copy link submenu: the link that opens on any service, then the provider's own while signed in to one. */
function copyLinks(kind: string, id: string, name: string): Item {
	const provider = accounts.current;
	return {
		id: `copy-${id}`,
		label: 'Copy link',
		icon: 'link',
		width: SUBMENU_WIDTH,
		submenu: [
			{
				id: 'copy-universal-link',
				label: 'Sonora',
				icon: 'sonora-logo',
				hint: 'Opens on any service through sono.rs',
				onclick: () => copyLink(shareable(kind, id))
			},
			...(provider
				? [
						{
							id: 'copy-provider-link',
							label: provider.name,
							icon: provider.glyph,
							onclick: () => {
								const search = searches[provider.glyph];
								copyLink(search ? search + encodeURIComponent(name) : shareable(kind, id));
							}
						}
					]
				: [])
		]
	};
}

function heartTile(id: string, saved: boolean, onclick: () => void): Tile {
	return {
		id: `tile-favorite-${id}`,
		icon: saved ? 'heart-filled' : 'heart',
		title: saved ? 'Remove from Favorites' : 'Add to Favorites',
		active: saved,
		onclick
	};
}

function libraryTile(id: string): Tile {
	const kept = library.shelved(id);
	return {
		id: `tile-library-${id}`,
		icon: 'library-big',
		title: 'Library',
		active: kept,
		onclick: () => library.shelve(id)
	};
}

function downloadTile(
	key: string,
	ids: string[],
	job: Parameters<typeof downloads.toggle>[0]
): Tile {
	const state = downloads.holds(ids);
	const share = ids.reduce((sum, id) => sum + (downloads.of(id) ?? 0), 0) / Math.max(ids.length, 1);
	return {
		id: `tile-download-${key}`,
		icon: 'download',
		title: state === null ? 'Downloading. Click to stop' : state ? 'Remove download' : 'Download',
		active: state !== false,
		ring: state === false ? undefined : share,
		onclick: () => downloads.toggle(job, ids)
	};
}

function pinTile(kind: 'Album' | 'Playlist' | 'Artist' | 'Song', id: string): Tile {
	const pinned = library.pinned(id);
	return {
		id: `tile-pin-${id}`,
		icon: 'pin',
		title: pinned ? 'Unpin' : 'Pin',
		active: pinned,
		onclick: () => library.pin(pinOf(kind, id))
	};
}

/** The Add to playlist submenu: a search over the playlists, New playlist, then the listener's
 *  own. A playlist holding every song is checked and picking it takes them out with the menu
 *  left open. An album is never checked, and picking a playlist for it closes the menu. */
function playlistRows(ids: string[], { album = false }: { album?: boolean } = {}): Item[] {
	return [
		{ id: 'search-playlists', label: 'Search a playlist', search: true },
		{
			id: 'new-playlist',
			label: 'New playlist',
			icon: 'plus',
			lead: true,
			onclick: () => library.name('playlist', ids)
		},
		{ id: 'playlist-separator', separator: true, lead: true },
		...library.lists
			.filter((list) => !list.smart)
			.map((list) => ({
				id: `playlist-${list.id}`,
				label: list.name,
				cover: list.cover,
				filtered: true,
				checked: !album && ids.length > 0 && ids.every((id) => library.holds(list.id, id)),
				stays: !album,
				onclick: () => library.file(list.id, ids)
			}))
	];
}

/** Play next, Add to queue and Play last for a set of songs. */
function queueItems(ids: string[], prefix: string): Item[] {
	return [
		{
			id: `${prefix}-next`,
			label: 'Play next',
			icon: 'list-start',
			onclick: () => player.enqueue(ids, 'next')
		},
		{
			id: `${prefix}-queue`,
			label: 'Add to queue',
			icon: 'list-plus',
			onclick: () => player.enqueue(ids, 'end')
		},
		{
			id: `${prefix}-last`,
			label: 'Play last',
			icon: 'list-end',
			onclick: () => player.enqueue(ids, 'last')
		}
	];
}

/** Plays the radio seeded by the `seeds` of a song, album, artist or playlist called `name`. */
const radioItem = (id: string, name: string, seeds: Track[]): Item => ({
	id: `start-radio-${id}`,
	label: 'Start radio',
	icon: 'radio',
	onclick: () => startRadio(name, seeds.slice(0, 1))
});

/** The entry that plays a whole album, artist or playlist from its start. */
const playItem = (id: string, label: string, ids: string[], from: string, kind: string): Item => ({
	id,
	label,
	icon: 'play',
	onclick: () => player.play(ids, from, kind)
});

/** A song's menu. `album` leaves out Go to album on that album's own page, a `playlist` page
 *  adds Remove from playlist and the history adds Remove from history, as the desktop does. */
export function trackMenu(
	track: Track,
	{
		album = '',
		playlist = '',
		history = false
	}: { album?: string; playlist?: string; history?: boolean } = {}
): Sheet {
	const artist = artistOf(track.artist);
	const destinations: Item[] = [
		...(album === track.album
			? []
			: [
					{
						id: 'go-to-album',
						label: 'Go to album',
						icon: 'disc-3',
						onclick: () => route.go({ screen: 'album', id: track.album })
					}
				]),
		{
			id: 'go-to-artist',
			label: 'Go to artist',
			icon: 'guitar',
			disabled: !artist,
			onclick: () => artist && route.go({ screen: 'artist', id: artist.id })
		},
		radioItem(track.id, track.title, [track])
	];
	const liked = player.likes(track.id);
	return {
		least: ITEM_WIDTH,
		tiles: [
			heartTile(track.id, liked, () => player.toggleLike(track.id)),
			libraryTile(track.id),
			downloadTile(`song-${track.id}`, [track.id], {
				key: `song-${track.id}`,
				subject: 'Song',
				name: track.title,
				cover: track.cover
			}),
			pinTile('Song', track.id)
		],
		items: sections([
			[
				{
					id: 'add-to-playlist',
					label: 'Add to playlist',
					icon: 'square-plus',
					width: SUBMENU_WIDTH,
					submenu: playlistRows([track.id])
				},
				...(playlist
					? [
							{
								id: 'remove-from-playlist',
								label: 'Remove 1 track from playlist',
								icon: 'x',
								onclick: () => library.file(playlist, [track.id])
							}
						]
					: [])
			],
			queueItems([track.id], 'track'),
			destinations,
			[
				{
					id: 'view-details',
					label: 'View details',
					icon: 'info',
					onclick: () => route.go({ screen: 'song', id: track.id })
				},
				copyLinks('song', track.id, `${track.title} ${track.artist}`)
			],
			history
				? [
						{
							id: 'remove-from-history',
							label: 'Remove 1 track from history',
							icon: 'trash-2',
							onclick: () => library.forget(track.id)
						}
					]
				: []
		])
	};
}

/** The menu of the More button on a song's own page, which ends with what only that page offers. */
export function songMenu(track: Track): Sheet {
	const sheet = trackMenu(track);
	if (!settings.lyrics) return sheet;
	return {
		...sheet,
		items: [
			...sheet.items,
			{ id: 'song-page-actions', separator: true },
			{
				id: 'song-copy-lyrics',
				label: 'Copy lyrics',
				icon: 'copy',
				onclick: () =>
					copyText(
						lyricsFor(track.id)
							.lines.map((line) => line.text)
							.join('\n'),
						'Lyrics copied'
					)
			}
		]
	};
}

export function albumMenu(id: string): Sheet {
	const album = shelf.get(id);
	const ids = (records.get(id) ?? []).map((track) => track.id);
	const saved = library.saved(id);
	return {
		least: ITEM_WIDTH,
		tiles: [
			heartTile(id, saved, () => library.toggle(id)),
			libraryTile(id),
			downloadTile(`album-${id}`, ids, {
				key: `album-${id}`,
				subject: 'Album',
				name: album?.title ?? '',
				cover: album?.cover ?? ''
			}),
			pinTile('Album', id)
		],
		items: sections([
			[playItem('play-album', 'Play album', ids, album?.title ?? '', 'Album')],
			[
				{
					id: 'add-album-to-playlist',
					label: 'Add to playlist',
					icon: 'square-plus',
					width: SUBMENU_WIDTH,
					submenu: playlistRows(ids, { album: true })
				}
			],
			[radioItem(id, album?.title ?? '', records.get(id) ?? []), ...queueItems(ids, 'album')],
			[copyLinks('album', id, `${album?.title ?? ''} ${album?.artist ?? ''}`)]
		])
	};
}

/** The Move to folder submenu of a playlist, with the folder it stands in checked. */
function folderItem(id: string): Item {
	const here = library.folders.find((folder) => folder.playlists.includes(id));
	return {
		id: 'move-to-folder',
		label: 'Move to folder',
		icon: 'folder',
		width: SUBMENU_WIDTH,
		submenu: [
			{ id: 'search-folders', label: 'Search a folder', search: true },
			{
				id: 'folder-top',
				label: 'No folder',
				checked: !here,
				lead: true,
				onclick: () => here && library.move(id, null)
			},
			{
				id: 'new-folder',
				label: 'New folder',
				icon: 'plus',
				lead: true,
				onclick: () => library.name('folder', [id])
			},
			{ id: 'folder-separator', separator: true, lead: true },
			...library.folders.map((folder) => ({
				id: `folder-${folder.id}`,
				label: folder.name,
				checked: folder.id === here?.id,
				filtered: true,
				onclick: () => folder.id !== here?.id && library.move(id, folder.id)
			}))
		]
	};
}

export function playlistMenu(id: string): Sheet {
	const list = library.list(id);
	const songs = library.songs(id);
	const ids = songs.map((track) => track.id);
	return {
		least: ITEM_WIDTH,
		tiles: [
			downloadTile(`playlist-${id}`, ids, {
				key: `playlist-${id}`,
				subject: 'Playlist',
				name: list?.name ?? '',
				cover: list?.cover ?? ''
			}),
			pinTile('Playlist', id)
		],
		items: sections([
			[playItem('play-playlist', 'Play playlist', ids, list?.name ?? '', 'Playlist')],
			[radioItem(id, list?.name ?? '', songs), ...queueItems(ids, 'playlist')],
			[folderItem(id)],
			[
				{ id: 'playlist-visibility', label: 'Make private', icon: 'user' },
				{ id: 'edit-playlist', label: 'Edit playlist', icon: 'pencil' },
				...(list?.smart
					? [{ id: 'smart-playlist-rules', label: 'Smart rules', icon: 'list-plus' }]
					: []),
				{ id: 'delete-playlist', label: 'Delete playlist', icon: 'trash-2' }
			],
			[
				{
					id: `copy-${id}`,
					label: 'Copy link',
					icon: 'link',
					onclick: () => copyLink(shareable('playlist', id))
				}
			]
		])
	};
}

/** An artist's menu. `here` leaves out Go to artist on the artist's own page. */
export function artistMenu(id: string, { here = false }: { here?: boolean } = {}): Sheet {
	const followed = library.saved(id);
	const name = artists.find((entry) => entry.id === id)?.name ?? '';
	return {
		least: ITEM_WIDTH,
		tiles: [heartTile(id, followed, () => library.toggle(id)), pinTile('Artist', id)],
		items: sections([
			here
				? []
				: [
						{
							id: 'open-artist',
							label: 'Go to artist',
							icon: OPEN_ICON,
							onclick: () => route.go({ screen: 'artist', id })
						}
					],
			[
				playItem(
					'play-artist',
					'Play artist',
					popularOf(id).map((track) => track.id),
					name,
					'Artist'
				),
				radioItem(id, name, popularOf(id)),
				...queueItems(
					popularOf(id).map((track) => track.id),
					'artist'
				)
			],
			[copyLinks('artist', id, name)]
		])
	};
}
