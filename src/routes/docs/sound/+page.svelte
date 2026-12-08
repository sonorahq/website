<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
</script>

<svelte:head>
	<title>Sound · Sonora docs</title>
</svelte:head>

<h1>Sound</h1>
<p>
	The output device and the equalizer are in <MenuPath steps={['Settings', 'Playback', 'Sound']} />.
</p>

<h2 id="output">Output device</h2>
<p>
	For bit-perfect playback, pick a device under <strong>Direct to hardware</strong> and turn on
	<strong>Match sample rate</strong>. On Windows this plays in WASAPI exclusive mode, past the
	Windows mixer. If you hear crackles, raise the <strong>Buffer size</strong>.
</p>

<h2 id="equalizer">Equalizer</h2>
<p>On the graph in Advanced mode:</p>
<ul>
	<li>drag a filter to move it</li>
	<li>scroll over a filter to change its width</li>
	<li>double-click to add a filter</li>
	<li>right-click a filter to remove it</li>
</ul>
<p>
	<strong>Import and export</strong> reads Equalizer APO profiles, the format AutoEQ and Room EQ
	Wizard publish. <strong>Device rules</strong> switch presets when you change output devices.
</p>
<p class="note">
	While Spotify plays through <a href="/docs/providers#soloist">Soloist</a>, the equalizer and
	output settings don't apply. Soloist uses the picked device, unless it's under Direct to hardware.
</p>
