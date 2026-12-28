/** The version the mock reports when GitHub cannot be reached at build time. */
export const version = '0.55.2';

/** Every streaming service in the order the desktop lists them, with the colour of its mark. */
export const providers = [
	{
		glyph: 'youtubemusic',
		brand: '#ff0033',
		name: 'YouTube Music',
		stored: true,
		active: false,
		guest: true
	},
	{ glyph: 'spotify', brand: '#1ed760', name: 'Spotify', stored: true, active: true, guest: false },
	{
		glyph: 'applemusic',
		brand: '#fa2d48',
		name: 'Apple Music',
		stored: false,
		active: false,
		guest: false
	},
	{ glyph: 'tidal', brand: '', name: 'Tidal', stored: false, active: false, guest: false },
	{ glyph: 'deezer', brand: '#a238ff', name: 'Deezer', stored: false, active: false, guest: false },
	{
		glyph: 'jellyfin',
		brand: '#00a4dc',
		name: 'Jellyfin',
		stored: false,
		active: false,
		guest: false
	},
	{ glyph: 'plex', brand: '#e5a00d', name: 'Plex', stored: false, active: false, guest: false },
	{
		glyph: 'subsonic',
		brand: '#ffa31a',
		name: 'Subsonic',
		stored: false,
		active: false,
		guest: false
	},
	{
		glyph: 'soundcloud',
		brand: '#ff5500',
		name: 'SoundCloud',
		stored: false,
		active: false,
		guest: false
	}
];

/** A scrobbling service with the colour of its mark and what its card says once linked. */
export type Scrobbler = {
	id: string;
	name: string;
	brand: string;
	status: string;
	/** What the service's dialog asks for. A service without it links in the browser. */
	form?: ScrobblerForm;
	/** The dialog behind the key button of a service that also links in the browser. */
	keys?: ScrobblerForm;
};

/** A link dialog: the line under its title, its two fields and the button to the service's site. */
export type ScrobblerForm = {
	detail: string;
	fields: { label: string; secret?: boolean }[];
	request?: string;
	href?: string;
};

export const scrobblers: Scrobbler[] = [
	{
		id: 'lastfm',
		name: 'Last.fm',
		brand: '#d51007',
		status: 'Scrobbling as makakashan',
		keys: {
			detail:
				'Connecting works without a key of your own. If you would rather use one, note that Last.fm only gives new keys to Last.fm Pro accounts.',
			fields: [{ label: 'API key' }, { label: 'API secret', secret: true }],
			request: 'Get an API key',
			href: 'https://www.last.fm/api/account/create'
		}
	},
	{ id: 'librefm', name: 'Libre.fm', brand: '#f57900', status: 'Connected' },
	{
		id: 'listenbrainz',
		name: 'ListenBrainz',
		brand: '#eb743b',
		status: 'Connected',
		form: {
			detail:
				'Paste a user token from your ListenBrainz settings page. Leave the server address empty unless you run your own ListenBrainz or a tool such as multi-scrobbler.',
			fields: [{ label: 'User token', secret: true }, { label: 'Server address (optional)' }],
			request: 'Get a token',
			href: 'https://listenbrainz.org/settings/'
		}
	},
	{
		id: 'maloja',
		name: 'Maloja',
		brand: '#dec329',
		status: 'Connected',
		form: {
			detail: 'Point Sonora at your Maloja server and paste one of its API keys.',
			fields: [{ label: 'Server address' }, { label: 'API key', secret: true }]
		}
	},
	{
		id: 'tealfm',
		name: 'teal.fm',
		brand: '#14b8a6',
		status: 'Connected',
		form: {
			detail:
				'Sign in with your Bluesky handle, or one from any other ATProto server, and an app password rather than your account password. Each listen is saved publicly to your account, where teal.fm picks it up.',
			fields: [{ label: 'Handle' }, { label: 'App password', secret: true }],
			request: 'Create an app password',
			href: 'https://bsky.app/settings/app-passwords'
		}
	}
];

export const team = [
	{ login: 'nolight132', role: 'Lead Maintainer' },
	{ login: 'zxsleebu', role: 'Maintainer' },
	{ login: 'fx-got', role: 'Maintainer' },
	{ login: 'Makakashan', role: 'Contributor' },
	{ login: 'imizgun', role: 'Contributor' }
];

export const notice =
	'Copyright © 2026 Sonora Contributors. Sonora comes with absolutely no warranty. It is free software, and you are welcome to redistribute it under the terms of the GNU General Public License version 3 or later. Sonora is an unofficial client.';

