/** What the listener saved and pinned in the mock, shared by the pages, the menus and the sidebar. */
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { catalogue, pinned, shelf } from '$lib/mock/album';
import type { Sheet } from '$lib/mock/menu.svelte';
import {
	artists,
	favorites,
	folders,
	played,
	playlists,
	type Folder,
	type Playlist
} from '$lib/mock/screens';
import { toasts } from '$lib/mock/toasts.svelte';

export type Pin = (typeof pinned)[number];

const saved = new SvelteSet<string>(['bergamasque', 'seasons', 'chopin']);
let pins = $state<Pin[]>([...pinned]);
/** The songs and albums kept in the library, which the Library tile of a menu adds and removes. */
const shelved = new SvelteSet<string>([...favorites.map((track) => track.id), ...saved]);
/** Songs added to or taken out of a playlist from a menu, over what the playlist starts with. */
const filed = new SvelteSet<string>();
const unfiled = new SvelteSet<string>();
/** The playlists and folders the visitor made, which last until the page is left. */
let lists = $state<Playlist[]>([]);
let shelves = $state<Folder[]>([]);
/** What the dialog that names a new playlist or folder is making, while it is up. */
let naming = $state<'playlist' | 'folder' | null>(null);
/** What goes into it once it is made: songs for a playlist, a playlist for a folder. */
let waiting: string[] = [];
/** The folder a playlist was moved to, or `null` for none, over where it starts. */
const moved = new SvelteMap<string, string | null>();
/** What the visitor played, the latest first. */
let heard = $state.raw(played);
const slot = (list: string, track: string) => `${list}:${track}`;

/** The pin an album, playlist or artist gets in the sidebar. */
export function pinOf(kind: 'Album' | 'Playlist' | 'Artist' | 'Song', id: string): Pin | null {
	if (kind === 'Song') {
		const track = catalogue.get(id);
		if (!track) return null;
		return {
			id,
			title: track.title,
			kind,
			icon: 'music',
			cover: track.cover,
			to: { screen: 'song', id }
		};
	}
	if (kind === 'Album') {
		const album = shelf.get(id);
		if (!album) return null;
		return {
			id,
			title: album.title,
			kind,
			icon: 'disc-3',
			cover: album.cover,
			release: album.release,
			to: { screen: 'album', id }
		};
	}
	if (kind === 'Playlist') {
		const list = library.list(id);
		if (!list) return null;
		return {
			id,
			title: list.name,
			kind,
			icon: 'list',
			cover: list.cover,
			to: { screen: 'playlist', id }
		};
	}
	const artist = artists.find((entry) => entry.id === id);
	if (!artist) return null;
	return {
		id,
		title: artist.name,
		kind,
		icon: 'user',
		cover: artist.image,
		round: true,
		to: { screen: 'artist', id }
	};
}

export const library = {
	/** Every playlist, the ones made here after the rest. */
	get lists() {
		return [...playlists, ...lists];
	},
	get folders() {
		return [...folders, ...shelves].map((folder) => ({
			...folder,
			playlists: [
				...folder.playlists.filter((id) => !moved.has(id)),
				...[...moved].filter(([, to]) => to === folder.id).map(([id]) => id)
			]
		}));
	},
	/** The playlists that stand in no folder. */
	get loose() {
		return this.lists.filter(
			(list) => !this.folders.some((one) => one.playlists.includes(list.id))
		);
	},
	list(id: string) {
		return this.lists.find((list) => list.id === id);
	},
	folder(id: string) {
		return this.folders.find((folder) => folder.id === id);
	},
	get naming() {
		return naming;
	},
	/**
	 * Opens the dialog that names a new playlist or folder, or closes it with `null`. The songs or
	 * the playlist in `inside` go into it once it is made.
	 */
	name(kind: 'playlist' | 'folder' | null, inside: string[] = []) {
		naming = kind;
		waiting = inside;
	},
	/** Makes the playlist or folder the dialog has named and closes the dialog. */
	make(name: string) {
		const id = `made-${lists.length + shelves.length}`;
		if (naming === 'folder') {
			shelves.push({ id, name, playlists: [] });
			for (const list of waiting) moved.set(list, id);
			toasts.show('Folder created');
		} else {
			lists.push({ id, name, owner: 'You', cover: '', tracks: [] });
			for (const track of waiting) filed.add(slot(id, track));
			toasts.show('Playlist created');
		}
		naming = null;
		waiting = [];
	},
	get pins() {
		return pins;
	},
	saved(id: string) {
		return saved.has(id);
	},
	toggle(id: string) {
		if (saved.has(id)) saved.delete(id);
		else saved.add(id);
	},
	shelved(id: string) {
		return shelved.has(id);
	},
	shelve(id: string) {
		if (shelved.has(id)) shelved.delete(id);
		else shelved.add(id);
	},
	holds(list: string, track: string) {
		const key = slot(list, track);
		if (filed.has(key)) return true;
		if (unfiled.has(key)) return false;
		return this.list(list)?.tracks.some((one) => one.id === track) ?? false;
	},
	/** The ids of songs a menu added to a playlist past what it starts with, in the order added. */
	added(list: string) {
		return [...filed]
			.filter((key) => key.startsWith(`${list}:`))
			.map((key) => key.slice(list.length + 1));
	},
	/** The songs of a playlist as it stands, those put in from a menu last. */
	songs(id: string) {
		const list = this.list(id);
		if (!list) return [];
		return [
			...list.tracks.filter((track) => this.holds(id, track.id)),
			...this.added(id)
				.filter((track) => !list.tracks.some((one) => one.id === track))
				.flatMap((track) => catalogue.get(track) ?? [])
				.map((track) => ({ ...track, added: 'Today' }))
		];
	},
	/** Moves a playlist into a folder, or out of the one it is in with `null`. */
	move(list: string, folder: string | null) {
		moved.set(list, folder);
		if (folder) toasts.show('Moved to {name}', { name: this.folder(folder)?.name });
		else toasts.show('Moved out of the folder');
	},
	/** Adds songs to a playlist, or takes them out when it already holds every one. */
	file(list: string, tracks: string[]) {
		const all = tracks.every((track) => this.holds(list, track));
		toasts.show(all ? 'Removed from {name}' : 'Added to {name}', {
			name: this.list(list)?.name,
			undo: all ? () => this.file(list, tracks) : undefined
		});
		for (const track of tracks) {
			const key = slot(list, track);
			filed.delete(key);
			unfiled.delete(key);
			if (all) unfiled.add(key);
			else filed.add(key);
		}
	},
	/** The songs played lately, the latest first. */
	get heard() {
		return heard;
	},
	/** Takes a song out of the listening history, or every one without an id. */
	forget(id?: string) {
		heard = id ? heard.filter((track) => track.id !== id) : [];
	},
	pinned(id: string) {
		return pins.some((pin) => pin.id === id);
	},
	pin(pin: Pin | null) {
		if (!pin) return;
		pins = this.pinned(pin.id) ? pins.filter((entry) => entry.id !== pin.id) : [...pins, pin];
	}
};

/** What the chevron beside New playlist opens: the other things the Playlists page can make. */
export const createSheet = (): Sheet => ({
	items: [
		{
			id: 'new-folder',
			label: 'New folder',
			icon: 'folder-plus',
			onclick: () => library.name('folder')
		},
		{ id: 'import-playlist', label: 'Import playlist…', icon: 'file-music' },
		{ id: 'playlist-from-folder', label: 'Playlist from folder…', icon: 'folder-open' }
	]
});
