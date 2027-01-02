<script lang="ts">
	import About from '$lib/components/About.svelte';
	import Account from '$lib/components/Account.svelte';
	import Backdrop from '$lib/components/Backdrop.svelte';
	import Community from '$lib/components/Community.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import Install from '$lib/components/Install.svelte';
	import Mobile from '$lib/components/Mobile.svelte';
	import Preview from '$lib/components/Preview.svelte';
	import Providers from '$lib/components/Providers.svelte';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sonora</title>
	<meta
		name="description"
		content="A native, familiar music streaming client for Spotify, Apple Music, YouTube Music, Deezer, Tidal, SoundCloud, Jellyfin, Plex, Subsonic and local files. Free software for macOS, Linux, Windows, iPhone and Android."
	/>
</svelte:head>

<Backdrop until="mobile" />
<Hero versions={data.versions} stars={data.stars} />
<Preview />
<Providers />
<Mobile />
<Account />
<About />
<Install versions={data.versions} />
<Community languages={data.languages} strings={data.strings} done={data.done} />