/**
 * One setting as a row of the settings screen, named without building anything, the way the
 * desktop's `Slot` is. A search reads its title and detail, and `Settings.svelte` draws it by
 * its `control`. `key` names the setting in `settings` where the control changes one.
 */
export type Row = {
	key: string;
	title: string;
	/** What the search matches besides the title. With `hint` it also stands behind an info
	 *  mark after the label. */
	detail?: string;
	hint?: boolean;
	control:
		| 'switch'
		| 'picker'
		| 'picks'
		| 'segmented'
		| 'chips'
		| 'slider'
		| 'stepper'
		| 'font'
		| 'drill'
		| 'outward'
		| 'button'
		| 'value'
		| 'version'
		| 'equalizer'
		| 'keybind'
		| 'field'
		| 'scripts'
		| 'background'
		| 'block';
	options?: string[];
	/** How wide a picker's menu opens. */
	width?: number;
	chips?: Chip[];
	/** A button's label, a field's hint, or what a drill row says before its chevron. */
	label?: string;
	icon?: string;
	value?: string;
	/** The drill-in page a row opens, or `equalizer` and `customize` for screens of their own. */
	opens?: string;
	href?: string;
	/** The rule that keeps the row on the page, read by `Settings.svelte`. */
	needs?: string;
	/** A keybind's default keys, spelled as the desktop spells them, such as `ctrl-f`. */
	keys?: string | null;
};

/** One toggle of a row of chips, the desktop's `chip` buttons. */
export type Chip = { key: string; label: string; icon: string; detail: string; needs?: string };

/** What a group draws in place of plain rows: option cards, or a block of its own. */
export type Block =
	| 'theme'
	| 'icons'
	| 'corners'
	| 'layout'
	| 'seek'
	| 'quality'
	| 'accounts'
	| 'scrobbles'
	| 'discord'
	| 'priority'
	| 'folders'
	| 'stations';

/** What a search reads for a group's cards, which reveals them by their block's name. */
const cardWords: Partial<Record<Block, { title: string; detail: string }>> = {
	theme: { title: 'Theme', detail: 'Choose the application colour palette' },
	icons: { title: 'Icon pack', detail: 'Choose the icon set the interface draws from' },
	corners: { title: 'Corners', detail: 'How rounded surfaces and controls are' },
	layout: {
		title: 'Layout',
		detail: 'Arrange the track information, playback controls and progress bar'
	},
	seek: {
		title: 'Seek bar style',
		detail: "Pick how the song's progress and the volume slider look"
	},
	quality: {
		title: 'Streaming quality',
		detail:
			'Higher levels sound better and use more data. When your plan or a track has less, the next level down plays'
	}
};

/** One group of a section: its name in a column of its own beside it, an optional block of
 *  cards, then its rows. `needs` keeps the whole group on the page only while it holds. */
export type Group = { title?: string; cards?: Block; rows: Row[]; needs?: string };

export type Section = {
	id: string;
	title: string;
	/** What stands between the title and the groups. */
	header?: 'mark' | 'profile';
	preview?: 'now-playing' | 'lyrics' | 'sound';
	/** The switch at the end of the title that turns the section's feature on. */
	trailing?: string;
	/** What stands under the groups, set apart by a line as a group is. */
	footer?: 'about';
	groups: Group[];
};

export type Tab = { id: string; icon: string; sections: Section[] };

export const corners = ['Square', 'Subtle', 'Rounded', 'Round'];
export const layouts = ['Classic', 'Centered', 'Compact', 'Minimal'];
export const visualizers = ['Off', 'Bars', 'Wave', 'Bars and wave'];
export const qualities = [
	{ id: 'Low', detail: 'Vorbis, 96 kbps' },
	{ id: 'Normal', detail: 'Vorbis, 160 kbps' },
	{ id: 'High', detail: 'Vorbis, 320 kbps' }
];
/** Every lyrics source the desktop knows, in the order a fresh install prefers them. */
export const lyricsSources = [
	'Spotify',
	'LRCLIB',
	'Unison',
	'Apple Music',
	'YouTube Music',
	'NetEase',
	'Kugou',
	'Genius'
];
/** What the account button in the title bar shows. */
export const accountIcons = ['Default', 'Provider logo', 'Profile picture'];
export const seekStyles = ['Fluid', 'Classic'];
export const writingSystems = [
	'Japanese',
	'Chinese',
	'Korean',
	'Cyrillic',
	'Greek',
	'Arabic',
	'Other writing systems'
];
export const startups = ['Home', 'Search', 'Recents', 'Songs', 'Albums', 'Artists', 'Playlists'];

