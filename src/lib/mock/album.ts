/** One hue and saturation of a cover, as the window's adaptive colours take them. */
type Tone = { hue: number; saturation: number };

/** A release of the mock's catalogue, all of it public domain music under public domain paintings. */
export type Album = {
	id: string;
	title: string;
	artist: string;
	/** The year it came out. */
	released: string;
	/** The day it came out as its page words it, where more than the year is known. */
	date?: string;
	cover: string;
	/** What its page and the home page call it. */
	release: 'Album' | 'Single' | 'EP';
	/** The label under its songs. */
	label?: string;
	/** The release this is another version of, whose artist lists only that one. */
	version?: string;
	tint: Tone & { second: Tone };
};

export const albums: Album[] = [
	{
		id: 'airs',
		title: 'Airs and Ballads',
		artist: 'Traditional',
		released: '1912',
		date: 'Sep 14, 1912',
		cover: '/cover-airs.webp',
		release: 'Album',
		label: 'Field Recordings',
		tint: { hue: 171.89, saturation: 0.371, second: { hue: 32, saturation: 0.45 } }
	},
	{
		id: 'nocturnes',
		title: 'Nocturnes',
		artist: 'Frédéric Chopin',
		released: '1846',
		cover: '/cover-nocturnes.webp',
		release: 'Album',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'bergamasque',
		title: 'Suite bergamasque',
		artist: 'Claude Debussy',
		released: '1905',
		cover: '/cover-bergamasque.webp',
		release: 'Album',
		tint: { hue: 202.07, saturation: 0.299, second: { hue: 120, saturation: 0.35 } }
	},
	{
		id: 'gymnopedies',
		title: 'Gymnopédies',
		artist: 'Erik Satie',
		released: '1888',
		cover: '/cover-gymnopedies.webp',
		release: 'Album',
		tint: { hue: 94.64, saturation: 0.307, second: { hue: 330, saturation: 0.4 } }
	},
	{
		id: 'seasons',
		title: 'The Four Seasons',
		artist: 'Antonio Vivaldi',
		released: '1725',
		cover: '/cover-seasons.webp',
		release: 'Album',
		tint: { hue: 48.64, saturation: 0.722, second: { hue: 160, saturation: 0.45 } }
	},
	{
		id: 'peer-gynt',
		title: 'Peer Gynt, Op. 46',
		artist: 'Edvard Grieg',
		released: '1875',
		cover: '/cover-peer-gynt.webp',
		release: 'Album',
		tint: { hue: 22.62, saturation: 0.368, second: { hue: 215, saturation: 0.5 } }
	},
	{
		id: 'pictures',
		title: 'Pictures at an Exhibition',
		artist: 'Modest Mussorgsky',
		released: '1874',
		cover: '/cover-pictures.webp',
		release: 'Album',
		tint: { hue: 9.28, saturation: 0.622, second: { hue: 205, saturation: 0.55 } }
	},
	{
		id: 'airs-harp',
		title: 'Airs and Ballads (Solo Harp)',
		artist: 'Traditional',
		released: '1913',
		cover: '/cover-airs-harp.webp',
		release: 'Album',
		label: 'Field Recordings',
		version: 'airs',
		tint: { hue: 171.89, saturation: 0.371, second: { hue: 32, saturation: 0.45 } }
	},
	{
		id: 'greensleeves',
		title: 'Greensleeves',
		artist: 'Traditional',
		released: '1909',
		cover: '/cover-greensleeves.webp',
		release: 'Single',
		label: 'Field Recordings',
		tint: { hue: 171.89, saturation: 0.371, second: { hue: 32, saturation: 0.45 } }
	},
	{
		id: 'fantaisie',
		title: 'Fantaisie-Impromptu',
		artist: 'Frédéric Chopin',
		released: '1855',
		cover: '/cover-fantaisie.webp',
		release: 'Single',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'waltz',
		title: 'Minute Waltz',
		artist: 'Frédéric Chopin',
		released: '1847',
		cover: '/cover-waltz.webp',
		release: 'Single',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'preludes',
		title: 'Préludes, Op. 28',
		artist: 'Frédéric Chopin',
		released: '1839',
		cover: '/cover-preludes.webp',
		release: 'Album',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'mazurkas',
		title: 'Mazurkas, Op. 17',
		artist: 'Frédéric Chopin',
		released: '1834',
		cover: '/cover-mazurkas.webp',
		release: 'EP',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'nocturnes-rolls',
		title: 'Nocturnes (Piano Rolls)',
		artist: 'Frédéric Chopin',
		released: '1905',
		cover: '/cover-nocturnes-rolls.webp',
		release: 'Album',
		version: 'nocturnes',
		tint: { hue: 218.72, saturation: 0.368, second: { hue: 48, saturation: 0.75 } }
	},
	{
		id: 'childrens-corner',
		title: "Children's Corner",
		artist: 'Claude Debussy',
		released: '1908',
		date: 'Dec 18, 1908',
		cover: '/cover-childrens-corner.webp',
		release: 'EP',
		tint: { hue: 202.07, saturation: 0.299, second: { hue: 120, saturation: 0.35 } }
	},
	{
		id: 'la-mer',
		title: 'La mer',
		artist: 'Claude Debussy',
		released: '1905',
		date: 'Oct 15, 1905',
		cover: '/cover-la-mer.webp',
		release: 'Album',
		tint: { hue: 202.07, saturation: 0.299, second: { hue: 120, saturation: 0.35 } }
	},
	{
		id: 'arabesques',
		title: 'Deux arabesques',
		artist: 'Claude Debussy',
		released: '1891',
		cover: '/cover-arabesques.webp',
		release: 'Single',
		tint: { hue: 202.07, saturation: 0.299, second: { hue: 120, saturation: 0.35 } }
	},
	{
		id: 'gnossiennes',
		title: 'Gnossiennes',
		artist: 'Erik Satie',
		released: '1893',
		cover: '/cover-gnossiennes.webp',
		release: 'EP',
		tint: { hue: 94.64, saturation: 0.307, second: { hue: 330, saturation: 0.4 } }
	},
	{
		id: 'je-te-veux',
		title: 'Je te veux',
		artist: 'Erik Satie',
		released: '1903',
		cover: '/cover-je-te-veux.webp',
		release: 'Single',
		tint: { hue: 94.64, saturation: 0.307, second: { hue: 330, saturation: 0.4 } }
	},
	{
		id: 'gloria',
		title: 'Gloria in D major',
		artist: 'Antonio Vivaldi',
		released: '1715',
		cover: '/cover-gloria.webp',
		release: 'Album',
		tint: { hue: 48.64, saturation: 0.722, second: { hue: 160, saturation: 0.45 } }
	},
	{
		id: 'holberg',
		title: 'Holberg Suite',
		artist: 'Edvard Grieg',
		released: '1884',
		cover: '/cover-holberg.webp',
		release: 'EP',
		tint: { hue: 22.62, saturation: 0.368, second: { hue: 215, saturation: 0.5 } }
	},
	{
		id: 'troldhaugen',
		title: 'Wedding Day at Troldhaugen',
		artist: 'Edvard Grieg',
		released: '1897',
		cover: '/cover-troldhaugen.webp',
		release: 'Single',
		tint: { hue: 22.62, saturation: 0.368, second: { hue: 215, saturation: 0.5 } }
	},
	{
		id: 'bald-mountain',
		title: 'Night on Bald Mountain',
		artist: 'Modest Mussorgsky',
		released: '1867',
		cover: '/cover-bald-mountain.webp',
		release: 'Single',
		tint: { hue: 9.28, saturation: 0.622, second: { hue: 205, saturation: 0.55 } }
	}
];

