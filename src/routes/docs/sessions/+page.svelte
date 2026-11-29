<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
</script>

<svelte:head>
	<title>Sessions · Sonora docs</title>
</svelte:head>

<h1>Sessions</h1>
<p class="summary">
	Listen to the same music with friends, in step, from the Sessions button in the player bar.
</p>

<h2 id="sonora-session">Sonora Session</h2>
<p>
	Choose <strong>Start a Session</strong> and share the six-digit code. Friends join with
	<strong>Join a Session…</strong>. Everyone has to be signed in to the same service, and local
	files aren't shared.
</p>

<h2 id="spotify-jams">Spotify Jams</h2>
<p>
	The <strong>Spotify Jams</strong> submenu starts or joins a Jam. Jams need
	<MenuPath steps={['Settings', 'Playback', 'Show as a Spotify device']} /> on, so they don't work while
	Soloist plays.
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
