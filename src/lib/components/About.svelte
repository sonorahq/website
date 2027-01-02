<script lang="ts">
	import { reveal } from '$lib/reveal';
	import { equalizer } from '$lib/mock/equalizer.svelte';
	import { motionVars } from '$lib/mock/motion';
	import { colorsOf, palette } from '$lib/mock/theme';
	import { ADAPTIVE, lit, scheme } from '$lib/scheme.svelte';
	import { site } from '$lib/tint.svelte';
	import EqGraph from './mock/EqGraph.svelte';
	import Glyph from './Glyph.svelte';
	import ThemeMiniature from './ThemeMiniature.svelte';

	/** The feature groups. Services and systems are left out, since the provider row and the download section already show them. */
	const cells = [
		{
			label: 'Sound',
			items: [
				{ glyph: 'sliders-horizontal', text: 'Parametric equalizer' },
				{ glyph: 'headphones', text: 'AutoEQ profiles' },
				{ glyph: 'speaker', text: 'Bit-perfect output' },
				{ glyph: 'audio-lines', text: 'Hi-res and lossless' }
			]
		},
		{
			label: 'Lyrics',
			items: [
				{ glyph: 'mic-vocal', text: 'Word-synced karaoke' },
				{ glyph: 'music-2', text: 'Background vocals' },
				{ glyph: 'languages', text: 'Romanization' },
				{ glyph: 'file-text', text: 'Your own LRC and TTML' }
			]
		},
		{
			label: 'Together',
			items: [
				{ glyph: 'users-round-collaboration', text: 'Sonora Sessions' },
				{ glyph: 'spotify', text: 'Spotify Jams' },
				{ glyph: 'monitor-speaker', text: 'Spotify Connect' },
				{ glyph: 'tv', text: 'Cast to TVs and speakers' }
			]
		},
		{
			label: 'Library',
			items: [
				{ glyph: 'download', text: 'Downloads' },
				{ glyph: 'wifi-off', text: 'Offline mode' },
				{ glyph: 'file-music', text: 'Local files' },
				{ glyph: 'pencil', text: 'Tag editor' },
				{ glyph: 'list-music', text: 'M3U import and export' }
			]
		},
		{
			label: 'Integrations',
			items: [
				{ glyph: 'discord', text: 'Discord' },
				{ glyph: 'lastfm', text: 'Last.fm' },
				{ glyph: 'listenbrainz', text: 'ListenBrainz' },
				{ glyph: 'librefm', text: 'Libre.fm' },
				{ glyph: 'maloja', text: 'Maloja' },
				{ glyph: 'tealfm', text: 'teal.fm' }
			]
		},
		{
			label: 'Make it yours',
			items: [
				{ glyph: 'palette', text: 'Themes' },
				{ glyph: 'type', text: 'Fonts' },
				{ glyph: 'grid', text: 'Icon packs' },
				{ glyph: 'blend', text: 'Transparency and blur' },
				{ glyph: 'keyboard', text: 'Custom shortcuts' },
				{ glyph: 'terminal', text: 'Command line' }
			]
		}
	];

	const presets = ['Bass boost', 'Vocal', 'Rock', 'Jazz', 'Electronic', 'Flat'];

	/** The site's own scheme and five of the built-in themes, each of which the page puts on when it is picked. */
	const themes = [
		ADAPTIVE,
		'Catppuccin Mocha',
		'Gruvbox Dark',
		'Rosé Pine Dawn',
		'Solarized Light',
		'Nord'
	];

	/** The colours of the site's own scheme by token name, as `colorsOf` gives those of a theme. */
	const own = $derived(
		Object.fromEntries(
			Object.entries(palette(site.tint, true, 'Dark')).map(([name, value]) => [
				name.replace('--m-', '').replaceAll('-', '_'),
				value
			])
		)
	);

	/** The app's own colours for the equalizer, in the scheme the page wears. */
	const colors = $derived(
		Object.entries(
			scheme.current === ADAPTIVE
				? palette(site.tint, true, 'Dark')
				: palette(undefined, false, scheme.current)
		)
			.map(([name, value]) => `${name}:${value}`)
			.join(';')
	);
</script>

