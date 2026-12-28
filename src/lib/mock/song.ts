/** What the song page, the genre pages and the search know about the catalogue past its albums. */
import { albums, catalogue, records, shelf, type Track } from '$lib/mock/album';
import { accounts } from '$lib/mock/accounts.svelte';
import { player } from '$lib/mock/player.svelte';
import type { Stop } from '$lib/mock/route.svelte';
import { artists, favorites, played, playlists, type Hit } from '$lib/mock/screens';

/** The genres of every album, which its songs share. */
const GENRES: Record<string, string[]> = {
	airs: ['Ballads', 'Folk', 'Traditional'],
	'airs-harp': ['Folk', 'Harp', 'Traditional'],
	greensleeves: ['Ballads', 'Folk', 'Traditional'],
	nocturnes: ['Nocturnes', 'Piano', 'Romantic'],
	'nocturnes-rolls': ['Nocturnes', 'Piano', 'Romantic'],
	fantaisie: ['Piano', 'Romantic'],
	waltz: ['Dances', 'Piano', 'Romantic', 'Waltzes'],
	preludes: ['Piano', 'Preludes', 'Romantic'],
	mazurkas: ['Dances', 'Piano', 'Romantic'],
	bergamasque: ['Impressionist', 'Piano', 'Suites'],
	'childrens-corner': ['Impressionist', 'Piano', 'Suites'],
	'la-mer': ['Impressionist', 'Orchestral'],
	arabesques: ['Impressionist', 'Piano'],
	gymnopedies: ['Ambient', 'Minimalism', 'Piano'],
	gnossiennes: ['Ambient', 'Minimalism', 'Piano'],
	'je-te-veux': ['Cabaret', 'Piano', 'Waltzes'],
	seasons: ['Baroque', 'Concertos', 'Strings'],
	gloria: ['Baroque', 'Choral'],
	'peer-gynt': ['Orchestral', 'Romantic', 'Suites'],
	holberg: ['Dances', 'Romantic', 'Strings', 'Suites'],
	troldhaugen: ['Piano', 'Romantic'],
	pictures: ['Orchestral', 'Romantic', 'Suites'],
	'bald-mountain': ['Orchestral', 'Romantic']
};

export const kindsOf = (album: string): string[] => GENRES[album] ?? [];

/** The genres the search page offers, in the order of the alphabet, and the albums each holds. */
export const kinds = [...new Set(Object.values(GENRES).flat())].sort().map((name) => ({
	id: name.toLowerCase(),
	name,
	albums: Object.keys(GENRES).filter((album) => GENRES[album].includes(name))
}));

/** The songs of an album in its order. */
export const listOf = (album: string): Track[] => records.get(album) ?? [];

export const artistOf = (name: string) => artists.find((artist) => artist.name === name);

/**
 * The page the title of the playing song opens, as the desktop's `title_page`: the song's own on
 * SoundCloud and for a song outside any album, and otherwise its album.
 */
export const titlePage = (track: Track): Stop =>
	accounts.active !== 'soundcloud' && shelf.has(track.album)
		? { screen: 'album', id: track.album }
		: { screen: 'song', id: track.id };

/** Someone credited on a song: what they did, and the page to open when the catalogue has one. */
export type Credit = { name: string; roles: string; image: string; artist: string };

/** Who besides the performer worked on an album's pieces, all long in the public domain. */
const HANDS: Record<string, [name: string, roles: string][]> = {
	nocturnes: [['Maurice Schlesinger', 'Publisher']],
	bergamasque: [['Eugène Fromont', 'Publisher']],
	seasons: [['Michel-Charles Le Cène', 'Publisher']],
	'peer-gynt': [['Henrik Ibsen', 'Writer']],
	pictures: [['Maurice Ravel', 'Arranger']],
	'bald-mountain': [['Nikolai Rimsky-Korsakov', 'Arranger']],
	'je-te-veux': [['Henry Pacory', 'Lyricist']],
	preludes: [['Camille Pleyel', 'Publisher']]
};
/** The same for single songs. */
const SONG_HANDS: Record<string, [name: string, roles: string][]> = {
	g1: [['Claude Debussy', 'Arranger']],
	g3: [['Claude Debussy', 'Arranger']],
	t6: [['W. B. Yeats', 'Lyricist']],
	t7: [['Samuel Ferguson', 'Lyricist']]
};