const switchRow = (key: string, title: string, detail: string, extra: Partial<Row> = {}): Row => ({
	key,
	title,
	detail,
	control: 'switch',
	...extra
});

const keybind = (key: string, title: string, keys: string | null): Row => ({
	key,
	title,
	control: 'keybind',
	keys
});

const providersSection: Section = {
	id: 'providers',
	title: 'Providers',
	groups: [
		{
			title: 'Library',
			rows: [
				{
					key: 'accounts',
					title: 'Streaming services',
					detail: 'The services this device can play from',
					control: 'drill',
					opens: 'accounts'
				},
				{
					key: 'folders',
					title: 'Music folders',
					control: 'drill',
					opens: 'folders',
					label: '1 folder'
				},
				{
					key: 'stations',
					title: 'Radio stations',
					detail:
						'Internet radio you tune in to by its stream address. Once you add one, Radio shows in the sidebar',
					control: 'drill',
					opens: 'stations',
					label: 'No stations yet'
				}
			]
		}
	]
};

const generalSection: Section = {
	id: 'general',
	title: 'General',
	groups: [
		{
			title: 'Startup',
			rows: [
				switchRow(
					'launchAtLogin',
					'Open at login',
					'Start Sonora when you log in to your computer'
				),
				{
					key: 'startup',
					title: 'Start on',
					detail: 'The screen Sonora opens on launch',
					control: 'picker',
					options: startups,
					width: 170
				},
				{
					key: 'startupProvider',
					title: 'Provider',
					detail: 'The provider Sonora opens on launch',
					control: 'picker',
					options: ['Last used', 'Spotify', 'YouTube Music', 'Offline']
				},
				{
					key: 'language',
					title: 'Language',
					detail: 'The language Sonora uses across the interface',
					control: 'picker',
					width: 260
				}
			]
		},
		{
			title: 'Window',
			rows: [
				switchRow(
					'tray',
					'Keep running in the background',
					'Keep Sonora running and playing after its window closes'
				),
				switchRow(
					'trayIcon',
					'Show in the system tray',
					'Put an icon with playback controls in the system tray'
				),
				switchRow(
					'nowPlayingOnFileOpen',
					'Show Now playing when a file is opened',
					'Switch to the Now playing view when a file is opened from a file manager'
				)
			]
		},
		{
			title: 'Context menus',
			rows: [
				switchRow(
					'adaptiveMenu',
					'Adaptive context menu',
					'Leaves out entries the row already shows, such as the album or the artist'
				)
			]
		}
	]
};

const aboutSection: Section = {
	id: 'about',
	title: 'About',
	header: 'mark',
	footer: 'about',
	groups: [
		{
			title: 'Updates',
			rows: [
				{
					key: 'version',
					title: 'Version',
					detail: 'The build of sonora you are running',
					control: 'version'
				},
				switchRow(
					'updates',
					'Check for updates automatically',
					'Ask GitHub at startup and every few hours whether a newer version is out'
				)
			]
		},
		{
			title: 'Project',
			rows: [
				{
					key: 'log',
					title: 'Open log',
					detail: 'Log file. What Sonora wrote while running. Attach it to a bug report',
					control: 'outward'
				},
				{
					key: 'license',
					title: 'License',
					detail: 'GNU General Public License version 3 or later',
					control: 'outward',
					label: 'GPL-3.0 or later',
					href: 'https://github.com/sonorahq/sonora/blob/main/LICENSE'
				},
				{
					key: 'source',
					title: 'Source code',
					detail: 'The corresponding source for this build',
					control: 'outward',
					href: 'https://github.com/sonorahq/sonora'
				}
			]
		}
	]
};

