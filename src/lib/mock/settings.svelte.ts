const rounding: Record<string, number> = { Square: 0, Subtle: 6, Rounded: 10, Round: 20 };

/**
 * The mock's settings, named after the desktop's own and set to what a fresh install shows,
 * so the settings screen and the chrome that reads them agree. `motion` is the "Reduce motion"
 * choice and `pace` the animation speed, both read by `motion.ts`.
 */
export const settings = $state({
	launchAtLogin: false,
	startup: 'Home',
	startupProvider: 'Last used',
	language: 'System',
	tray: false,
	trayIcon: false,
	nowPlayingOnFileOpen: true,
	adaptiveMenu: false,

	theme: 'Dark',
	adaptive: true,
	icons: 'Lucide',
	corners: 'Rounded',
	fontSize: 14,
	typeface: 'Default',
	rowSize: 'Regular',
	motion: 'System',
	pace: 'Standard',
	opacity: 1,
	blurWindow: false,
	blur: true,
	serverDecorations: true,
	controlsLeft: false,

	playerBar: 'Classic',
	playerBarIsland: 'Off',
	playerBarIslandPage: true,
	playerBarTransparent: true,
	playerBarTimeLeft: false,

	ambient: true,
	ambientMotion: true,
	visualizer: 'Bars and wave',
	visualizerScreens: ['Artwork'] as string[],
	visualizerAbsolute: false,
	fullscreenControls: 'Automatic',
	osFullscreen: false,

	lyrics: true,
	karaoke: true,
	blurLyrics: true,
	scrollPlainLyrics: true,
	romanized: true,
	scripts: ['Japanese', 'Chinese', 'Korean'] as string[],
	panelLyrics: 1,
	fullscreenLyrics: 1,
	lyricsForLocal: true,
	wordSyncedFirst: true,
	lyricsOrder: [
		'Spotify',
		'LRCLIB',
		'Unison',
		'Apple Music',
		'YouTube Music',
		'NetEase'
	] as string[],
	lyricsOff: ['Kugou'] as string[],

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
	cacheGb: 20,
	offline: false,

	discord: true,
	discordName: 'Artist',
	discordBadge: 'Provider',
	discordPaused: false,
	discordAnonymous: false,
	discordAlbum: true,
	discordUpload: true,
	artworkForLocal: true,
	discordHideOnConnect: true,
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
			return settings.opacity < 1;
		default:
			return true;
	}
}