/** The people behind a song, its performer first. Empty when that is all there is to say. */
export function creditsOf(track: Track): Credit[] {
	const hands = [...(HANDS[track.album] ?? []), ...(SONG_HANDS[track.id] ?? [])];
	if (!hands.length) return [];
	const lead = track.artist === 'Traditional' ? 'Main artist' : 'Main artist, Composer';
	return [[track.artist, lead] as [string, string], ...hands].map(([name, roles]) => {
		const artist = artistOf(name);
		return { name, roles, image: artist?.image ?? '', artist: artist?.id ?? '' };
	});
}

/** Beats per minute of the songs whose score or tradition settles one. */
const TEMPOS: Record<string, number> = {
	t2: 118,
	t5: 72,
	t9: 104,
	n2: 66,
	b3: 58,
	b4: 144,
	g1: 72,
	g2: 66,
	g3: 63,
	s1: 104,
	s6: 156,
	s10: 88,
	p1: 60,
	p4: 138,
	x1: 104,
	x10: 84
};

/** The languages of the albums with a voice on them. The rest are played alone. */
const LANGUAGES: Record<string, string> = {
	airs: 'English',
	greensleeves: 'English',
	gloria: 'Latin',
	'je-te-veux': 'French'
};

/** The facts of the fine print, those nobody knows left out. */
export function factsOf(track: Track): { name: string; value: string }[] {
	const label = shelf.get(track.album)?.label;
	const tempo = TEMPOS[track.id];
	return [
		...(label ? [{ name: 'Label', value: label }] : []),
		...(tempo ? [{ name: 'Tempo', value: `${tempo} BPM` }] : []),
		{ name: 'Language', value: LANGUAGES[track.album] ?? 'No linguistic content' }
	];
}

/** What the listener did with a song: its plays, when it was last on and when it was liked. */
export function historyOf(track: Track) {
	const heard = played.filter((entry) => entry.id === track.id);
	return {
		plays: heard.length,
		last: heard[0]?.at ?? '',
		liked: favorites.find((entry) => entry.id === track.id)?.added ?? ''
	};
}

/** A play count as the song page writes it, such as 164M or 4.2K. */
export function short(count: string): string {
	const whole = Number(count.replaceAll(',', ''));
	const [value, unit] =
		whole >= 1e9 ? [whole / 1e9, 'B'] : whole >= 1e6 ? [whole / 1e6, 'M'] : [whole / 1e3, 'K'];
	if (whole < 1000) return String(whole);
	const tenths = Math.floor(value * 10) / 10;
	return `${value >= 100 || tenths % 1 === 0 ? Math.floor(value) : tenths.toFixed(1)}${unit}`;
}

/** Up to `most` songs of other albums that share a genre with this one, taken from each in turn. */
export function similarTo(track: Track, most = 18): Track[] {
	const own = kindsOf(track.album);
	const near = albums
		.filter((entry) => entry.id !== track.album && !entry.version)
		.map((entry) => ({
			songs: listOf(entry.id),
			shared: kindsOf(entry.id).filter((kind) => own.includes(kind)).length
		}))
		.sort((one, other) => other.shared - one.shared);
	const kept = near.some((entry) => entry.shared) ? near.filter((entry) => entry.shared) : near;
	const found: Track[] = [];
	for (let at = 0; found.length < most && kept.some((entry) => at < entry.songs.length); at += 1)
		for (const entry of kept) if (entry.songs[at]) found.push(entry.songs[at]);
	return found.slice(0, most);
}

