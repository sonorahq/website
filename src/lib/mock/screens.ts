import type { Album, Track } from './album';
import { albums, catalogue, records, shelf, upcoming, similar } from './album';
import { player } from './player.svelte';
import { rank, type Spec } from './table';

const one = (id: string) => catalogue.get(id);

const pick = (ids: string[]) => ids.map(one).filter((track) => track !== undefined);

/** Anything a card can stand for, by its kind and its id among those. */
export type Entry = {
	kind: 'song' | 'album' | 'playlist' | 'artist' | 'folder' | 'station';
	id: string;
};

const entries = (list: string): Entry[] =>
	list.split(' ').map((one) => {
		const [kind, id] = one.split(':');
		return { kind: kind as Entry['kind'], id };
	});

/** The home page's first deck, which mixes songs with releases and playlists. */
export const quickPicks = entries(
	'song:n2 playlist:quiet-hours album:bergamasque album:gnossiennes album:je-te-veux ' +
		'song:p4 album:seasons song:t2 album:holberg song:q1 ' +
		'album:airs song:s6 album:fantaisie playlist:morning-light song:x10'
);

/** The home page's shelves in the desktop's order. A `recents` shelf's title opens Recents. */
export const homeShelves: { title: string; recents?: boolean; entries: Entry[] }[] = [
	{
		title: 'Recently played',
		recents: true,
		entries: entries(
			'playlist:quiet-hours album:pictures artist:chopin album:gymnopedies playlist:long-drives album:peer-gynt artist:debussy album:airs'
		)
	},
	{
		title: 'New Releases',
		entries: entries(
			'album:airs-harp album:childrens-corner album:greensleeves album:la-mer album:je-te-veux album:troldhaugen album:gnossiennes'
		)
	},
	{
		title: 'Stations',
		entries: entries(
			'station:piano playlist:most-played station:folk station:orchestra station:late playlist:rainy-windows'
		)
	},
	{
		title: "Editors' Picks",
		entries: entries(
			'album:preludes album:holberg album:bald-mountain album:arabesques album:gymnopedies album:nocturnes'
		)
	}
];

/** Endless radio around one theme. It has no page, so a press on its card plays it. */
export const stations = [
	{
		id: 'piano',
		name: 'Piano Station',
		cover: '/mosaic-chopin.webp',
		tracks: ['n2', 'q1', 'o1', 'c3', 'g1', 'f1', 'b3']
	},
	{
		id: 'folk',
		name: 'Folk Station',
		cover: '/cover-troldhaugen.webp',
		tracks: ['w1', 't9', 't2', 'h3', 't11', 't4']
	},
	{
		id: 'orchestra',
		name: 'Orchestra Station',
		cover: '/cover-gloria.webp',
		tracks: ['y1', 'p4', 'l3', 's6', 'p1', 's10']
	},
	{
		id: 'late',
		name: 'Late Night Station',
		cover: '/mosaic-debussy.webp',
		tracks: ['b3', 'n1', 'g3', 'o3', 'l1', 'c1']
	}
];

export const favorites = [
	...pick(['t1', 't2', 't5']),
	...upcoming.slice(0, 4),
	...similar.slice(0, 3)
].map((track, at) => ({
	...track,
	added: ['Sep 4, 2026', 'Sep 2, 2026', 'Aug 29, 2026', 'Aug 24, 2026', 'Aug 20, 2026'][at % 5]
}));

export type Hit = {
	kind: string;
	id: string;
	title: string;
	meta: string;
	cover: string;
	fallback: string;
	circle: boolean;
	track?: Track;
	to?: { screen: string; id: string };
};

export const ABOUT_FALLBACK = "Explore the artist's popular songs and releases.";

