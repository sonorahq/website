<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';
	import MenuPath from '$lib/components/docs/MenuPath.svelte';

	const threshold = `[scrobbling]
percent = 80
four_minutes = false`;
</script>

<svelte:head>
	<title>Scrobbling · Sonora docs</title>
</svelte:head>

<h1>Scrobbling</h1>
<p>
	Link your accounts in <MenuPath steps={['Settings', 'Integrations', 'Scrobbling']} />. Every play
	goes to every linked service that's turned on.
</p>

<h2 id="services">What each service needs</h2>
<table>
	<tbody>
		<tr>
			<td>Last.fm</td>
			<td>
				Nothing, just approve Sonora in the browser. To link with your own API key, press the key
				button on the Last.fm card. Last.fm gives new keys only to Last.fm Pro accounts.
			</td>
		</tr>
		<tr><td>Libre.fm</td><td>Nothing, just approve Sonora in the browser.</td></tr>
		<tr>
			<td>ListenBrainz</td>
			<td>
				The user token from your ListenBrainz settings. For your own server or multi-scrobbler, also
				fill in <strong>Server address</strong>.
			</td>
		</tr>
		<tr><td>Maloja</td><td>Your server address and an API key.</td></tr>
		<tr><td>teal.fm</td><td>Your Bluesky handle and an app password.</td></tr>
	</tbody>
</table>

<h2 id="provider-plays">Plays counted twice</h2>
<p>
	If your music service already scrobbles to Last.fm, turn off
	<strong>Scrobble &lt;service&gt; plays</strong> at the bottom of the Scrobbling page.
</p>

<h2 id="when">When a play counts</h2>
<p>
	A track counts once you've listened to half of it or four minutes, whichever comes first. Tracks
	under 30 seconds never count. Plays made offline are sent once you're back online.
</p>
<p>
	To ask for more, set <code>percent</code> in the
	<a href="/docs/settings">settings file</a>
	to anything from 50 to 100. <code>four_minutes = false</code> stops four minutes from counting a long
	track early.
</p>
<Code label="settings.toml" lang="toml" text={threshold} />
