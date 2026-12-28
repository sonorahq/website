const rounding: Record<string, number> = { Square: 0, Subtle: 6, Rounded: 10, Round: 20 };

/**
 * The mock's settings, named after the desktop's own and set to what a fresh install shows,
 * so the settings screen and the chrome that reads them agree. Adaptive colours start off, which
 * keeps the window black on every colour scheme of the site. `motion` is the "Reduce motion"
 * choice and `pace` the animation speed, both read by `motion.ts`.
 */
export const settings = $state({
	launchAtLogin: false,
	startup: 'Home',
	startupProvider: 'Last used',
	language: 'System',
	tray: true,
	trayIcon: true,
	nowPlayingOnFileOpen: true,
	adaptiveMenu: false,

	theme: 'Dark',
	adaptive: false,
	icons: 'Lucide',
	corners: 'Rounded',
	fontSize: 14,
	interfaceScale: 1,
	systemAccent: false,
	/** The address of the picture behind the window, or nothing, and the name of its file. */
	backgroundImage: '',
	backgroundName: '',
	/** How much of the background image shows through the window, from 0 to 1. */
	backgroundOpacity: 0.3,
	accountIcon: 'Default',
	typeface: 'Default',
	rowSize: 'Regular',
	motion: 'System',
	pace: 'Standard',
	opacity: 1,
	blurWindow: true,
	blur: true,
	serverDecorations: true,
	controlsLeft: false,

	playerBar: 'Classic',
	playerBarIsland: 'Off',
	playerBarIslandPage: true,
	playerBarTransparent: true,
	playerBarTimeLeft: false,
	seekBarStyle: 'Fluid',

	ambient: true,
	ambientMotion: true,
	visualizer: 'Wave',
	visualizerScreens: ['Artwork'] as string[],
	visualizerAbsolute: false,
	fullscreenControls: 'Automatic',
	osFullscreen: false,

	lyrics: true,
	karaoke: true,
	blurLyrics: true,
	scrollPlainLyrics: true,
	romanized: true,
	romanizedFirst: false,
	scripts: ['Japanese', 'Chinese', 'Korean'] as string[],
	panelLyrics: 1,
	fullscreenLyrics: 1,
	lyricsForLocal: true,
	wordSyncedFirst: true,
	lyricsOrder: ['Unison', 'Apple Music', 'Spotify', 'YouTube Music', 'LRCLIB'] as string[],
	lyricsOff: ['Kugou', 'NetEase', 'Genius'] as string[],

	normalisation: false,
	gapless: true,
	skipAi: false,
	sleepAfter: 0,
	stayAwake: true,
	streamQuality: 'High',
	sessionsButton: true,
	sessionsOfficial: true,
	sessionsServer: '',
	spotifyConnect: true,
	connectName: 'Sonora (computer name)',
	connectCustom: '',

	outputDevice: 'System default',
	sampleRate: 48,
	buffer: 1024,
	matchRate: false,
	keepTracks: true,
	cacheGb: 2,
	offline: false,

	discord: false,
	discordName: 'Sonora',
	discordDisplay: 'Name',
	discordBadge: 'None',
	discordPaused: false,
	discordAnonymous: false,
	discordAlbum: true,
	discordUpload: true,
	artworkForLocal: true,
	discordHideOnConnect: false,
	discordCoverOfficial: true,
	discordCoverServer: '',
	discordShown: ['Provider', 'Sonora'] as string[],

	scrobbles: { lastfm: true } as Record<string, boolean>,
	linked: ['lastfm'] as string[],
	scrobbleProvider: true,

	updates: false,
	keybinds: {} as Record<string, string | null>
});

export const radius = (): number => rounding[settings.corners] ?? 10;

/** The sides between which a cover's corners go from the small share of its side to the large one. */
const COVER_SMALL = 52;
const COVER_LARGE = 156;
/** The largest share of its side a cover's corner takes, up to the small side and from the large one. */
const COVER_SHARE_SMALL = 0.23;
const COVER_SHARE_LARGE = 0.11;
/** How much of that share the Rounded setting takes. The Round setting takes all of it. */
const COVER_ROUNDED = 0.73;