const appearanceSection: Section = {
	id: 'appearance',
	title: 'Appearance',
	groups: [
		{
			title: 'Theme',
			cards: 'theme',
			rows: [
				switchRow(
					'adaptive',
					'Adaptive theme',
					'Tint the palette with the artwork of the playing album'
				),
				switchRow(
					'systemAccent',
					'System accent colour',
					'Use the accent colour set in your system, if it has one'
				),
				{
					key: 'community',
					title: 'Explore community themes',
					detail: 'Find themes other people made and install them in one click',
					control: 'outward',
					opens: 'community'
				}
			]
		},
		{ title: 'Icon pack', cards: 'icons', rows: [] },
		{ title: 'Corners', cards: 'corners', rows: [] },
		{
			title: 'Interface',
			rows: [
				{
					key: 'interfaceScale',
					title: 'Interface scale',
					detail:
						"Make everything larger or smaller, icons and spacing included, the way the display's own scaling does",
					control: 'stepper'
				},
				{
					key: 'font',
					title: 'Font',
					detail:
						'The typeface Sonora uses across the interface. Font size. Base text size, everything else scales with it',
					control: 'font'
				},
				{
					key: 'rowSize',
					title: 'Row height',
					detail: 'How tall the rows of song lists stand',
					control: 'segmented',
					options: ['Compact', 'Regular', 'Spacious']
				},
				{
					key: 'motion',
					title: 'Reduce motion',
					detail: 'Skip interface animations and transitions',
					control: 'segmented',
					options: ['System', 'Always', 'Never']
				},
				{
					key: 'pace',
					title: 'Animation speed',
					detail: 'How fast interface animations play',
					control: 'segmented',
					options: ['Slow', 'Standard', 'Quick']
				},
				{
					key: 'accountIcon',
					title: 'Account icon',
					detail: 'What the account button in the title bar shows',
					hint: true,
					control: 'segmented',
					options: accountIcons
				},
				{
					key: 'panels',
					title: 'Customize panels',
					detail: 'Arrange the title bar, the sidebar and the player bar',
					control: 'drill',
					opens: 'customize'
				}
			]
		},
		{
			title: 'Window',
			rows: [
				{
					key: 'backgroundImage',
					title: 'Background image',
					detail: 'Show a picture or a GIF behind the whole app. Opacity sets how much of it shows',
					control: 'background',
					label: 'Choose image'
				},
				{
					key: 'opacity',
					title: 'Opacity',
					detail: 'Adjust the app background opacity',
					control: 'slider'
				},
				{
					key: 'blur',
					title: 'Blur',
					detail:
						'Blur window. Draw the window over a blurred desktop. Blur UI. Frost the menus and floating controls over whatever they cover',
					control: 'chips',
					chips: [
						{
							key: 'blurWindow',
							label: 'Window',
							icon: 'monitor',
							detail: 'Draw the window over a blurred desktop. Needs an opacity below 100%',
							needs: 'seeThrough'
						},
						{
							key: 'blur',
							label: 'Interface',
							icon: 'blend',
							detail: 'Frost the menus and floating controls over whatever they cover'
						}
					]
				},
				switchRow(
					'serverDecorations',
					'Server-side decorations',
					'Let the compositor draw the title bar, border and shadow'
				),
				{
					key: 'controlsLeft',
					title: 'Controls side',
					detail: 'Which end of the title bar the controls sit on',
					control: 'segmented',
					options: ['Left', 'Right']
				}
			]
		}
	]
};

const playerBarSection: Section = {
	id: 'player-bar',
	title: 'Player bar',
	groups: [
		{
			cards: 'layout',
			rows: [
				{
					key: 'playerBarIsland',
					title: 'Island',
					detail:
						'Float the player bar over the page as a rounded pill in the layout you picked, on wide windows only or whenever the window has room for it',
					hint: true,
					control: 'segmented',
					options: ['Off', 'Wide windows', 'When it fits']
				},
				switchRow(
					'playerBarIslandPage',
					'Center on page',
					'Keep the island in the middle of the page between the sidebars. Off, it stays in the middle of the window',
					{ hint: true }
				),
				switchRow(
					'playerBarTransparent',
					'Transparent player bar',
					'Let pages and sidebars scroll underneath a frosted player bar',
					{ hint: true }
				)
			]
		},
		{
			title: 'Seek bar style',
			cards: 'seek',
			rows: [
				switchRow(
					'playerBarTimeLeft',
					'Show time left',
					'Count down the time left in the song instead of showing its length',
					{ hint: true }
				)
			]
		}
	]
};