<section id="about" class="section">
	<div class="page">
		<div class="section-head" use:reveal>
			<h2>Features</h2>
		</div>

		<div class="shows">
			<article>
				<div
					class="graph"
					style="{colors};{motionVars()}"
					style:--m-radius="10px"
					style:color-scheme={lit(scheme.current) ? 'light' : 'dark'}
				>
					<EqGraph height={236} reshape={false} />
				</div>
				<div class="presets">
					{#each presets as name (name)}
						<button
							type="button"
							class:on={equalizer.sound === name}
							aria-pressed={equalizer.sound === name}
							onclick={() => equalizer.choose(name)}>{name}</button
						>
					{/each}
				</div>
			</article>

			<article class="themes">
				{#each themes as name (name)}
					<button
						type="button"
						class:on={scheme.current === name}
						aria-pressed={scheme.current === name}
						onclick={() => scheme.select(name)}
					>
						<ThemeMiniature colors={name === ADAPTIVE ? own : colorsOf(name)} />
						{name === ADAPTIVE ? 'Default' : name}
					</button>
				{/each}
			</article>
		</div>

		<div class="cells">
			{#each cells as cell (cell.label)}
				<article>
					<span class="kicker">{cell.label}</span>
					<ul>
						{#each cell.items as item (item.text)}
							<li>
								<Glyph name={item.glyph} size={16} />
								<span>{item.text}</span>
							</li>
						{/each}
					</ul>
				</article>
			{/each}
		</div>
	</div>
</section>

<style>
	.page {
		padding-bottom: 96px;
	}

	.shows {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-bottom: 1px solid var(--border);
	}

	.shows article {
		min-width: 0;
		padding: 0 40px 40px 0;
	}

	.shows .themes {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-content: start;
		gap: 24px 16px;
		padding: 0 0 40px 40px;
		border-left: 1px solid var(--border);
	}

	.themes button {
		display: flex;
		flex-direction: column;
		gap: 9px;
		padding: 0;
		font-size: 13px;
		text-align: left;
		color: var(--muted-fg);
	}

	.themes button :global(.miniature) {
		border-radius: var(--radius-lg);
		outline: 1px solid var(--border);
		transition: outline-color 0.18s ease;
	}

	.themes button:hover :global(.miniature) {
		outline-color: var(--muted-fg);
	}

	.themes .on {
		color: var(--fg);
	}

	.themes .on :global(.miniature) {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.graph {
		margin-left: -18px;
		color: var(--m-foreground);
		user-select: none;
	}

	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 22px;
	}

	.presets button {
		height: 36px;
		padding: 0 16px;
		border: 1px solid var(--border);
		border-radius: 999px;
		font-size: 13px;
		font-weight: 500;
		color: var(--muted-fg);
		transition:
			background-color 0.18s ease,
			color 0.18s ease;
	}

	.presets button:hover {
		color: var(--fg);
	}

	.presets .on {
		background: var(--secondary);
		color: var(--fg);
	}

	.cells {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.cells article {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 40px;
		border-left: 1px solid var(--border);
	}

	.cells article:nth-child(3n + 1) {
		padding-left: 0;
		border-left: none;
	}

	.cells article:nth-child(n + 4) {
		border-top: 1px solid var(--border);
	}

	.cells .kicker {
		color: var(--fg);
		font-size: 15px;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	li {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 15px;
		line-height: 1.3;
		color: var(--muted-fg);
	}

	li :global(svg) {
		color: var(--dim);
	}

	@media (max-width: 900px) {
		.page {
			padding-bottom: 56px;
		}

		.shows {
			grid-template-columns: minmax(0, 1fr);
		}

		.shows article {
			padding: 0 0 32px;
		}

		.shows .themes {
			gap: 14px;
			padding: 32px 0;
			border-top: 1px solid var(--border);
			border-left: none;
		}

		.cells {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.cells article {
			padding: 28px 16px 28px 0;
			border-left: none;
		}

		.cells article:nth-child(n + 3) {
			border-top: 1px solid var(--border);
		}

		li {
			font-size: 14px;
		}
	}

	@media (max-width: 420px) {
		.themes button {
			font-size: 12px;
		}
	}
</style>
