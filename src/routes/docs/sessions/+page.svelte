<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
</script>

<svelte:head>
	<title>Sessions · Sonora docs</title>
</svelte:head>

<h1>Sessions</h1>
<p>Start or join a session from the <strong>Sessions</strong> button in the player bar.</p>

<h2 id="sonora-session">Sonora Session</h2>
<p>
	Choose <strong>Start a Session</strong> and share the six-digit code. Friends join with
	<strong>Join a Session…</strong>. You can each use a different service, and Sonora finds every
	song on yours. If yours doesn't have it, playback pauses until the next song.
</p>
<p>
	Everyone needs to be signed in to a streaming service. Local files aren't shared. With friends on
	other services, everyone needs Sonora 0.54 or newer.
</p>

<h2 id="spotify-jams">Spotify Jams</h2>
<p>
	The <strong>Spotify Jams</strong> submenu starts or joins a Jam. Jams need
	<MenuPath steps={['Settings', 'Playback', 'Show as a Spotify device']} /> on, unless
	<a href="/docs/providers#soloist">Soloist</a> plays Spotify.
</p>

<h2 id="devices">Other devices</h2>
<p>
	With Spotify or Jellyfin the same button plays on your other devices, and with YouTube Music on
	TVs and speakers on your network.
</p>

<h2 id="own-server">Your own server</h2>
<p>
	To run Sessions through your own server, turn off <strong
		>Use the official Sonora Sessions server</strong
	>
	in <MenuPath steps={['Settings', 'Playback', 'Sessions']} /> and enter its address.
</p>