const nowPlayingSection: Section = {
	id: 'now-playing',
	title: 'Now playing',
	preview: 'now-playing',
	groups: [
		{
			rows: [
				{
					key: 'background',
					title: 'Background',
					detail:
						'Ambient background. Fill Now playing with colours drawn from the cover. Ambient motion. Drift the ambient colours instead of holding them still',
					control: 'chips',
					chips: [
						{
							key: 'ambient',
							label: 'Ambient',
							icon: 'palette',
							detail: 'Fill Now playing with colours drawn from the cover'
						},
						{
							key: 'ambientMotion',
							label: 'Motion',
							icon: 'loader-circle',
							detail: 'Drift the ambient colours instead of holding them still',
							needs: 'ambient'
						}
					]
				},
				{
					key: 'visualizer',
					title: 'Visualizer',
					detail: 'How the spectrum is drawn behind the artwork in Now playing',
					control: 'picker',
					options: visualizers,
					width: 170
				},
				{
					key: 'visualizerScreens',
					title: 'Show in',
					detail: 'The Now playing views the spectrum is drawn in',
					control: 'picks',
					label: 'Choose views',
					options: ['Artwork', 'Lyrics', 'Queue'],
					width: 170,
					needs: 'visualizer'
				},
				switchRow(
					'visualizerAbsolute',
					'Ignore volume',
					"Draw the spectrum at the track's own level, however loud Sonora plays it",
					{ needs: 'visualizer' }
				)
			]
		},
		{
			rows: [
				{
					key: 'fullscreenControls',
					title: 'Hide controls',
					detail: 'Fade out the playback controls in Now playing while the pointer rests',
					control: 'picker',
					options: ['Automatic', 'Always hidden', 'Always shown'],
					width: 170
				},
				switchRow(
					'osFullscreen',
					'Use OS fullscreen',
					'Make Now playing fill the whole screen, the way F11 does'
				)
			]
		}
	]
};

const lyricsSection: Section = {
	id: 'lyrics',
	title: 'Lyrics',
	preview: 'lyrics',
	groups: [
		{
			rows: [
				switchRow(
					'lyrics',
					'Show lyrics',
					'Turn off to hide lyrics everywhere and stop looking them up'
				)
			]
		},
		{
			title: 'Display',
			needs: 'lyrics',
			rows: [
				switchRow('karaoke', 'Karaoke', 'Highlight lyrics word by word when timing is available'),
				switchRow(
					'blurLyrics',
					'Blur inactive lines',
					'Blur upcoming and previous lines in the lyrics panel'
				),
				switchRow(
					'scrollPlainLyrics',
					'Auto-scroll plain lyrics',
					'Scroll lyrics without timing over the length of the song'
				),
				{
					key: 'romanized',
					title: 'Romanized lyrics',
					detail: 'Show locally generated pronunciation for selected writing systems',
					control: 'scripts'
				},
				switchRow(
					'romanizedFirst',
					'Romanization above the original',
					'Make the romanized text the main line and show the original below it',
					{ needs: 'romanized' }
				),
				{
					key: 'panelLyrics',
					title: 'Text size in the panel',
					detail: 'Size of the lyrics text in the side panel, on top of the base font size',
					control: 'stepper'
				},
				{
					key: 'fullscreenLyrics',
					title: 'Text size in Now playing',
					detail: 'Size of the lyrics text in Now playing, on top of the base font size',
					control: 'stepper'
				}
			]
		},
		{
			title: 'Sources',
			needs: 'lyrics',
			rows: [
				{
					key: 'lyricsSources',
					title: 'Lyrics sources',
					detail: 'Choose which services to search for lyrics',
					control: 'drill',
					opens: 'sources'
				},
				switchRow(
					'lyricsForLocal',
					'Look up lyrics for local files',
					'Use metadata from local files to fetch lyrics from the internet'
				)
			]
		}
	]
};