export const shelf = new Map(albums.map((entry) => [entry.id, entry]));

export const album = albums[0];

export const origin = { name: 'Quiet Hours', kind: 'Playlist' };

export type Track = {
	id: string;
	album: string;
	title: string;
	length: number;
	plays: string;
	artist: string;
	cover: string;
};

const listing = (id: string, rows: [string, string, number, string][]) =>
	rows.map(([key, title, length, plays]) => ({
		id: key,
		album: id,
		title,
		length,
		plays,
		artist: shelf.get(id)?.artist ?? '',
		cover: shelf.get(id)?.cover ?? ''
	}));

export const records = new Map([
	[
		'airs',
		listing('airs', [
			['t1', 'The Water Is Wide', 224, '38,914,207'],
			['t2', 'The Wild Rover', 192, '164,772,530'],
			['t3', 'Wild Mountain Thyme', 241, '21,608,449'],
			['t4', 'She Moved Through the Fair', 267, '46,330,915'],
			['t5', 'Loch Lomond', 198, '29,447,186'],
			['t6', 'Down by the Sally Gardens', 212, '18,905,344'],
			['t7', 'The Lark in the Clear Air', 176, '9,662,801'],
			['t8', 'Black Is the Colour', 254, '24,118,673'],
			['t9', 'Scarborough Fair', 231, '87,504,962'],
			['t10', 'The Ash Grove', 189, '11,236,058'],
			['t11', 'Shenandoah', 246, '33,870,412'],
			['t12', 'The Snowy-Breasted Pearl', 208, '7,491,325']
		])
	],
	[
		'nocturnes',
		listing('nocturnes', [
			['n1', 'Nocturne in B-flat minor, Op. 9 No. 1', 340, '58,204,117'],
			['n2', 'Nocturne in E-flat major, Op. 9 No. 2', 273, '312,884,905'],
			['n3', 'Nocturne in B major, Op. 9 No. 3', 380, '27,441,690'],
			['n4', 'Nocturne in F major, Op. 15 No. 1', 290, '19,338,472'],
			['n5', 'Nocturne in F-sharp major, Op. 15 No. 2', 218, '44,905,318'],
			['n6', 'Nocturne in G minor, Op. 15 No. 3', 245, '15,772,046'],
			['n7', 'Nocturne in C-sharp minor, Op. 27 No. 1', 318, '31,660,529'],
			['n8', 'Nocturne in D-flat major, Op. 27 No. 2', 342, '96,118,734']
		])
	],
	[
		'bergamasque',
		listing('bergamasque', [
			['b1', 'Prélude', 252, '19,884,207'],
			['b2', 'Menuet', 269, '12,660,458'],
			['b3', 'Clair de Lune', 303, '204,338,061'],
			['b4', 'Passepied', 224, '28,715,440']
		])
	],
	[
		'gymnopedies',
		listing('gymnopedies', [
			['g1', 'Gymnopédie No. 1', 201, '188,470,552'],
			['g2', 'Gymnopédie No. 2', 167, '44,905,612'],
			['g3', 'Gymnopédie No. 3', 154, '52,013,905']
		])
	],
	[
		'seasons',
		listing('seasons', [
			['s1', 'Spring, I. Allegro', 198, '141,927,306'],
			['s2', 'Spring, II. Largo', 158, '38,204,915'],
			['s3', 'Spring, III. Allegro pastorale', 244, '29,118,660'],
			['s4', 'Summer, I. Allegro non molto', 320, '24,905,371'],
			['s5', 'Summer, II. Adagio', 133, '17,660,204'],
			['s6', 'Summer, III. Presto', 171, '129,447,318'],
			['s7', 'Autumn, I. Allegro', 300, '33,884,702'],
			['s8', 'Autumn, II. Adagio molto', 155, '14,338,905'],
			['s9', 'Autumn, III. Allegro', 194, '21,470,663'],
			['s10', 'Winter, I. Allegro non molto', 208, '47,913,228'],
			['s11', 'Winter, II. Largo', 132, '74,860,219'],
			['s12', 'Winter, III. Allegro', 202, '26,204,881']
		])
	],
	[
		'peer-gynt',
		listing('peer-gynt', [
			['p1', 'Morning Mood', 227, '96,215,884'],
			['p2', "Anitra's Dance", 192, '17,236,940'],
			['p3', 'Åse’s Death', 267, '13,905,472'],
			['p4', 'In the Hall of the Mountain King', 153, '112,504,733']
		])
	],
	[
		'pictures',
		listing('pictures', [
			['x1', 'Promenade', 94, '33,608,197'],
			['x2', 'The Old Castle', 278, '15,772,384'],
			['x3', 'Tuileries', 62, '8,204,915'],
			['x4', 'Bydło', 174, '11,338,206'],
			['x5', 'Ballet of the Unhatched Chicks', 74, '9,318,072'],
			['x6', 'Samuel Goldenberg and Schmuÿle', 128, '7,660,441'],
			['x7', 'The Market at Limoges', 82, '6,905,133'],
			['x8', 'Catacombae', 121, '5,884,720'],
			['x9', "The Hut on Fowl's Legs", 208, '18,447,905'],
			['x10', 'The Great Gate of Kiev', 341, '41,392,678']
		])
	],
	[
		'airs-harp',
		listing('airs-harp', [
			['h1', 'Loch Lomond (Solo Harp)', 211, '3,118,402'],
			['h2', 'The Ash Grove (Solo Harp)', 196, '2,740,866'],
			['h3', 'Scarborough Fair (Solo Harp)', 243, '9,204,517'],
			['h4', 'Shenandoah (Solo Harp)', 228, '4,015,093']
		])
	],
	['greensleeves', listing('greensleeves', [['w1', 'Greensleeves', 217, '72,391,845']])],
	[
		'fantaisie',
		listing('fantaisie', [
			['f1', 'Fantaisie-Impromptu in C-sharp minor, Op. 66', 301, '141,206,338']
		])
	],
	['waltz', listing('waltz', [['m1', 'Waltz in D-flat major, Op. 64 No. 1', 112, '118,530,274']])],
	[
		'preludes',
		listing('preludes', [
			['c1', 'Prélude in E minor, Op. 28 No. 4', 134, '87,412,650'],
			['c2', 'Prélude in A major, Op. 28 No. 7', 52, '24,370,911'],
			['c3', 'Prélude in D-flat major, Op. 28 No. 15', 327, '102,944,186'],
			['c4', 'Prélude in C minor, Op. 28 No. 20', 101, '16,208,733']
		])
	],
	[
		'mazurkas',
		listing('mazurkas', [
			['z1', 'Mazurka in B-flat major, Op. 17 No. 1', 141, '6,804,229'],
			['z2', 'Mazurka in E minor, Op. 17 No. 2', 118, '5,917,360'],
			['z3', 'Mazurka in A-flat major, Op. 17 No. 3', 256, '4,330,718'],
			['z4', 'Mazurka in A minor, Op. 17 No. 4', 263, '29,615,402']
		])
	],
	[
		'nocturnes-rolls',
		listing('nocturnes-rolls', [
			['r1', 'Nocturne in E-flat major, Op. 9 No. 2 (Piano Roll)', 258, '5,612,047'],
			['r2', 'Nocturne in F-sharp major, Op. 15 No. 2 (Piano Roll)', 224, '2,905,381'],
			['r3', 'Nocturne in D-flat major, Op. 27 No. 2 (Piano Roll)', 329, '3,477,215']
		])
	],
	[
		'childrens-corner',
		listing('childrens-corner', [
			['k1', 'Doctor Gradus ad Parnassum', 138, '21,860,417'],
			['k2', "Jimbo's Lullaby", 196, '7,335,902'],
			['k3', 'Serenade for the Doll', 171, '8,120,664'],
			['k4', 'The Snow Is Dancing', 163, '11,749,038'],
			['k5', 'The Little Shepherd', 149, '9,662,351'],
			['k6', "Golliwogg's Cakewalk", 184, '34,281,790']
		])
	],
	[
		'la-mer',
		listing('la-mer', [
			['l1', 'From Dawn to Noon on the Sea', 527, '12,704,633'],
			['l2', 'Play of the Waves', 412, '9,381,250'],
			['l3', 'Dialogue of the Wind and the Sea', 489, '14,066,918']
		])
	],
	[
		'arabesques',
		listing('arabesques', [
			['q1', 'Arabesque No. 1', 274, '158,903,427'],
			['q2', 'Arabesque No. 2', 221, '19,470,358']
		])
	],
	[
		'gnossiennes',
		listing('gnossiennes', [
			['o1', 'Gnossienne No. 1', 212, '173,058,294'],
			['o2', 'Gnossienne No. 2', 136, '31,604,872'],
			['o3', 'Gnossienne No. 3', 168, '47,290,615']
		])
	],
	['je-te-veux', listing('je-te-veux', [['j1', 'Je te veux', 316, '39,817,206']])],
	[
		'gloria',
		listing('gloria', [
			['a1', 'Gloria in excelsis Deo', 146, '28,440,973'],
			['a2', 'Et in terra pax', 318, '10,275,816'],
			['a3', 'Laudamus te', 139, '8,904,122'],
			['a4', 'Domine Deus', 254, '13,518,640']
		])
	],
	[
		'holberg',
		listing('holberg', [
			['e1', 'Praeludium', 164, '22,093,581'],
			['e2', 'Sarabande', 231, '6,740,219'],
			['e3', 'Gavotte', 209, '5,381,907'],
			['e4', 'Air', 342, '9,028,456'],
			['e5', 'Rigaudon', 238, '4,617,330']
		])
	],
	[
		'troldhaugen',
		listing('troldhaugen', [['d1', 'Wedding Day at Troldhaugen', 372, '18,362,094']])
	],
	['bald-mountain', listing('bald-mountain', [['y1', 'Night on Bald Mountain', 691, '44,705,183']])]
]);

