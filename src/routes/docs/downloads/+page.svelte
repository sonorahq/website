<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
</script>

<svelte:head>
	<title>Downloads and offline · Sonora docs</title>
</svelte:head>

<h1>Downloads and offline</h1>
<h2 id="downloading">Downloading</h2>
<p>
	Press the download button on an album or playlist. Downloads work with every service except local
	files, which are already on disk.
</p>
<p>
	A downloaded playlist stays in step with the service, so songs added to it download too. Downloads
	play only in Sonora on this computer, except Subsonic, Jellyfin and Plex ones, which are plain
	audio files.
</p>
<p class="note">
	Apple Music downloads need an internet connection to play. While Spotify plays through
	<a href="/docs/providers#soloist">Soloist</a>, Spotify songs can't be downloaded.
</p>

<h2 id="offline">Offline mode</h2>
<p>
	Turn on <MenuPath steps={['Settings', 'Playback', 'Storage', 'Offline mode']} /> to show and play only
	downloaded music.
</p>

<h2 id="kept-tracks">Played tracks</h2>
<p>
	Sonora caches what you play so it doesn't download it again. Set the limit or turn the cache off
	in <MenuPath steps={['Settings', 'Playback', 'Storage']} />, where you can also see and free the
	space it takes.
</p>