const playbackSection: Section = {
	id: 'playback',
	title: 'Playback',
	groups: [
		{
			title: 'Playing',
			rows: [
				switchRow('normalisation', 'Normalize loudness', 'Keeps tracks at a consistent volume'),
				switchRow(
					'gapless',
					'Gapless playback',
					'Runs one track into the next without a pause, the way an album was sequenced'
				),
				switchRow(
					'skipAi',
					'Block AI music',
					'Takes songs your streaming service or a community list marks as made by AI out of the queue and radio. A song you start yourself still plays'
				),
				{
					key: 'sleep',
					title: 'Sleep timer',
					detail: 'Lets the music stop on its own after a set time, so it can play you to sleep',
					control: 'slider'
				},
				switchRow(
					'stayAwake',
					'Stay awake while playing',
					'Prevent sleep while playing and keep the display on while Now playing is open'
				)
			]
		},
		{
			title: 'Streaming quality',
			cards: 'quality',
			rows: [],
			needs: 'streaming'
		},
		{
			title: 'Protected playback',
			needs: 'widevine',
			rows: [
				{
					key: 'widevine',
					title: 'Widevine module',
					detail:
						"Apple Music tracks and label releases on SoundCloud are encrypted and need Google's Widevine module. No browser here has one, so Sonora can download it from Google with your consent.",
					hint: true,
					control: 'button',
					value: 'Not installed',
					label: 'Download'
				}
			]
		},
		{
			title: 'Sessions',
			rows: [
				switchRow('sessionsButton', 'Show the Sessions button', ''),
				switchRow('sessionsOfficial', 'Use the official Sonora Sessions server', ''),
				{
					key: 'sessionsServer',
					title: 'Server address',
					control: 'field',
					label: 'wss://sessions.example.com',
					needs: 'customSessions'
				}
			]
		},
		{
			title: 'Spotify Connect',
			needs: 'spotify',
			rows: [
				switchRow(
					'spotifyConnect',
					'Show as a Spotify device',
					"List Sonora in the device picker of Spotify's apps, so you can control it from your phone and Spotify shows what you play"
				),
				{
					key: 'connectName',
					title: 'Device name',
					detail: "How Sonora is named in the device list of Spotify's apps",
					control: 'picker',
					options: ['Sonora (computer name)', 'Computer name', 'Custom'],
					needs: 'spotifyConnect'
				},
				{
					key: 'connectCustom',
					title: 'Custom name',
					detail: "The name to show. Left empty, Sonora and the computer's name are used",
					control: 'field',
					label: 'Sonora',
					needs: 'customConnect'
				}
			]
		}
	]
};

const soundSection: Section = {
	id: 'sound',
	title: 'Sound',
	preview: 'sound',
	groups: [
		{
			title: 'Output',
			rows: [
				{
					key: 'outputDevice',
					title: 'Output device',
					detail: 'Audio device where Sonora plays',
					control: 'picker',
					options: ['System default', 'Speakers', 'Headphones', 'Direct to hardware'],
					width: 260
				},
				{
					key: 'sampleRate',
					title: 'Sample rate',
					detail: 'What the device runs at. Sonora converts every track to it',
					control: 'value'
				},
				switchRow('matchRate', 'Match sample rate', 'Needs a device under Direct to hardware', {
					hint: true
				}),
				{
					key: 'buffer',
					title: 'Buffer size',
					detail: 'How much audio Sonora hands the device at a time',
					control: 'stepper'
				}
			]
		},
		{
			title: 'Equalizer',
			rows: [
				{
					key: 'equalizer',
					title: 'Equalizer',
					detail:
						'Shapes the sound with a preset or a curve of your own. A ready-made sound, or one of your own profiles',
					control: 'equalizer',
					opens: 'equalizer'
				}
			]
		}
	]
};

const storageSection: Section = {
	id: 'storage',
	title: 'Storage',
	groups: [
		{
			title: 'Played tracks',
			rows: [
				switchRow(
					'keepTracks',
					'Keep played tracks',
					'Saves what you play, locked to this computer, so playing it again downloads nothing'
				),
				{
					key: 'cacheSize',
					title: 'Cache size',
					detail:
						'How much space the tracks you played may take. The ones played longest ago make room first, and downloads do not count toward it',
					control: 'slider',
					needs: 'keepTracks'
				},
				{
					key: 'cacheUsage',
					title: 'Space used',
					detail:
						'What the tracks kept after playing take on this computer. Clearing them leaves your downloads alone',
					control: 'button',
					value: '1.4 GB',
					label: 'Clear'
				}
			]
		},
		{
			title: 'Downloads',
			rows: [
				switchRow('offline', 'Offline mode', 'Show and play only what you downloaded'),
				{
					key: 'downloadsUsage',
					title: 'Space used',
					detail: 'What the songs you downloaded take on this computer',
					control: 'button',
					value: '312 MB',
					label: 'Remove all'
				}
			]
		}
	]
};

