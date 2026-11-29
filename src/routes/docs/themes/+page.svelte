<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';
	import { repo } from '$lib/data/links';

	const example = `{
  "name": "Fjord",
  "author": "Your Name",
  "version": 1,
  "theme": {
    "background": "#2e3440",
    "foreground": "#eceff4",
    "sidebar": "#2b303b",
    "popover": "#3b4252",
    "secondary": "#3b4252",
    "muted": "#434c5e",
    "muted_foreground": "#a3acb9",
    "border": "#4c566a66",
    "primary": "#88c0d0",
    "primary_foreground": "#2e3440",
    "progress_bar": "#88c0d0",
    "selection": "#5e81ac",
    "table_active": "#5e81ac33",
    "table_active_border": "#88c0d0"
  }
}`;

	const variants = `themes/
  fjord/
    night.json    "name": "Fjord Night"
    day.json      "name": "Fjord Day"`;

	const overrides = `"appearance": {
  "theme": "catppuccin/mocha",
  "theme_overrides": {
    "primary": "#f5a97f",
    "primary_foreground": "#1e1e2e",
    "progress_bar": "#f5a97f"
  }
}`;

	/** The color tokens a theme file may set, grouped by the part of the window they paint. */
	const tokens = [
		{
			area: 'Surfaces and text',
			names: [
				'background',
				'foreground',
				'muted',
				'muted_foreground',
				'border',
				'secondary',
				'secondary_hover',
				'secondary_active',
				'popover',
				'popover_foreground',
				'overlay',
				'overlay_foreground'
			]
		},
		{
			area: 'Accents',
			names: [
				'primary',
				'primary_foreground',
				'primary_hover',
				'danger',
				'danger_foreground',
				'danger_hover',
				'progress_bar',
				'selection'
			]
		},
		{
			area: 'Sidebar and title bar',
			names: ['sidebar', 'sidebar_accent', 'sidebar_border', 'title_bar_border']
		},
		{
			area: 'Tables',
			names: [
				'table_head',
				'table_head_foreground',
				'table_row_border',
				'table_hover',
				'table_active',
				'table_active_border'
			]
		}
	];
</script>

<svelte:head>
	<title>Themes · Sonora docs</title>
</svelte:head>

<h1>Themes</h1>
<p class="summary">
	Install themes from the <a href="/themes">themes page</a>, or write your own as a JSON file in the
	themes folder.
</p>

<h2 id="folder">The themes folder</h2>
<table>
	<tbody>
		<tr><td>Linux</td><td><code>~/.config/sonora/themes/</code></td></tr>
		<tr>
			<td>Flatpak</td>
			<td><code>~/.var/app/io.github.nolight132.sonora/config/sonora/themes/</code></td>
		</tr>
		<tr><td>macOS</td><td><code>~/Library/Application Support/sonora/themes/</code></td></tr>
		<tr><td>Windows</td><td><code>%APPDATA%\sonora\themes\</code></td></tr>
	</tbody>
</table>

<h2 id="format">Writing a theme</h2>
<p>
	Changes apply as soon as you save. Colors are hex, <code>RRGGBB</code> or <code>RRGGBBAA</code>.
	Colors you leave out come from the Dark theme. If a file doesn't load, the reason is in the
	<a href="/docs/logs">log</a>.
</p>
<Code label="themes/fjord.json" lang="json" text={example} />
<p>
	To share your theme, <a href="/themes/submit">submit it</a>.
</p>

<h2 id="variants">Variants</h2>
<p>
	Files in one subfolder become one theme with a variant each. The shared start of their names is
	the theme's name.
</p>
<Code label="Folder layout" text={variants} />

<h2 id="replacing">Changing a built-in theme</h2>
<p>
	Copy its file from <a href="{repo}/tree/main/assets/themes"><code>assets/themes</code></a> to the same
	path in your themes folder and edit it.
</p>

<h2 id="tokens">Color tokens</h2>
<table>
	<tbody>
		{#each tokens as group (group.area)}
			<tr>
				<td>{group.area}</td>
				<td>
					{#each group.names as name, index (name)}<code>{name}</code>{index <
						group.names.length - 1
							? ' '
							: ''}{/each}
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<h2 id="overrides">Changing a single color</h2>
<p>
	To change a color or two on any theme, add <code>theme_overrides</code> to settings.json instead.
</p>
<Code label="settings.json" lang="json" text={overrides} />