export const catalogue = new Map([...records.values()].flat().map((track) => [track.id, track]));

const gather = (ids: string[]) =>
	ids.map((id) => catalogue.get(id)).filter((track) => track !== undefined);

export const tracks = records.get('airs') ?? [];

export const upcoming = gather([
	'n2',
	'b3',
	'g1',
	'p1',
	's1',
	'x1',
	'b4',
	'p4',
	's11',
	'x10',
	'g3'
]);

export const similar = gather(['b1', 'p2', 's6', 'g2', 'x2', 'b2', 'x5']);

export const pinned = [
	{
		id: 'quiet-hours',
		title: 'Quiet Hours',
		kind: 'Playlist',
		icon: 'list',
		cover: '/mosaic-quiet-hours.webp',
		to: { screen: 'playlist', id: 'quiet-hours' }
	},
	{
		id: 'bergamasque',
		title: 'Suite bergamasque',
		kind: 'Album',
		icon: 'disc-3',
		cover: '/cover-bergamasque.webp',
		release: 'Album',
		to: { screen: 'album', id: 'bergamasque' }
	},
	{
		id: 'chopin',
		title: 'Frédéric Chopin',
		kind: 'Artist',
		icon: 'user',
		cover: '/artist-chopin.webp',
		round: true,
		to: { screen: 'artist', id: 'chopin' }
	},
	{
		id: 'seasons',
		title: 'The Four Seasons',
		kind: 'Album',
		icon: 'disc-3',
		cover: '/cover-seasons.webp',
		release: 'Album',
		to: { screen: 'album', id: 'seasons' }
	}
];

