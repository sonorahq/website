<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';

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
</script>

<svelte:head>
	<title>Providers · Sonora docs</title>
</svelte:head>

<h1>Providers</h1>
<p class="summary">
	Sonora plays from one streaming service at a time, with your local files next to it.
</p>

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
	built-in player gets a <strong>Playback key error</strong> on. Set it up in
	<MenuPath steps={['Settings', 'Playback', 'Use Soloist']} />.
</p>
<p>
	To pair it, start a song in Spotify on another device on the same network and pick
	<strong>Sonora Soloist</strong> from its device list. If it doesn't show up, turn off VPNs on both devices
	and let UDP 5353 through your firewall.
</p>
<p>
	While Soloist plays, the equalizer and output settings don't apply. Soloist runs on Windows
	x86_64, macOS on Apple silicon and Linux x86_64 or ARM.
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

<h2 id="apple-music">Apple Music</h2>
<p>
	You need an active subscription and the <a href="#widevine">Widevine module</a>.
</p>

<h2 id="deezer">Deezer</h2>
<p>Sign in through the Deezer window or paste your <code>arl</code> cookie.</p>

<h2 id="subsonic">Subsonic and Navidrome</h2>
<p>
	An address without a scheme is taken as <code>http://</code>, so type <code>https://</code> if
	your server uses TLS. Pick which libraries to browse under
	<MenuPath steps={['Settings', 'General', 'Streaming services', 'Library']} />.
</p>

<h2 id="jellyfin">Jellyfin</h2>
<p>
	Sign in with your password or with Quick Connect, which has to be turned on in the server's
	settings.
</p>

<h2 id="local-files">Local files</h2>
<p>
	Add folders under <MenuPath steps={['Settings', 'General', 'Music folders']} />. Sonora doesn't
	watch them, so press <strong>Rescan</strong> after you add music. To use Sonora with local files
	only, choose <strong>Continue offline</strong> on the sign-in screen.
</p>
<ul>
	<li>MP3, FLAC, M4A, MP4, AAC, OGG, Opus, WAV, AIFF, WavPack, APE, WebM and MKA play.</li>
	<li>
		Covers come from the file, or from <code>cover.*</code> or <code>folder.*</code> next to it.
		Artist pictures come from <code>artist.*</code> in a folder named after the artist.
	</li>
	<li>
		Lyrics come from the tags or a <code>.lrc</code> or <code>.ttml</code> file next to the track,
		once <strong>Local</strong> is on under
		<MenuPath steps={['Settings', 'Lyrics', 'Lyrics sources']} />.
	</li>
	<li>Several artist tags show as separate artists. One tag is never split.</li>
	<li>Right-click a track and choose <strong>Edit tags</strong> to change its tags.</li>
	<li>M3U playlists import from the Create playlist dialog and export from a playlist's menu.</li>
</ul>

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
		<tr><td>Subsonic, Jellyfin, Plex and local files</td><td>The original file</td></tr>
	</tbody>
</table>

<h2 id="widevine">Widevine</h2>
<p>
	Apple Music needs Google's Widevine module. Sonora uses the one from your browser, or downloads it
	under <MenuPath steps={['Settings', 'Playback', 'Widevine module']} />. Download it there if Apple
	Music tracks fail to play.
</p>