export const artists = [
	{
		id: 'traditional',
		image: '',
		name: 'Traditional',
		listeners: '2,410,338',
		biography: ''
	},
	{
		id: 'chopin',
		image: '/artist-chopin.webp',
		name: 'Frédéric Chopin',
		listeners: '8,924,715',
		biography:
			'Frédéric Chopin (1810-1849) was a Polish composer and pianist of the Romantic period, and one of the very few major composers to write almost exclusively for his own instrument. He left Warsaw at twenty and spent the rest of his life in Paris, where he taught, published, and played mostly in salons rather than concert halls. The nocturnes, ballades, mazurkas and preludes he wrote there treat the piano as a singing instrument, and the rubato they ask for is still the hardest thing about them.'
	},
	{
		id: 'debussy',
		image: '/artist-debussy.webp',
		name: 'Claude Debussy',
		listeners: '6,142,908',
		biography:
			'Claude Debussy (1862-1918) trained at the Paris Conservatoire and spent a decade pulling away from what he had been taught there. Whole-tone scales, unresolved sevenths and modes borrowed from the Javanese gamelan he heard at the 1889 Exposition gave his music a sense of colour standing in for harmonic argument. He disliked the label Impressionist, but Suite bergamasque and La mer have carried it ever since.'
	},
	{
		id: 'satie',
		image: '/artist-satie.webp',
		name: 'Erik Satie',
		listeners: '5,308,441',
		biography:
			"Erik Satie (1866-1925) worked as a cabaret pianist in Montmartre and wrote music that refused almost everything the conservatoire valued: development, climax, weight. The three Gymnopédies of 1888 are built from a handful of chords and a melody that never raises its voice. Late in life he coined the term musique d'ameublement, furniture music meant to be present without being listened to."
	},
	{
		id: 'vivaldi',
		image: '/artist-vivaldi.webp',
		name: 'Antonio Vivaldi',
		listeners: '9,776,120',
		biography:
			'Antonio Vivaldi (1678-1741) was a Venetian priest and violinist who spent most of his career teaching at the Ospedale della Pietà, an orphanage whose all-female orchestra premiered much of his work. He wrote around five hundred concertos, and The Four Seasons, published in 1725 with a sonnet attached to each concerto, is among the earliest programme music to survive in the repertoire.'
	},
	{
		id: 'grieg',
		image: '/artist-grieg.webp',
		name: 'Edvard Grieg',
		listeners: '4,015,663',
		biography:
			"Edvard Grieg (1843-1907) studied in Leipzig and returned to Norway determined to write music that sounded like the country he came from, drawing on folk dance rhythms and the sharp intervals of the Hardanger fiddle. The incidental music he wrote for Ibsen's Peer Gynt in 1875 outlived the play in the concert hall, largely on the strength of two orchestral suites he assembled from it."
	},
	{
		id: 'mussorgsky',
		image: '/artist-mussorgsky.webp',
		name: 'Modest Mussorgsky',
		listeners: '3,229,504',
		biography:
			"Modest Mussorgsky (1839-1881) was a member of The Five, the circle of Russian composers who set out to write without German models. He kept a civil service post for most of his life and left much of his music unfinished or unorchestrated. Pictures at an Exhibition, written for piano in 1874 after a memorial show of his friend Viktor Hartmann's drawings, is now heard mostly in Ravel's orchestration."
	}
];

const stamped = (ids: string[]) =>
	pick(ids).map((track, at) => ({
		...track,
		added: ['Sep 4, 2026', 'Sep 2, 2026', 'Aug 29, 2026', 'Aug 24, 2026', 'Aug 20, 2026'][at % 5]
	}));

/** A playlist, whose tracks carry the day each was added. */
export type Playlist = {
	id: string;
	name: string;
	owner: string;
	cover: string;
	tracks: (Track & { added: string })[];
	/** Whether rules fill it, so no song can be added by hand. */
	smart?: boolean;
};