const discordSection: Section = {
	id: 'discord',
	title: 'Discord',
	trailing: 'discord',
	groups: [
		{
			rows: [
				{
					key: 'discordCard',
					title: 'Show on Discord',
					detail:
						'Put the track you are playing on your Discord profile. Status name. Member list. What friends see under your name in the member list: the status name, the artist or the title. Badge. Buttons',
					control: 'block',
					value: 'discord'
				},
				{
					key: 'discordOptions',
					title: 'Status',
					detail:
						'Show when paused. Hide details. Show album. Upload covers. Artwork for local files. Hide during Spotify Connect',
					control: 'chips',
					needs: 'discord',
					chips: [
						{
							key: 'discordPaused',
							label: 'Show when paused',
							icon: 'pause',
							detail: 'Keep the status on your Discord profile while the track is paused'
						},
						{
							key: 'discordAnonymous',
							label: 'Hide details',
							icon: 'lock',
							detail: 'Say only that music is playing, without the title, artist or artwork'
						},
						{
							key: 'discordAlbum',
							label: 'Show album',
							icon: 'disc-3',
							detail: 'Name the album on the line under the artist'
						},
						{
							key: 'discordUpload',
							label: 'Upload covers',
							icon: 'image',
							detail:
								'Upload the cover from your server or your local files to a cover server so your status shows that exact picture'
						},
						{
							key: 'artworkForLocal',
							label: 'Artwork for local files',
							icon: 'file-music',
							detail:
								'Use metadata from local files to find a cover on Deezer for your Discord status'
						},
						{
							key: 'discordHideOnConnect',
							label: 'Hide during Spotify Connect',
							icon: 'speaker',
							detail:
								"Leave the status to Spotify's own while Sonora plays as a Spotify device or another device plays",
							needs: 'spotifyConnect'
						}
					]
				},
				switchRow('discordCoverOfficial', 'Use the official cover server', '', {
					needs: 'uploadCovers'
				}),
				{
					key: 'discordCoverServer',
					title: 'Server address',
					control: 'field',
					label: 'https://covers.example.com',
					needs: 'ownCoverServer'
				}
			]
		}
	]
};

const scrobblingSection: Section = {
	id: 'scrobbling',
	title: 'Scrobbling',
	groups: [
		{
			cards: 'scrobbles',
			rows: [
				switchRow(
					'scrobbleProvider',
					'Scrobble provider plays',
					'Turn this off if the provider already scrobbles to Last.fm, so each listen is not counted twice',
					{ needs: 'provider' }
				)
			]
		}
	]
};

const keybindsSection: Section = {
	id: 'keybinds',
	title: 'Keybinds',
	groups: [
		{
			title: 'Playback',
			rows: [
				keybind('toggle-playback', 'Play or pause', 'space'),
				keybind('song-previous', 'Previous track', 'ctrl-left'),
				keybind('song-next', 'Next track', 'ctrl-right'),
				keybind('volume-up', 'Volume up', 'up'),
				keybind('volume-down', 'Volume down', 'down'),
				keybind('seek-back', 'Seek back', 'left'),
				keybind('seek-forward', 'Seek forward', 'right'),
				keybind('toggle-shuffle', 'Shuffle', null),
				keybind('toggle-repeat', 'Repeat', null)
			]
		},
		{
			title: 'Navigation',
			rows: [
				keybind('navigate-back', 'Go back', 'alt-left'),
				keybind('navigate-forward', 'Go forward', 'alt-right'),
				keybind('open-home', 'Go to Home', 'ctrl-`'),
				keybind('open-search', 'Search', 'ctrl-f'),
				keybind('open-history', 'Go to Recents', 'ctrl-h'),
				keybind('open-songs', 'Go to Songs', 'ctrl-1'),
				keybind('open-albums', 'Go to Albums', 'ctrl-2'),
				keybind('open-artists', 'Go to Artists', 'ctrl-3'),
				keybind('open-playlists', 'Go to Playlists', 'ctrl-4'),
				keybind('open-radio', 'Go to Radio', 'ctrl-5'),
				keybind('toggle-powerbar', 'Quick search', 'ctrl-k'),
				keybind('open-filter', 'Filter the page', '/'),
				keybind('open-settings', 'Open settings', 'ctrl-,'),
				keybind('refresh', 'Refresh', 'ctrl-r')
			]
		},
		{
			title: 'View',
			rows: [
				keybind('toggle-fullscreen', 'Now playing', 'f'),
				keybind('toggle-queue', 'Show the queue', 'q'),
				keybind('toggle-lyrics', 'Show lyrics', 'l'),
				keybind('toggle-sidebar', 'Show or hide the sidebar', 'ctrl-b'),
				keybind('toggle-window-fullscreen', 'Full screen window', 'f11'),
				keybind('increase-font-size', 'Larger text', 'ctrl-='),
				keybind('decrease-font-size', 'Smaller text', 'ctrl--'),
				keybind('reset-font-size', 'Default text size', 'ctrl-0')
			]
		},
		{
			rows: [
				{
					key: 'keybindsReset',
					title: 'Reset all shortcuts',
					control: 'button',
					label: 'Reset'
				}
			]
		}
	]
};

