<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';

	const example = `{
  "gapless": true,
  "close_to_tray": true,
  "local_folders": ["/home/me/Music"],
  "appearance": {
    "theme": "catppuccin/mocha",
    "rounding": "rounded",
    "font_size": 14
  }
}`;

	const nixModule = `{
  imports = [ inputs.sonora.nixosModules.default ];
  # or inputs.sonora.homeModules.default for Home Manager
  programs.sonora = {
    enable = true;
    settings = {
      gapless = true;
      appearance.theme = "catppuccin/mocha";
    };
  };
}`;
</script>

<svelte:head>
	<title>Settings file · Sonora docs</title>
</svelte:head>

<h1>Settings file</h1>
<h2 id="location">Location</h2>
<table>
	<tbody>
		<tr><td>Linux</td><td><code>~/.config/sonora/settings.json</code></td></tr>
		<tr>
			<td>Flatpak</td>
			<td><code>~/.var/app/io.github.nolight132.sonora/config/sonora/settings.json</code></td>
		</tr>
		<tr>
			<td>macOS</td>
			<td><code>~/Library/Application Support/sonora/settings.json</code></td>
		</tr>
		<tr><td>Windows</td><td><code>%APPDATA%\sonora\settings.json</code></td></tr>
	</tbody>
</table>

<h2 id="editing">Editing by hand</h2>
<p>Keys you leave out keep their defaults. Changes apply as soon as you save.</p>
<Code label="settings.json" lang="json" text={example} />
<p>
	If you break the file, Sonora saves nothing until you fix it. The last valid version is in
	<code>sonora.backup.json</code> next to it.
</p>

<h2 id="file-only">Only in the file</h2>
<p>These keys go under <code>appearance</code> and have no switch in the app.</p>
<table>
	<tbody>
		<tr>
			<td><code>page_width</code></td>
			<td><code>"centered"</code> or <code>"wide"</code></td>
		</tr>
		<tr>
			<td><code>window_rounding</code></td>
			<td>
				<code>"square"</code>, <code>"subtle"</code>, <code>"rounded"</code> or <code>"round"</code>
			</td>
		</tr>
		<tr>
			<td><code>traffic_light_controls</code></td>
			<td><code>true</code> draws the window buttons as colored dots</td>
		</tr>
		<tr>
			<td><code>traffic_light_reversed</code></td>
			<td><code>true</code> swaps minimize and maximize in the dots</td>
		</tr>
		<tr>
			<td><code>frame_cap</code></td>
			<td>
				Frames a second Sonora draws at most, such as <code>120</code>. <code>0</code> means no cap. Applies
				from the next start.
			</td>
		</tr>
		<tr>
			<td><code>battery_saver</code></td>
			<td>
				The same cap, only while the window is behind others, such as <code>30</code>. Applies from
				the next start.
			</td>
		</tr>
	</tbody>
</table>
<p>
	<code>scrobble_percent</code> and <code>scrobble_four_minutes</code> sit at the top level. See
	<a href="/docs/scrobbling#when">Scrobbling</a>.
</p>

<h2 id="home-manager">NixOS and Home Manager</h2>
<p>
	Keys under <code>settings</code> are merged into settings.json when Sonora starts. Anything you leave
	out stays as you set it in the app.
</p>
<Code label="configuration.nix or home.nix" text={nixModule} />
