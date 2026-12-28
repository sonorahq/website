/**
 * One key of settings.toml. `value` is its default as the file spells it, or a word such as
 * "not set" when it has none. `options` lists every value it takes, when there is a fixed set.
 */
export type Setting = {
	key: string;
	value: string;
	about: string;
	options?: string[];
	/** Whether the app has no control for the key, so the file is the only place to set it. */
	fileOnly?: boolean;
};

/** One table of settings.toml, in the order Sonora writes them. */
export type Table = { name: string; settings: Setting[] };

/** Every fixed table of settings.toml. `panels` and `keybinds` hold free keys and are left out. */
export const tables: Table[] = [
	{
		name: 'general',
		settings: [
			{
				key: 'language',
				value: '"auto"',
				about: 'Interface language, such as "de" or "pt-BR". "auto" follows the system.'
			},
			{
				key: 'font',
				value: '"auto"',
				about: 'Interface font by name. "auto" uses the system font.'
			},
			{
				key: 'startup',
				value: '"home"',
				about: 'The screen Sonora opens on.',
				options: ['home', 'search', 'songs', 'albums', 'artists', 'playlists', 'history']
			},
			{
				key: 'provider',
				value: 'not set',
				about:
					'The service to open on, such as "spotify", "youtube", "apple" or "local". Without it Sonora opens the last one you used.'
			},
			{
				key: 'adaptive_menu',
				value: 'false',
				about: 'Leaves out context menu entries the row already shows.'
			},
			{ key: 'stay_awake', value: 'true', about: 'Prevents sleep while music plays.' },
			{
				key: 'now_playing_on_file_open',
				value: 'true',
				about: 'Shows Now playing when you open a file from a file manager.'
			},
			{
				key: 'taskbar_progress',
				value: 'true',
				about: 'Fills the taskbar button with the progress of the song. Windows only.'
			},
			{
				key: 'launch_at_login',
				value: 'false',
				about: 'Starts Sonora when you log in to your computer.'
			},
			{
				key: 'close_to_tray',
				value: 'true',
				about: 'Keeps Sonora running after its window closes.'
			},
			{ key: 'tray_icon', value: 'true', about: 'Shows an icon in the system tray.' }
		]
	},
	{
		name: 'updates',
		settings: [
			{
				key: 'check',
				value: 'true or false',
				about:
					'Looks for new versions. On by default on Windows and wherever Sonora updates itself, off when a package manager does it.'
			},
			{
				key: 'install',
				value: 'true',
				about: 'Downloads a new version and installs it at the next start.'
			},
			{
				key: 'channel',
				value: '""',
				about: 'The release channel. Empty follows the build you installed.',
				options: ['stable', 'nightly']
			}
		]
	},
	{
		name: 'appearance',
		settings: [
			{
				key: 'theme',
				value: '"dark"',
				about:
					'"dark", "light", "system", or a theme file\'s path in the themes folder without .json, such as "catppuccin/mocha".'
			},
			{
				key: 'adaptive_theme',
				value: 'false',
				about: 'Tints the theme with the cover of the playing song.'
			},
			{
				key: 'ambient',
				value: 'true',
				about: "Fills Now playing with the cover's colors."
			},
			{ key: 'ambient_motion', value: 'true', about: 'Lets those colors drift.' },
			{
				key: 'icons',
				value: '"lucide"',
				about: 'The icon pack.',
				options: ['lucide', 'iconoir', 'remix', 'solar']
			},
			{
				key: 'rounding',
				value: '"rounded"',
				about: 'How round buttons, cards and covers are.',
				options: ['square', 'subtle', 'rounded', 'round']
			},
			{
				key: 'row_size',
				value: '"regular"',
				about: 'How tall the rows of song lists are.',
				options: ['compact', 'regular', 'spacious']
			},
			{
				key: 'page_width',
				value: '"centered"',
				about: 'Whether pages stop growing on a wide window or fill it.',
				options: ['centered', 'wide'],
				fileOnly: true
			},
			{ key: 'font_size', value: '14', about: 'Text size, from 10 to 24.' },
			{
				key: 'interface_scale',
				value: '1.0',
				about: 'Scales the whole interface, from 0.5 to 2.'
			},
			{ key: 'blur', value: 'true', about: 'Frosts menus and floating controls.' },
			{
				key: 'fullscreen_controls_autohide',
				value: '"automatic"',
				about: 'Whether the controls in Now playing hide while the pointer rests.',
				options: ['automatic', 'always-shown', 'always-hidden']
			},
			{
				key: 'backdrops',
				value: 'true',
				about:
					'Shows the artist banner, the blurred cover or the accent color behind the header of a page. false leaves the header plain.',
				fileOnly: true
			}
		]
	},
	{
		name: 'window',
		settings: [
			{
				key: 'transparent',
				value: 'false',
				about: 'Lets the desktop show through the window.'
			},
			{
				key: 'transparency',
				value: '0.15',
				about: 'How much of the desktop shows, from 0 to 1.'
			},
			{
				key: 'background_image',
				value: 'not set',
				about: 'Full path of a picture or GIF to show behind the whole app.'
			},
			{
				key: 'background_image_transparency',
				value: '0.3',
				about: 'How much of that picture shows, from 0 to 1.'
			},
			{
				key: 'blur',
				value: 'true',
				about: 'Blurs the desktop behind a see-through window.'
			},
			{
				key: 'server_side_decorations',
				value: 'true',
				about: 'Lets the compositor draw the title bar and border. Linux only.'
			},
			{
				key: 'rounding',
				value: 'depends on the system',
				about:
					'The corners of the window itself. On Linux it works only with server_side_decorations = false. The default is square on Linux, rounded on Windows and subtle on macOS.',
				options: ['square', 'subtle', 'rounded', 'round'],
				fileOnly: true
			},
			{
				key: 'controls',
				value: 'true',
				about: 'Shows minimize, maximize and close. Windows and macOS.'
			},
			{
				key: 'controls_on_left',
				value: 'false',
				about: 'Moves those buttons to the left. Not on macOS.'
			},
			{
				key: 'traffic_lights',
				value: 'false',
				about: 'Draws minimize, maximize and close as colored dots. Not on macOS.',
				fileOnly: true
			},
			{
				key: 'traffic_lights_reversed',
				value: 'false',
				about: 'Swaps minimize and maximize in the dots. Not on macOS.',
				fileOnly: true
			},
			{
				key: 'os_fullscreen',
				value: 'false',
				about: 'Makes Now playing fill the whole screen.'
			}
		]
	},
	{
		name: 'motion',
		settings: [
			{
				key: 'reduce',
				value: '"system"',
				about: 'Whether to skip animations.',
				options: ['system', 'always', 'never']
			},
			{
				key: 'pace',
				value: '"base"',
				about: 'Animation speed.',
				options: ['slow', 'base', 'quick']
			},
			{
				key: 'frame_cap',
				value: '0',
				about:
					'The most frames a second Sonora draws, 15 or more, such as 120. 0 means no cap. Applies from the next start.',
				fileOnly: true
			},
			{
				key: 'battery_saver',
				value: '0',
				about:
					'The same cap, only while the window is behind others, such as 30. Applies from the next start.',
				fileOnly: true
			}
		]
	},
	{
		name: 'player_bar',
		settings: [
			{
				key: 'layout',
				value: '"classic"',
				about: 'How the player bar is arranged.',
				options: ['classic', 'centered', 'compact', 'minimal']
			},
			{
				key: 'island',
				value: '"off"',
				about: 'Floats the player bar as a pill, on wide windows only or whenever it fits.',
				options: ['off', 'wide', 'fits']
			},
			{
				key: 'island_page',
				value: 'true',
				about: 'Centers the pill on the page. false centers it on the window.'
			},
			{
				key: 'transparent',
				value: 'true',
				about: 'Lets pages scroll underneath a frosted player bar.'
			},
			{
				key: 'time_left',
				value: 'false',
				about: 'Shows the time left instead of the length of the song.'
			}
		]
	},
	{
		name: 'visualizer',
		settings: [
			{ key: 'enabled', value: 'true', about: 'Shows the visualizer in Now playing.' },
			{
				key: 'style',
				value: '"wave"',
				about: 'How it is drawn.',
				options: ['bars', 'wave', 'both']
			},
			{
				key: 'absolute',
				value: 'false',
				about: "Draws the song at its own level, whatever Sonora's volume."
			},
			{
				key: 'screens',
				value: '{ cover = true, lyrics = false, queue = false }',
				about: 'The Now playing views it shows in.'
			}
		]
	},
	{
		name: 'playback',
		settings: [
			{ key: 'normalisation', value: 'false', about: 'Plays every song equally loud.' },
			{ key: 'gapless', value: 'true', about: 'Runs songs into each other without a pause.' },
			{
				key: 'sponsorblock',
				value: 'false',
				about: 'Skips the parts of YouTube Music songs that SponsorBlock marks.'
			},
			{
				key: 'skip_ai_music',
				value: 'false',
				about: 'Takes songs marked as made by AI out of the queue and radio.'
			},
			{
				key: 'stream_quality',
				value: '"hi-res"',
				about:
					'The best quality to stream. A service without that level plays the nearest one it has.',
				options: ['hi-res', 'lossless', 'high', 'normal', 'low']
			}
		]
	},
	{
		name: 'output',
		settings: [
			{
				key: 'device',
				value: 'not set',
				about: 'The output device. Pick it in the app, since the file needs its internal id.'
			},
			{
				key: 'rate',
				value: 'not set',
				about: 'The sample rate in hertz, such as 48000.'
			},
			{ key: 'buffer', value: 'not set', about: 'The buffer size in frames, such as 1024.' },
			{
				key: 'match_rate',
				value: 'false',
				about: 'Plays each song at its own sample rate. Needs a device under Direct to hardware.'
			}
		]
	},
	{
		name: 'equalizer',
		settings: [
			{ key: 'enabled', value: 'false', about: 'Turns the equalizer on.' },
			{
				key: 'limiter',
				value: 'false',
				about: 'Turns loud peaks down so a boost does not clip.'
			},
			{
				key: 'profile',
				value: '""',
				about: 'The saved profile that plays, by name.'
			},
			{ key: 'bass', value: '0.0', about: 'Bass in decibels, from -12 to 12.' },
			{ key: 'treble', value: '0.0', about: 'Treble in decibels, from -12 to 12.' },
			{
				key: 'rules',
				value: '[]',
				about: 'Which sound plays on which device. Set these up in the app.'
			}
		]
	},
	{
		name: 'library',
		settings: [
			{
				key: 'folders',
				value: '[]',
				about: 'Your music folders as full paths, such as ["/home/me/Music"].'
			},
			{ key: 'offline', value: 'false', about: 'Shows and plays only downloaded music.' },
			{ key: 'keep_tracks', value: 'true', about: 'Keeps the songs you play on disk.' },
			{
				key: 'cache_gb',
				value: '2',
				about: 'How many gigabytes those songs may take, from 1 to 64.'
			}
		]
	},
	{
		name: 'subsonic',
		settings: [
			{
				key: 'format',
				value: 'not set',
				about:
					'What a Subsonic or Jellyfin server converts songs to. Without it you get the original file.',
				options: ['mp3', 'opus', 'aac']
			},
			{
				key: 'bitrate',
				value: 'not set',
				about: 'The highest bitrate in kbps, such as 320.'
			}
		]
	},
	{
		name: 'lyrics',
		settings: [
			{ key: 'enabled', value: 'true', about: 'Shows lyrics and looks them up.' },
			{
				key: 'sources',
				value: 'all but Kugou, NetEase and Genius',
				about: 'The sources to search. "Apple Music" is the one the app calls lrc.red.',
				options: [
					'Local',
					'Subsonic',
					'Jellyfin',
					'Plex',
					'Unison',
					'Apple Music',
					'Spotify',
					'YouTube Music',
					'LrcLib',
					'Kugou',
					'NetEase',
					'Genius'
				]
			},
			{
				key: 'priority',
				value: 'the order above',
				about: 'The same names, the source you prefer first.'
			},
			{
				key: 'prefer_word_synced',
				value: 'true',
				about: 'Prefers lyrics timed word by word, even from a source lower in the list.'
			},
			{
				key: 'local_files',
				value: 'true',
				about: 'Looks up lyrics for local files online.'
			},
			{ key: 'karaoke', value: 'true', about: 'Highlights lyrics word by word.' },
			{ key: 'blur', value: 'true', about: 'Blurs the lines that are not being sung.' },
			{
				key: 'scroll_plain',
				value: 'true',
				about: 'Scrolls lyrics without timing over the length of the song.'
			},
			{
				key: 'romanized',
				value: 'true',
				about: 'Shows how lyrics in other writing systems are pronounced.'
			},
			{
				key: 'romanized_first',
				value: 'false',
				about: 'Puts the romanized text above the original.'
			},
			{
				key: 'romanization',
				value: 'japanese, chinese and korean',
				about:
					'The writing systems that applies to, such as { greek = true }. Ones you leave out keep their default.',
				options: ['japanese', 'chinese', 'korean', 'cyrillic', 'greek', 'arabic', 'other']
			},
			{
				key: 'panel_scale',
				value: '1.0',
				about: 'Lyrics size in the side panel, from 0.6 to 2.'
			},
			{
				key: 'fullscreen_scale',
				value: '1.0',
				about: 'Lyrics size in Now playing, from 0.6 to 2.'
			}
		]
	},
	{
		name: 'spotify',
		settings: [
			{
				key: 'connect',
				value: 'true',
				about:
					"Lists Sonora as a device in Spotify's apps. The same switch covers remote control on Jellyfin and casting on YouTube Music."
			},
			{
				key: 'connect_name',
				value: '"both"',
				about: 'The name in that list. "both" is Sonora with the name of your computer.',
				options: ['sonora', 'both', 'computer', 'custom']
			},
			{
				key: 'connect_custom_name',
				value: '""',
				about: 'The name to use with "custom".'
			}
		]
	},
	{
		name: 'sessions',
		settings: [
			{ key: 'official', value: 'true', about: 'Uses the official Sonora Sessions server.' },
			{
				key: 'server',
				value: '""',
				about: 'The address of your own server, used while official is false.'
			}
		]
	},
	{
		name: 'discord',
		settings: [
			{ key: 'presence', value: 'false', about: 'Shows what you play on Discord.' },
			{
				key: 'name',
				value: '"sonora"',
				about: 'What the status says you are listening to.',
				options: ['sonora', 'provider', 'music', 'title', 'artist', 'album-artist', 'artist-title']
			},
			{
				key: 'display',
				value: '"name"',
				about: 'What the member list shows under your name. "name" is the status name above.',
				options: ['name', 'artist', 'title']
			},
			{ key: 'show_paused', value: 'false', about: 'Keeps the status while paused.' },
			{
				key: 'badge',
				value: '"off"',
				about: 'The small picture on the cover.',
				options: ['off', 'provider', 'artist', 'sonora']
			},
			{
				key: 'without_details',
				value: 'false',
				about: 'Says only that music is playing, without the title, artist or cover.'
			},
			{ key: 'show_album', value: 'true', about: 'Names the album.' },
			{
				key: 'hide_on_connect',
				value: 'false',
				about: 'Hides the status during Spotify Connect.'
			},
			{ key: 'sonora_button', value: 'true', about: 'Adds a button that links to Sonora.' },
			{
				key: 'provider_button',
				value: 'true',
				about: 'Adds a button that links to the song on its service.'
			},
			{
				key: 'local_artwork',
				value: 'true',
				about: 'Looks up covers for local files online.'
			},
			{
				key: 'upload_covers',
				value: 'true',
				about: 'Uploads covers from your files or server so Discord can show them.'
			},
			{
				key: 'cover_official',
				value: 'true',
				about: 'Uploads them to the official cover server.'
			},
			{
				key: 'cover_server',
				value: '""',
				about: 'The address of your own cover server, used while cover_official is false.'
			}
		]
	},
	{
		name: 'scrobbling',
		settings: [
			{
				key: 'off',
				value: '[]',
				about: 'Linked services to stop sending plays to.',
				options: ['lastfm', 'librefm', 'listenbrainz', 'maloja', 'tealfm']
			},
			{
				key: 'skip_providers',
				value: '[]',
				about: 'Music services whose plays are not scrobbled, such as ["spotify"].'
			},
			{
				key: 'percent',
				value: '50',
				about: 'How much of a song has to play before it counts, from 50 to 100.',
				fileOnly: true
			},
			{
				key: 'four_minutes',
				value: 'true',
				about: 'Counts a song after four minutes, however long it is.',
				fileOnly: true
			}
		]
	}
];