export const playlists: Playlist[] = [
	{
		id: 'quiet-hours',
		name: 'Quiet Hours',
		owner: 'You',
		cover: '/mosaic-quiet-hours.webp',
		tracks: stamped(['t2', 'n2', 'b3', 'g1', 't5', 'p1', 's1', 'x1', 'b4', 'p4'])
	},
	{
		id: 'evening-studies',
		name: 'Evening Studies',
		owner: 'You',
		cover: '/mosaic-evening-studies.webp',
		tracks: stamped(['n1', 'b1', 'x2', 's6', 'n3', 'g2', 'b2', 'p2', 'x5', 'n4'])
	},
	{
		id: 'rainy-windows',
		name: 'Rainy Windows',
		owner: 'You',
		cover: '/mosaic-rainy-windows.webp',
		tracks: stamped(['g2', 't3', 'b2', 'p3', 'g3', 't6', 'n5', 'b1'])
	},
	{
		id: 'morning-light',
		name: 'Morning Light',
		owner: 'You',
		cover: '/mosaic-morning-light.webp',
		tracks: stamped(['s1', 'p1', 'b1', 'n4', 's2', 'p2', 'g1', 's3', 'x3'])
	},
	{
		id: 'long-drives',
		name: 'Long Drives',
		owner: 'You',
		cover: '/mosaic-long-drives.webp',
		tracks: stamped(['x1', 's6', 'p2', 't1', 'x5', 's11', 'n6', 't7', 'x7', 'p3', 's9'])
	},
	{
		id: 'most-played',
		name: 'Most Played',
		owner: 'You',
		cover: '/mosaic-most-played.webp',
		smart: true,
		tracks: stamped(['n2', 'b3', 'g1', 't2', 's1', 's6', 'p4', 'n8', 'p1', 't9'])
	}
];

export const played = [
	...pick(['t2', 't1']),
	...upcoming.slice(0, 3),
	...pick(['t5', 't7']),
	...similar.slice(0, 3)
].map((track, at) => ({
	...track,
	at: [
		'Just now',
		'Today at 14:02',
		'Today at 13:48',
		'Today at 13:41',
		'Today at 13:35',
		'Yesterday at 22:10',
		'Yesterday at 21:54',
		'Sep 7, 2026, 21:40',
		'Sep 7, 2026, 21:37',
		'Sep 6, 2026, 09:12'
	][at]
}));

export const localTracks = pick(['g3', 'g2', 'b1', 'b2', 'x2']).map((track, at) => ({
	...track,
	added: ['Sep 6, 2026', 'Sep 6, 2026', 'Aug 31, 2026', 'Aug 31, 2026', 'Aug 12, 2026'][at]
}));

const nameOf = (id: string) => artists.find((artist) => artist.id === id)?.name;
const newest = (one: Album, other: Album) => Number(other.released) - Number(one.released);

/** An artist's releases, newest first, each standing once for all its versions. */
export function albumsOf(id: string) {
	const name = nameOf(id);
	return albums.filter((entry) => entry.artist === name && !entry.version).sort(newest);
}

/** The other versions of a release, with the plain one among them on the page of a version. */
export function versionsOf(id: string) {
	const root = shelf.get(id)?.version ?? id;
	return albums.filter((entry) => entry.id !== id && (entry.id === root || entry.version === root));
}

/** Every song of an artist's releases, those of the newest release first. */
export function songsOf(id: string) {
	return albumsOf(id).flatMap((entry) => records.get(entry.id) ?? []);
}

/** An artist's songs, the most played first. */
export function popularOf(id: string) {
	const plays = (track: Track) => Number(track.plays.replaceAll(',', ''));
	return songsOf(id).sort((one, other) => plays(other) - plays(one));
}

/** The picture of all an artist's songs: four covers in one where enough releases have one. */
export function songsCover(id: string) {
	const covered = albumsOf(id);
	return covered.length >= 4 ? `/mosaic-${id}.webp` : (covered[0]?.cover ?? '');
}

/** The releases kept in the library. */
export const libraryAlbums = albums.filter((entry) => entry.release !== 'Single' && !entry.version);

/** The columns of the desktop's track tables, as `Table` lays them out. */
const INDEX: Spec = {
	key: 'index',
	label: '#',
	align: 'center',
	fixed: 44,
	anchored: true,
	rank: rank.essential
};
const COVER: Spec = {
	key: 'cover',
	label: '',
	thumb: true,
	anchored: true,
	sortable: false,
	rank: rank.essential
};
const TITLE: Spec = { key: 'title', label: 'Title', fill: 0.515, rank: rank.essential };
/** The artists, off until the listener turns them on, which draw under the title meanwhile. */
const ARTISTS: Spec = {
	key: 'artist',
	label: 'Artist',
	fill: 0.212,
	rank: rank.handy,
	folds: true,
	optional: true
};
const ALBUM: Spec = { key: 'album', label: 'Album', fill: 0.273, rank: rank.spare };
const ADDED_AT: Spec = {
	key: 'added',
	label: 'Date added',
	fixed: 112,
	rank: rank.nice,
	first: 'descending'
};
const PLAYED_AT: Spec = { key: 'at', label: 'Played', fixed: 168, rank: rank.nice };
const PLAYS: Spec = { key: 'plays', label: 'Plays', fixed: 112, rank: rank.nice };
const DURATION: Spec = {
	key: 'length',
	label: 'Length',
	icon: 'clock',
	align: 'right',
	fixed: 84,
	rank: rank.useful,
	rigid: true
};