/** One row of the sidebar's navigation. A row with a `tab` opens that tab of the library. */
export type NavEntry = { screen: string; tab?: string; label: string; icon: string };

/**
 * The sidebar's rows as the desktop shows them by default: the top rows, then the four library
 * rows under their heading. Each library row opens one tab of the merged streaming and local
 * library. History and Settings live in the account menu of the title bar.
 */
export const nav: { top: NavEntry[]; library: NavEntry[] } = {
	top: [
		{ screen: 'home', label: 'Home', icon: 'house' },
		{ screen: 'search', label: 'Search', icon: 'search' },
		{ screen: 'history', label: 'Recents', icon: 'rotate-ccw-clock' }
	],
	library: [
		{ screen: 'library', tab: 'Songs', label: 'Songs', icon: 'music' },
		{ screen: 'library', tab: 'Albums', label: 'Albums', icon: 'disc-3' },
		{ screen: 'library', tab: 'Artists', label: 'Artists', icon: 'guitar' },
		{ screen: 'library', tab: 'Playlists', label: 'Playlists', icon: 'list-music' }
	]
};

export const total = tracks.reduce((sum, track) => sum + track.length, 0);

export function runtime(seconds: number): string {
	const whole = Math.max(0, Math.floor(seconds));
	const hours = Math.floor(whole / 3600);
	const minutes = Math.floor(whole / 60) % 60;
	const rest = whole % 60;
	if (hours) return `${hours}h ${minutes}m`;
	if (minutes) return `${minutes}m ${rest}s`;
	return `${rest}s`;
}

export function clock(seconds: number) {
	const whole = Math.max(0, Math.floor(seconds));
	const minutes = Math.floor(whole / 60) % 60;
	const rest = String(whole % 60).padStart(2, '0');
	const hours = Math.floor(whole / 3600);
	if (hours === 0) return `${minutes}:${rest}`;
	return `${hours}:${String(minutes).padStart(2, '0')}:${rest}`;
}
