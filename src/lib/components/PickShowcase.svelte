<script lang="ts">
	import { pickShot } from '$lib/data/pick-shots';
	import type { CommunityTheme, ThemeVariant } from '$lib/data/themes';
	import { githubProfile } from '$lib/theme-submitter';
	import type { Snippet } from 'svelte';
	import Glyph from './Glyph.svelte';
	import ThemeMiniature from './ThemeMiniature.svelte';

	/**
	 * The editors' picks as a list beside one large screenshot of the chosen theme. `meta` and
	 * `actions` get the theme they describe. Clicking the screenshot hands the variant it shows to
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

	function shown(pick: CommunityTheme): ThemeVariant {
		return pick.variants.find((variant) => variant.id === chosen[pick.id]) ?? pick.variants[0];
	}

	function choose(index: number) {
		wanted[index] = true;
		at = index;
	}
</script>

{#snippet detail(pick: CommunityTheme)}
	{@const profile = githubProfile(pick.github)}
	{@const credit = pick.authors.join(', ')}
	<div class="byline">
		<span class="author"
			>by {#if profile}<a href={profile}>{credit}</a>{:else}{credit}{/if}</span
		>
		{@render meta(pick)}
	</div>
	<div class="actions">
		{@render actions(pick)}
	</div>
{/snippet}

{#snippet dots(pick: CommunityTheme)}
	{#if pick.variants.length > 1}
		<div class="dots" role="group" aria-label="Variants">
			{#each pick.variants as variant (variant.id)}
				<button
					type="button"
					aria-label={variant.name}
					title={variant.name}
					aria-pressed={variant === shown(pick)}
					onclick={() => (chosen[pick.id] = variant.id)}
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
		<ul style:--at={at} style:--count={picks.length}>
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
						<div class="choice" inert={index !== at}>{@render dots(pick)}</div>
					</div>
					<div class="detail" inert={index !== at}>
						<div class="inner">{@render detail(pick)}</div>
					</div>
				</li>
			{/each}
		</ul>
	</div>

	<button
		type="button"
		class="shot"
		aria-label="Preview {theme.name} in Sonora"
		onclick={() => onpreview(theme, shown(theme).id)}
	>
		{#each picks as pick, index (pick.id)}
			{#if wanted[index]}
				{#each pick.variants as variant (variant.id)}
					{@const src = pickShot(pick, variant)}
					<span class="layer" class:on={index === at && variant === shown(pick)}>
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
		{@render dots(theme)}
		{@render detail(theme)}
	</div>
</section>

<style>
	/* the panel stretches to the screenshot's height and its rows share what is left */
	.showcase {
		--morph: 0.32s cubic-bezier(0.22, 0.61, 0.36, 1);
		display: grid;
		grid-template-columns: 280px minmax(0, 1fr);
		gap: 20px;
	}

	.side {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 8px;
		border: 1px solid var(--line);
		border-radius: var(--radius-lg);
	}

	h2 {
		display: flex;
		align-items: center;
		gap: 7px;
		padding: 6px 12px 10px;
		font-size: 13px;
		letter-spacing: -0.01em;
	}

	/* The open row is taller than the others by its details and by the pad above and below it. */
	ul {
		--pad: 8px;
		--detail: 82px;
		--extra: calc(var(--detail) + 2 * var(--pad));
		--row: calc((100% - var(--extra)) / var(--count));
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/*
	 * The highlight behind the open row. Its place follows from the row's number, and it moves with
	 * the same timing as the rows resize, so it stays on the row that is opening.
	 */
	ul::before {
		content: '';
		position: absolute;
		inset-inline: 0;
		top: calc(var(--row) * var(--at) + var(--pad) / 2);
		height: calc(var(--row) + var(--extra) - var(--pad));
		border-radius: 8px;
		background: var(--secondary);
		transition: top var(--morph);
	}

	li {
		position: relative;
		flex: 1 0 auto;
		display: flex;
		flex-direction: column;
		padding: 0 12px;
		transition: padding var(--morph);
	}

	li.open {
		padding-block: var(--pad);
	}

	.row {
		position: relative;
		flex: 1 0 29px;
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.name {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0;
		font-weight: 500;
		text-align: left;
		color: var(--muted-fg);
		transition: color 0.18s ease;
	}

	/* the whole row answers to a click, the padding beside the name included */
	.name::after {
		content: '';
		position: absolute;
		inset: 0 -12px;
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

	.choice {
		position: relative;
		flex: none;
		opacity: 0;
		translate: 8px 0;
		pointer-events: none;
		transition:
			opacity 0.15s ease,
			translate var(--morph);
	}

	.open .choice {
		opacity: 1;
		translate: 0 0;
		pointer-events: auto;
		transition:
			opacity 0.25s ease 0.07s,
			translate var(--morph);
	}

	/* the padding keeps the targets larger than the dots */
	.dots {
		display: flex;
		margin: -5px -4px;
	}

	.dots button {
		display: flex;
		padding: 5px 4px;
	}

	.dots .swatch {
		outline: 1.5px solid transparent;
		outline-offset: 0;
		transition:
			outline-color 0.18s ease,
			outline-offset 0.18s ease;
	}

	.dots [aria-pressed='true'] .swatch {
		outline-color: var(--fg);
		outline-offset: 1.5px;
	}

	.detail {
		flex: none;
		height: 0;
		overflow: hidden;
		opacity: 0;
		transition:
			height var(--morph),
			opacity 0.15s ease;
	}

	.open .detail {
		height: var(--detail);
		opacity: 1;
		transition:
			height var(--morph),
			opacity 0.25s ease 0.07s;
	}

	.inner {
		padding-top: 4px;
	}

	.byline {
		height: 20px;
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
		margin-top: 12px;
	}

	.actions :global(.btn) {
		flex: 1;
		height: 34px;
		padding: 0 10px;
		font-size: 13px;
	}

	.shot {
		position: relative;
		align-self: start;
		display: block;
		width: 100%;
		aspect-ratio: 1754 / 1094;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		overflow: hidden;
		cursor: default;
	}

	/* the new screenshot fades in over the old one, which stays until it is covered */
	.layer {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0s 0.3s;
	}

	.layer.on {
		z-index: 1;
		opacity: 1;
		transition: opacity 0.3s ease;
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
	@media (max-width: 1180px) {
		.showcase {
			grid-template-columns: minmax(0, 1fr);
			gap: 16px;
		}

		.side {
			padding: 0;
			border: 0;
		}

		h2 {
			padding: 0 0 12px;
		}

		ul {
			flex-direction: row;
			gap: 4px;
			margin: 0 calc(var(--gutter) * -1);
			padding: 0 var(--gutter);
			overflow-x: auto;
			scrollbar-width: none;
		}

		ul::before,
		.choice,
		.detail {
			display: none;
		}

		li,
		li.open {
			flex: none;
			padding: 0 12px;
			border-radius: 8px;
			transition: background-color 0.25s ease;
		}

		li.open {
			background: var(--secondary);
		}

		.row {
			flex-basis: 36px;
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

	/* there is room for the details in one line */
	@media (min-width: 640px) and (max-width: 1180px) {
		.below {
			display: flex;
			align-items: center;
			gap: 20px;
		}

		.below .dots {
			order: 1;
			margin: 0;
		}

		.below .byline {
			flex: 1;
			min-width: 0;
		}

		.below .author {
			flex: 0 1 auto;
		}

		.below .actions {
			order: 2;
			margin: 0;
		}

		.below .actions :global(.btn) {
			padding: 0 20px;
		}
	}
</style>
