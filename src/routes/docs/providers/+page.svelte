<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
	import Code from '$lib/components/docs/Code.svelte';

	/** The levels each service offers under Streaming quality, best first, as the app labels them. */
	const qualities = [
		{
			provider: 'Spotify',
			levels:
				'Lossless, with Soloist only: FLAC up to 24-bit 44.1 kHz. High: Vorbis 320 kbps. Normal: 160 kbps. Low: 96 kbps.'
		},
		{
			provider: 'YouTube Music',
			levels: 'High: AAC up to 256 kbps with Premium. Normal: 128 kbps. Low: 48 kbps.'
		},
		{ provider: 'Apple Music', levels: 'High: AAC 256 kbps. Low: 64 kbps.' },
		{
			provider: 'SoundCloud',
			levels: 'High: AAC 256 kbps with Go+. Normal: 160 kbps. Low: 96 kbps.'
		},
		{
			provider: 'Deezer',
			levels:
				'Hi-res: FLAC up to 24-bit 192 kHz. Lossless: FLAC 16-bit 44.1 kHz. High: MP3 320 kbps. Normal: MP3 128 kbps.'
		},
		{
			provider: 'Tidal',
			levels:
				'Hi-res: FLAC up to 24-bit 192 kHz. Lossless: FLAC 16-bit 44.1 kHz. High: AAC 320 kbps. Low: AAC 96 kbps.'
		}
	];

const exampleMusicFolder = `Artist name
├── Album name
│   ├── 01 - Song Title.*
│   ├── 01 - Song Title.(lrc|ttml)
│   ├── 02 - Song Title.*
│   ├── 02 - Song Title.(lrc|ttml)
│   ├── 03 - Song Title.*
│   ├── 03 - Song Title.(lrc|ttml)
│   ├── ...
│   └── cover.(jpg|jpeg|png)
└── artist.(jpg|jpeg|png)`;
</script>

<svelte:head>
	<title>Providers · Sonora docs</title>
</svelte:head>

<h1>Providers</h1>
<h2 id="accounts">Accounts</h2>
<p>
	You can stay signed in to several services and switch between them from the account menu at the
	top right. Subsonic, Jellyfin and Plex can hold several servers each.
</p>

<h2 id="spotify">Spotify</h2>
<p>
	You need Premium. Signing in finishes on <code>127.0.0.1:8989</code>, so nothing else may use that
	port.
</p>

<h3 id="soloist">Soloist</h3>
<p>
	Soloist is Spotify's own player for other apps. It plays lossless, and it plays on accounts the
	built-in player gets a <strong>Playback key error</strong> on. It needs Premium and an API key
	from Spotify's developer dashboard. Set it up in
	<MenuPath steps={['Settings', 'Playback', 'Use Soloist']} />, which walks you through getting the
	key.
</p>
<p>
	Setup signs Soloist in with your Spotify account by itself. If that fails, start a song in Spotify
	on another device on the same network and pick <strong>Sonora Soloist</strong> from its device list.
	If it doesn't show up, turn off VPNs on both devices and Docker or OrbStack networks on this computer,
	and let UDP 5353 and the TCP port the setup names through your firewall.
</p>
<p>
	Soloist plays on the output device picked in <a href="/docs/sound">Sound</a>, or on the system
	default when that device is under <strong>Direct to hardware</strong>. The equalizer and the other
	output settings don't apply to it, and Spotify songs can't be downloaded while it plays. Soloist
	runs on Windows x86_64, macOS on Apple silicon and Linux x86_64 or ARM.
</p>

<h3 id="spotify-connect">Spotify Connect and Jams</h3>
<p>
	Sonora shows up as a device in Spotify's other apps. The Sessions button in the player bar moves
	playback to your other devices and holds <a href="/docs/sessions#spotify-jams">Jams</a>.
</p>

<h2 id="youtube">YouTube Music</h2>
<p>
	Sign in with Google, paste your cookies, or use guest mode. Premium isn't needed. The Sessions
	button casts to TVs and speakers on your network.
</p>
<p>
	If your sign-in has several channels or Google accounts, switch between them from the account menu
	or in <MenuPath steps={['Settings', 'General', 'Streaming services']} />.
</p>

<h2 id="apple-music">Apple Music</h2>
<p>
	You need an active subscription and the <a href="#widevine">Widevine module</a>.
</p>

<h2 id="soundcloud">SoundCloud</h2>
<p>
	Sign in through the SoundCloud window or paste your cookies. A free account works, but songs that
	need Go+ don't play without it.
</p>
<p>
	Some label releases are protected and need the <a href="#widevine">Widevine module</a>. They play
	only on Linux, because SoundCloud refuses Sonora the license on Windows and macOS. Songs can't be
	downloaded.
</p>

<h2 id="deezer">Deezer</h2>
<p>Sign in through the Deezer window or paste your <code>arl</code> cookie.</p>