/**
 * The corner radius, in pixels, of a cover `side` pixels wide, the desktop's `cover_radius`. Small
 * covers take a larger share of their side than large ones, so both look equally round.
 */
export function coverRadius(side: number): number {
	const most =
		side <= COVER_SMALL
			? side * COVER_SHARE_SMALL
			: side >= COVER_LARGE
				? side * COVER_SHARE_LARGE
				: COVER_SMALL * COVER_SHARE_SMALL +
					((side - COVER_SMALL) / (COVER_LARGE - COVER_SMALL)) *
						(COVER_LARGE * COVER_SHARE_LARGE - COVER_SMALL * COVER_SHARE_SMALL);
	const base = radius();
	const share =
		base <= 10
			? (base / 10) * COVER_ROUNDED
			: COVER_ROUNDED + (1 - COVER_ROUNDED) * Math.min((base - 10) / 10, 1);
	return most * share;
}

/**
 * The corner radius of a surface that stands `room` pixels around a cover `side` wide, so the two
 * curves run in parallel. It stays square around a square cover.
 */
export function coverGround(side: number, room: number): number {
	const inner = coverRadius(side);
	return inner > 0 ? inner + room : 0;
}

/**
 * What the settings header and the pages under it share across screens: the query being typed,
 * the one a search listed in place of the page, and the setting a picked result scrolls to and
 * lights, which the settings screen clears once it has shown it.
 */
export const settingsSearch = $state({
	typed: '',
	listed: '',
	reveal: null as string | null
});

/** How wide the settings column grows at most, as the desktop's `COLUMN`. */
const COLUMN = 640;
/** The ladder step a column has to reach for the tabs to keep their names and the groups their
 *  label column, as the desktop's `Room::Roomy`. */
const ROOMY = 620;
const SNUG = 420;

/**
 * Where the settings parts stand in a content area `room` wide, as the desktop's `Layout`: the
 * margin the column keeps from the sides, the column's width, and whether it is roomy enough for
 * named tabs and labels beside the groups.
 */
export function settingsLayout(room: number) {
	const margin = room < ROOMY ? 16 : 24;
	const width = Math.max(0, Math.min(room - margin * 2, COLUMN));
	return { margin, width, roomy: width >= ROOMY, snug: width >= SNUG };
}

/**
 * Whether the rule a row or a group of the settings names holds, so it stays on the page. The
 * rules follow the desktop's: a row about a feature leaves while the feature is off, and a
 * provider's rows show only while that provider plays.
 */
export function holds(rule: string | undefined, active: string | null): boolean {
	switch (rule) {
		case undefined:
			return true;
		case 'visualizer':
			return settings.visualizer !== 'Off';
		case 'lyrics':
			return settings.lyrics;
		case 'romanized':
			return settings.lyrics && settings.romanized;
		case 'streaming':
		case 'provider':
			return active !== null;
		case 'widevine':
			return active === 'applemusic' || active === 'soundcloud';
		case 'customSessions':
			return !settings.sessionsOfficial;
		case 'spotify':
			return active === 'spotify';
		case 'spotifyConnect':
			return active === 'spotify' && settings.spotifyConnect;
		case 'customConnect':
			return settings.spotifyConnect && settings.connectName === 'Custom';
		case 'keepTracks':
			return settings.keepTracks;
		case 'discord':
			return settings.discord;
		case 'uploadCovers':
			return settings.discord && settings.discordUpload;
		case 'ownCoverServer':
			return settings.discord && settings.discordUpload && !settings.discordCoverOfficial;
		case 'ambient':
			return settings.ambient;
		case 'seeThrough':
			return settings.opacity < 1 && !settings.backgroundImage;
		default:
			return true;
	}
}
