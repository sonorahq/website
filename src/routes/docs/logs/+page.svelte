<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
	import Code from '$lib/components/docs/Code.svelte';
</script>

<svelte:head>
	<title>Logs · Sonora docs</title>
</svelte:head>

<h1>Logs</h1>
<p class="summary">
	Attach the log to every bug report. Tokens and account details are kept out of it.
</p>

<h2 id="location">Location</h2>
<p>
	<MenuPath steps={['Settings', 'General', 'About', 'Open log']} /> opens it, or find it here:
</p>
<table>
	<tbody>
		<tr><td>Linux</td><td><code>~/.local/state/sonora/sonora.log</code></td></tr>
		<tr>
			<td>Flatpak</td>
			<td><code>~/.var/app/io.github.nolight132.sonora/.local/state/sonora/sonora.log</code></td>
		</tr>
		<tr><td>macOS</td><td><code>~/Library/Caches/sonora/sonora.log</code></td></tr>
		<tr><td>Windows</td><td><code>%LOCALAPPDATA%\sonora\sonora.log</code></td></tr>
	</tbody>
</table>
<p>Only the last five runs are kept, so grab it soon after something goes wrong.</p>

<h2 id="verbose">More detail</h2>
<p>If we ask for a debug log, start Sonora with <code>SONORA_LOG=debug</code>.</p>
<Code label="Linux" text="SONORA_LOG=debug sonora" />
<Code label="Flatpak" text="flatpak run --env=SONORA_LOG=debug io.github.nolight132.sonora" />
<Code label="macOS, then start Sonora" text="launchctl setenv SONORA_LOG debug" />
<Code label="Windows, then start Sonora" text="setx SONORA_LOG debug" />
<p>
	On macOS and Windows the setting stays until you clear it with
	<code>launchctl unsetenv SONORA_LOG</code> or
	<code>reg delete HKCU\Environment /v SONORA_LOG /f</code>.
</p>