<h2 id="tidal">Tidal</h2>
<p>
	Sign in by entering the code Sonora shows at <code>link.tidal.com</code>. You need a subscription.
	Without one, Sonora says so once and links to the plans.
</p>

<h2 id="subsonic">Subsonic and Navidrome</h2>
<p>
	An address without a scheme is taken as <code>http://</code>, so type <code>https://</code> if
	your server uses TLS. Pick which libraries to browse under
	<MenuPath steps={['Settings', 'General', 'Streaming services', 'Library']} />.
</p>
<p>
	To change a server's address or sign-in, or to give it a name, press the pencil on its card in
	<MenuPath steps={['Settings', 'General', 'Streaming services']} />.
</p>
<p>
	On Navidrome, the link to the server under <strong>Copy link</strong> is a public share link, unless
	the server has sharing turned off.
</p>

<h2 id="jellyfin">Jellyfin</h2>
<p>
	Sign in with your password or with Quick Connect, which has to be turned on in the server's
	settings. The pencil on the server's card changes its address, sign-in or name, as with
	<a href="#subsonic">Subsonic</a>.
</p>

<h2 id="plex">Plex</h2>
<p>
	Sign in with your Plex account in the browser. If the account can use more than one server, Sonora
	asks which one to play from.
</p>

<h2 id="local-files">Local files</h2>
<p>
	Add folders under <MenuPath steps={['Settings', 'General', 'Music folders']} />. Sonora doesn't
	watch them, so press <strong>Rescan</strong> after you add music.
	<strong>Update metadata</strong> next to it reads again only the songs whose files changed, and
	<strong>Refresh</strong> on a library page picks up tags edited in other apps unless the folder is
	on network storage. To use Sonora with local files only, choose <strong>Continue offline</strong> on
	the sign-in screen.
</p>
<ul>
	<li>MP3, FLAC, M4A, MP4, AAC, OGG, Opus, WAV, AIFF, WavPack, APE, WebM and MKA play.</li>
	<li>
		Covers come from the file, or from <code>cover.*</code> or <code>folder.*</code> next to it.
		Artist pictures come from <code>artist.*</code> and banners from <code>banner.*</code> in a folder
		named after the artist.
	</li>
	<li>
		Lyrics come from the tags or a <code>.lrc</code> or <code>.ttml</code> file next to the track,
		while <strong>Local files</strong> is on under
		<MenuPath steps={['Settings', 'Lyrics', 'Lyrics sources']} />.
	</li>
	<li>Several artist tags show as separate artists. One tag is never split.</li>
	<li>Right-click a track and choose <strong>Edit tags</strong> to change its tags.</li>
	<li>
		In the Create playlist dialog, <strong>Import playlist…</strong> opens an M3U or M3U8 file and
		<strong>Playlist from folder…</strong> turns a folder of music, subfolders included, into a
		playlist. <strong>Export playlist…</strong> in a local playlist's menu saves it as M3U8. On
		Windows, songs on a network share are imported only if your music folders have music on that
		share.
	</li>
	<li>
		Opening an <code>.m3u</code> or <code>.m3u8</code> file plays the songs it lists. Drop one, or a folder,
		on the queue to add its songs.
	</li>
</ul>
<Code label="Example music folder" text={exampleMusicFolder} />
<p class="note">
	This file architecture is used to override the tags in the files.
	<br />
	Namely, the file names and folder names are used as the song title, track number, album name and artist name.
	<br />
	You do not need to follow this if your files already possess the correct tags.
</p>

<h2 id="radio">Internet radio</h2>
<p>
	Add stations by their stream address under
	<MenuPath steps={['Settings', 'General', 'Radio stations']} />, or import a <code>.m3u</code> or
	<code>.pls</code> list there. Once you add one, <strong>Radio</strong> shows in the sidebar, where you
	can drag stations into your own order or pin them.
</p>
<p>
	Stations play with any service. On a Subsonic server, the server's own stations show too, and
	stations you add are saved on the server.
</p>

<h2 id="quality">Audio quality</h2>
<p>
	Pick a level in <MenuPath steps={['Settings', 'Playback', 'Streaming quality']} />. If your plan
	or the track doesn't have it, the next level down plays.
</p>
<table>
	<thead>
		<tr><th>Provider</th><th>Levels</th></tr>
	</thead>
	<tbody>
		{#each qualities as row (row.provider)}
			<tr><td>{row.provider}</td><td>{row.levels}</td></tr>
		{/each}
		<tr>
			<td>Subsonic and Jellyfin</td>
			<td>
				The original file, or what you pick under <strong>Stream format</strong> and
				<strong>Maximum bitrate</strong>
			</td>
		</tr>
		<tr><td>Plex and local files</td><td>The original file</td></tr>
	</tbody>
</table>

<h2 id="widevine">Widevine</h2>
<p>
	Apple Music and label releases on SoundCloud need Google's Widevine module. Sonora uses the one
	from your browser, or downloads it under <MenuPath
		steps={['Settings', 'Playback', 'Widevine module']}
	/>. Download it there if those songs fail to play.
</p>
