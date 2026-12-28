<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';
	import SettingsTable from '$lib/components/docs/SettingsTable.svelte';
	import { tables } from '$lib/data/settings';

	const example = `[general]
close_to_tray = false

[appearance]
theme = "catppuccin/mocha"
backdrops = false

[library]
folders = ["/home/me/Music"]`;

	const nixModule = `{
  imports = [ inputs.sonora.nixosModules.default ];
  # or inputs.sonora.homeModules.default for Home Manager
  programs.sonora = {
    enable = true;
    settings = {
      playback.gapless = true;
      appearance.theme = "catppuccin/mocha";
    };
  };
}`;

	/** The keys the app has no control for, with the table each one goes under. */
	const fileOnly = tables.flatMap((table) =>
		table.settings
			.filter((setting) => setting.fileOnly)
			.map((setting) => ({ ...setting, table: table.name }))
	);
</script>

<svelte:head>
	<title>Settings file · Sonora docs</title>
</svelte:head>

<h1>Settings file</h1>
<h2 id="location">Location</h2>
<table>
	<tbody>
		<tr><td>Linux</td><td><code>~/.config/sonora/settings.toml</code></td></tr>
		<tr>
			<td>Flatpak</td>
			<td><code>~/.var/app/io.github.nolight132.sonora/config/sonora/settings.toml</code></td>
		</tr>
		<tr>
			<td>macOS</td>
			<td><code>~/Library/Application Support/sonora/settings.toml</code></td>
		</tr>
		<tr><td>Windows</td><td><code>%APPDATA%\sonora\settings.toml</code></td></tr>
	</tbody>
</table>
<p>
	Equalizer profiles are JSON files in the <code>equalizer</code> folder next to it, and
	<a href="/docs/themes">themes</a> are in <code>themes</code>. Changes to either apply as soon as
	you save.
</p>

<h2 id="editing">Editing by hand</h2>
<p>
	The file holds only what you changed, so a new one is almost empty. Add the key you want under its
	table, as listed in the <a href="/docs/settings-reference">settings reference</a>. Changes apply
	as soon as you save, and Sonora keeps your comments.
</p>
<Code label="settings.toml" lang="toml" text={example} />
<p>
	Each table can appear only once. If the file already has <code>[appearance]</code>, add the key
	under it. A key Sonora doesn't know is ignored and named in the <a href="/docs/logs">log</a>.
</p>
<p>
	If you break the file, Sonora saves nothing until you fix it. The version before the last change
	made in the app is in <code>settings.backup.toml</code> next to it.
</p>

<h2 id="file-only">Only in the file</h2>
<p>These keys have no switch in the app. The name in brackets is the table each one goes under.</p>
<SettingsTable settings={fileOnly} />

<h2 id="settings-json">Coming from settings.json</h2>
<p>
	Sonora 0.53 and older kept settings in <code>settings.json</code>. The first start of a newer
	version moves them to settings.toml and renames the old file to <code>settings.json.old</code>.
	Keys now sit in tables and some have new names, so <code>window_rounding</code> is
	<code>rounding</code> under <code>[window]</code>.
</p>
<p>
	If Sonora says <strong>Fix settings.json and restart Sonora to keep your settings</strong>, the
	old file has a mistake in it. Nothing is saved until you fix it and restart.
</p>

<h2 id="home-manager">NixOS and Home Manager</h2>
<p>
	Keys under <code>settings</code> are the same tables and keys, merged into settings.toml when Sonora
	starts. Anything you leave out stays as you set it in the app. Names from settings.json still work,
	with a warning that tells you the new one.
</p>
<Code label="configuration.nix or home.nix" text={nixModule} />