/** The settings tabs in the order the header shows them, each one scrolling page of its
 *  sections, as the desktop's `SettingsTab::sections`. */
export const tabs: Tab[] = [
	{ id: 'General', icon: 'settings', sections: [providersSection, generalSection, aboutSection] },
	{
		id: 'Appearance',
		icon: 'palette',
		sections: [appearanceSection, playerBarSection, nowPlayingSection]
	},
	{ id: 'Lyrics', icon: 'mic-vocal', sections: [lyricsSection] },
	{ id: 'Playback', icon: 'play', sections: [playbackSection, soundSection, storageSection] },
	{ id: 'Integrations', icon: 'link', sections: [discordSection, scrobblingSection] },
	{ id: 'Keybinds', icon: 'keyboard', sections: [keybindsSection] }
];

/** The pages a row opens on their own, each with the tab it belongs to and returns to. */
export const drills: Record<string, { tab: string; section: Section }> = {
	accounts: {
		tab: 'General',
		section: {
			id: 'accounts',
			title: 'Streaming services',
			header: 'profile',
			groups: [{ cards: 'accounts', rows: [] }]
		}
	},
	folders: {
		tab: 'General',
		section: { id: 'folders', title: 'Music folders', groups: [{ cards: 'folders', rows: [] }] }
	},
	stations: {
		tab: 'General',
		section: { id: 'stations', title: 'Radio stations', groups: [{ cards: 'stations', rows: [] }] }
	},
	sources: {
		tab: 'Lyrics',
		section: {
			id: 'sources',
			title: 'Lyrics sources',
			groups: [
				{
					rows: [
						switchRow(
							'wordSyncedFirst',
							'Prioritize word-synced lyrics',
							'Show lyrics timed word by word first, even from a source lower in the list'
						)
					]
				},
				{
					title: 'Priority',
					cards: 'priority',
					rows: [
						{
							key: 'lyricsPriority',
							title: 'Provider priority',
							detail: 'Sonora shows synced lyrics from the highest source that has them',
							control: 'block'
						}
					]
				}
			]
		}
	}
};

/** A setting a search found: the row, the tab it lives on, and the drill-in page holding it. */
export type Hit = { row: Row; tab: string; drill: string | null; place: string };

/**
 * How well `text` answers `query`, or 0 when it does not: every word of the query has to show
 * up in it, and a word that starts a word of the text counts over one found inside a word.
 */
function fuzzy(text: string, query: string): number {
	const haystack = text.toLowerCase();
	let score = 0;
	for (const word of query.toLowerCase().split(/\s+/).filter(Boolean)) {
		const at = haystack.indexOf(word);
		if (at < 0) return 0;
		score += at === 0 || /\W/.test(haystack[at - 1]) ? 3 : 1;
	}
	return score;
}

/**
 * Every setting of every tab and drill-in page that answers `query`, best first, as the
 * desktop's `found`: a hit in the title counts twice on top of one in the title and detail
 * together. `shown` leaves out rows a rule takes off the page.
 */
export function search(query: string, shown: (row: Row) => boolean = () => true): Hit[] {
	const needle = query.trim();
	if (!needle) return [];
	const scored: (Hit & { score: number })[] = [];
	const visit = (section: Section, tab: string, drill: string | null) => {
		for (const group of section.groups) {
			const words = group.cards && cardWords[group.cards];
			const cards: Row[] =
				group.cards && words
					? [{ key: group.cards, ...words, control: 'block', needs: group.needs }]
					: [];
			for (const row of [...cards, ...group.rows]) {
				if (row.key === 'discordCard' || row.key === 'lyricsPriority') continue;
				if (!shown(row)) continue;
				const whole = fuzzy(`${row.title} ${row.detail ?? ''}`, needle);
				if (!whole) continue;
				const place = drill ? `${tab} › ${section.title}` : tab;
				scored.push({ row, tab, drill, place, score: whole + fuzzy(row.title, needle) * 2 });
			}
		}
	};
	for (const tab of tabs) for (const section of tab.sections) visit(section, tab.id, null);
	for (const [id, drill] of Object.entries(drills)) visit(drill.section, drill.tab, id);
	return scored.sort((one, other) => other.score - one.score);
}
