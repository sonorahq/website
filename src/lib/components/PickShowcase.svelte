<script lang="ts">
	import { pickShot } from '$lib/data/pick-shots';
	import type { CommunityTheme } from '$lib/data/themes';
	import { githubProfile } from '$lib/theme-submitter';
	import type { Snippet } from 'svelte';
	import Glyph from './Glyph.svelte';
	import ThemeMiniature from './ThemeMiniature.svelte';

	/**
	 * The editors' picks as a list beside one large screenshot of the chosen theme. `meta` and
	 * `actions` get the chosen theme. Clicking the screenshot hands the variant it shows to
	 * `onpreview`.
	 */
	let {
		picks,
		meta,
		actions,
		onpreview
	}: {
		picks: CommunityTheme[];
		meta: Snippet<[CommunityTheme]>;
		actions: Snippet<[CommunityTheme]>;
		onpreview: (theme: CommunityTheme, variant: string) => void;
	} = $props();

	let at = $state(0);
	/** The variant chosen for each theme so far. The rest show their first one. */
	let chosen: Record<string, string> = $state({});
	/** The themes whose screenshots have been asked for. A pointer over a name asks early. */
	let wanted: Record<number, true> = $state({ 0: true });

	const theme = $derived(picks[at]);
	const profile = $derived(githubProfile(theme.github));
	const credit = $derived(theme.authors.join(', '));
	const shown = $derived(
		theme.variants.find((variant) => variant.id === chosen[theme.id]) ?? theme.variants[0]
	);

	function choose(index: number) {
		wanted[index] = true;
		at = index;
	}
</script>

{#snippet detail()}
	<div class="byline">
		<span class="author"
			>by {#if profile}<a href={profile}>{credit}</a>{:else}{credit}{/if}</span
		>
		{@render meta(theme)}
	</div>
	<div class="actions">
		{@render actions(theme)}
	</div>
{/snippet}

{#snippet dots()}
	{#if theme.variants.length > 1}
		<div class="dots" role="group" aria-label="Variants">
			{#each theme.variants as variant (variant.id)}
				<button
					type="button"
					aria-label={variant.name}
					title={variant.name}
					aria-pressed={variant === shown}
					onclick={() => (chosen[theme.id] = variant.id)}
				>
					<span
						class="swatch"
						style:--page={variant.colors.background}
						style:--accent={variant.colors.primary}
					></span>
				</button>
			{/each}
		</div>
	{/if}
{/snippet}

<section class="showcase" aria-labelledby="picks">
	<div class="side">
		<h2 id="picks"><Glyph name="star" size={13} /> Editors' picks</h2>
		<ul>
			{#each picks as pick, index (pick.id)}
				<li class:open={index === at}>
					<div class="row">
						<button
							type="button"
							class="name"
							aria-pressed={index === at}
							onpointerenter={() => (wanted[index] = true)}
							onclick={() => choose(index)}
						>
							<span
								class="swatch"
								style:--page={pick.variants[0].colors.background}
								style:--accent={pick.variants[0].colors.primary}
							></span>
							<span class="text">{pick.name}</span>
						</button>
						{#if index === at}{@render dots()}{/if}
					</div>
					{#if index === at}
						<div class="detail">{@render detail()}</div>
					{/if}
				</li>
			{/each}
		</ul>
	</div>

	<button
		type="button"
		class="shot"
		aria-label="Preview {theme.name} in Sonora"
		onclick={() => onpreview(theme, shown.id)}
	>
		{#each picks as pick, index (pick.id)}
			{#if wanted[index]}
				{#each pick.variants as variant (variant.id)}
					{@const src = pickShot(pick, variant)}
					<span class="layer" class:on={index === at && variant === shown}>
						{#if src}
							<img {src} alt="" width="1754" height="1094" />
						{:else}
							<ThemeMiniature colors={variant.colors} />
						{/if}
					</span>
				{/each}
			{/if}
		{/each}
	</button>

	<div class="below">
		{@render dots()}
		{@render detail()}
	</div>
</section>

<style>
	.showcase {
		display: grid;
		grid-template-columns: 290px minmax(0, 1fr);
		align-items: start;
		gap: 28px;
	}

	.side {
		min-width: 0;
	}

	h2 {
		display: flex;
		align-items: center;
		gap: 7px;
		margin-bottom: 10px;
		font-size: 13px;
		letter-spacing: -0.01em;
	}

	ul {
		margin: 0 0 0 -10px;
		padding: 0;
		list-style: none;
	}

	li {
		border-radius: var(--radius);
	}

	li.open {
		background: var(--secondary);
	}

	.row {
		display: flex;
		align-items: center;
		padding-right: 10px;
	}

	.name {
		flex: 1;
		min-width: 0;
		height: 32px;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 10px;
		font-weight: 500;
		text-align: left;
		color: var(--muted-fg);
		transition: color 0.18s ease;
	}

	.name:hover,
	.open .name {
		color: var(--fg);
	}

	.text,
	.author {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* the page colour at the top left and the accent at the bottom right, like the cards' dots */
	.swatch {
		flex: none;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--page) 50%, var(--accent) 50%);
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.3);
	}

	/* the padding keeps the targets larger than the dots */
	.dots {
		display: flex;
		flex: none;
		margin-right: -4px;
	}

	.dots button {
		display: flex;
		padding: 5px 4px;
	}

	.dots [aria-pressed='true'] .swatch {
		outline: 1.5px solid var(--fg);
		outline-offset: 1.5px;
	}

	.detail {
		padding: 0 10px 10px;
	}

	.byline {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 13px;
	}

	.author {
		flex: 1;
		color: var(--muted-fg);
	}

	.author a:hover,
	.author a:focus-visible {
		color: var(--fg);
		text-decoration: underline;
	}

	.actions {
		display: flex;
		gap: 8px;
		margin-top: 10px;
	}

	.actions :global(.btn) {
		flex: 1;
		height: 32px;
		padding: 0 14px;
		font-size: 13px;
	}

	.shot {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 1754 / 1094;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		overflow: hidden;
		cursor: default;
	}

	.layer {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	.layer.on {
		z-index: 1;
		opacity: 1;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.below {
		display: none;
	}

	/* only a fine pointer on a wide screen gets the preview */
	@media (hover: hover) and (pointer: fine) and (min-width: 900px) {
		.shot {
			cursor: zoom-in;
		}
	}

	/* the names become one scrolling row and the details move under the screenshot */
	@media (max-width: 900px) {
		.showcase {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}

		ul {
			display: flex;
			gap: 4px;
			margin: 0 calc(var(--gutter) * -1);
			padding: 0 calc(var(--gutter) - 10px);
			overflow-x: auto;
			scrollbar-width: none;
		}

		li {
			flex: none;
		}

		.row {
			padding: 0;
		}

		.row .dots,
		.detail {
			display: none;
		}

		.name {
			height: 38px;
		}

		.below {
			display: block;
		}

		.below .dots {
			margin: 0 0 8px -4px;
		}

		.below .actions :global(.btn) {
			height: 38px;
		}
	}
</style>