export const libraryColumns: Spec[] = [INDEX, COVER, TITLE, ARTISTS, ALBUM, ADDED_AT, DURATION];

export const artistColumns: Spec[] = [
	INDEX,
	COVER,
	TITLE,
	{ ...ARTISTS, rank: rank.spare },
	{ ...ALBUM, rank: rank.handy },
	PLAYS,
	DURATION
];

export const historyColumns: Spec[] = [INDEX, COVER, TITLE, ARTISTS, ALBUM, PLAYED_AT, DURATION];

/** An album's own columns: no cover, no artist and no album, and a wider title. */
export const albumColumns: Spec[] = [
	INDEX,
	{ ...TITLE, fill: 0.665 },
	{ ...PLAYS, fixed: 108 },
	{ ...DURATION, fixed: 120 }
];

/** The day the visitor kept the album, artist or playlist at a place in the library. */
export const keptOn = (at: number) =>
	['Sep 6, 2026', 'Sep 1, 2026', 'Aug 27, 2026', 'Aug 19, 2026', 'Aug 8, 2026', 'Jul 30, 2026'][
		(at * 5) % 6
	];

const YEAR: Spec = {
	key: 'released',
	label: 'Year',
	align: 'right',
	fixed: 64,
	rank: rank.handy
};
const COUNT: Spec = {
	key: 'tracks',
	label: 'Tracks',
	align: 'right',
	fixed: 72,
	rank: rank.spare
};

export const albumsColumns: Spec[] = [
	INDEX,
	COVER,
	{ ...TITLE, label: 'Album', fill: 0.55 },
	{ key: 'artist', label: 'Artist', fill: 0.45, rank: rank.useful },
	YEAR,
	ADDED_AT,
	COUNT
];

export const artistsColumns: Spec[] = [
	INDEX,
	COVER,
	{ ...TITLE, label: 'Name', fill: 1 },
	{ ...ADDED_AT, rank: rank.handy }
];

export const playlistsColumns: Spec[] = [
	INDEX,
	COVER,
	{ ...TITLE, label: 'Name', fill: 0.55 },
	{ key: 'owner', label: 'Owner', fill: 0.45, rank: rank.nice },
	{ key: 'added', label: 'Modified', fixed: 112, rank: rank.handy },
	COUNT
];

export { shelf };

/** A playlist folder of the listener's, the desktop's `Folder`, and the playlists it holds. */
export type Folder = { id: string; name: string; playlists: string[] };

export const folders: Folder[] = [
	{ id: 'study', name: 'Study', playlists: ['evening-studies', 'rainy-windows'] }
];

/** What sits in a folder, as its card and page caption it. */
export const holding = (folder: Folder) =>
	`${folder.playlists.length} playlist${folder.playlists.length === 1 ? '' : 's'}`;

/** A release an artist has announced, which their page counts down to until it is out. */
export const announced: Record<string, { title: string; cover: string; at: number }> = {
	chopin: {
		title: 'Études, Op. 25',
		cover: '/cover-nocturnes.webp',
		at: Date.now() + (3 * 86400 + 4 * 3600 + 12 * 60 + 9) * 1000
	}
};

/** Whether playback runs from the album or playlist `name`, the desktop's `engaged`. */
export const engaged = (name: string, kind: string) =>
	player.from.name === name && player.from.kind === kind;

/** Starts a list of songs in a random order and leaves shuffle on, as a page's Shuffle button does. */
export function playShuffled(ids: string[], name: string, kind: string) {
	if (!player.shuffle) player.toggleShuffle();
	player.play(ids, name, kind);
}