/** Plays a song and the ones like it after it. The song playing already pauses or goes on instead. */
export function playRadio(track: Track) {
	if (player.id === track.id) player.toggle();
	else startRadio(track.title, [track]);
}

/** Starts a radio named after what seeded it: the `seeds`, then songs like the first of them. */
export function startRadio(name: string, seeds: Track[]) {
	if (!seeds.length) return;
	const [first] = seeds;
	const rest = similarTo(first).filter((track) => track.id !== first.id);
	player.play([first.id, ...rest.map((track) => track.id)], name, 'Radio');
}

const songHit = (track: Track): Hit => ({
	kind: 'Song',
	id: `song-${track.id}`,
	title: track.title,
	meta: track.artist,
	cover: track.cover,
	fallback: 'music',
	circle: false,
	track
});

const artistHit = (artist: (typeof artists)[number]): Hit => ({
	kind: 'Artist',
	id: `artist-${artist.id}`,
	title: artist.name,
	meta: '',
	cover: artist.image,
	fallback: 'user-round',
	circle: true,
	to: { screen: 'artist', id: artist.id }
});

export const albumHit = (album: (typeof albums)[number]): Hit => ({
	kind: 'Album',
	id: `album-${album.id}`,
	title: album.title,
	meta: album.artist,
	cover: album.cover,
	fallback: 'music',
	circle: false,
	to: { screen: 'album', id: album.id }
});

const playlistHit = (list: (typeof playlists)[number]): Hit => ({
	kind: 'Playlist',
	id: `playlist-${list.id}`,
	title: list.name,
	meta: list.owner,
	cover: list.cover,
	fallback: 'list-music',
	circle: false,
	to: { screen: 'playlist', id: list.id }
});

/** The past searches a visitor finds, each the thing that was opened. */
export const opened = (): Hit[] => [
	...artists.filter((artist) => artist.id === 'debussy').map(artistHit),
	...['n2', 'g1'].flatMap((id) => catalogue.get(id) ?? []).map(songHit),
	...albums.filter((album) => album.id === 'seasons').map(albumHit)
];

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Everything that answers `query`, the closest first: what is called so, then what is by someone
 * called so, then what is of such a genre or holds such songs. The most played songs lead among
 * equals. Accents do not matter.
 */
export function find(query: string): Hit[] {
	const needle = plain(query.trim());
	if (!needle) return [];
	const near = (title: string, by: string[], about: string[]) => {
		const name = plain(title);
		if (name.startsWith(needle)) return 0;
		if (name.split(/[\s,.(-]+/).some((word) => word.startsWith(needle))) return 1;
		if (name.includes(needle)) return 2;
		if (by.some((text) => plain(text).includes(needle))) return 3;
		return about.some((text) => plain(text).includes(needle)) ? 4 : null;
	};
	const scored: { hit: Hit; score: number }[] = [];
	const add = (hit: Hit, score: number | null) => {
		if (score !== null) scored.push({ hit, score });
	};
	for (const artist of artists)
		add(
			artistHit(artist),
			near(
				artist.name,
				[],
				albums
					.filter((album) => album.artist === artist.name)
					.flatMap((album) => [album.title, ...kindsOf(album.id)])
			)
		);
	for (const track of catalogue.values())
		add(
			songHit(track),
			near(track.title, [track.artist, shelf.get(track.album)?.title ?? ''], kindsOf(track.album))
		);
	for (const album of albums)
		add(albumHit(album), near(album.title, [album.artist], kindsOf(album.id)));
	for (const list of playlists)
		add(
			playlistHit(list),
			near(
				list.name,
				[],
				list.tracks.flatMap((track) => [track.title, track.artist])
			)
		);
	const plays = ({ track }: Hit) => Number(track?.plays.replaceAll(',', '') ?? 0);
	return scored
		.sort((one, other) => one.score - other.score || plays(other.hit) - plays(one.hit))
		.map(({ hit }) => hit);
}
