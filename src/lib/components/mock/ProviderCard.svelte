<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	/**
	 * A streaming or scrobbling service's card, as the desktop's `ProviderCard`: its mark, name
	 * and status over a fill, edged in the accent while `active`. A card with no account is a
	 * dashed outline whose mark and name stay faint until the pointer brightens them over 160 ms,
	 * and `offer` names what a click on it does, with `tools` before it. `trailing` stands at the
	 * end of a kept account.
	 */
	let {
		glyph,
		brand = '',
		name,
		status = '',
		active = false,
		stored = false,
		offer = '',
		onpress = undefined,
		tools = undefined,
		trailing = undefined
	}: {
		glyph: string;
		brand?: string;
		name: string;
		status?: string;
		active?: boolean;
		stored?: boolean;
		offer?: string;
		onpress?: () => void;
		/** Buttons of a card that offers to sign in, such as another way to do it. */
		tools?: Snippet;
		trailing?: Snippet;
	} = $props();
</script>

<!-- the card is a radio of the services while kept and a button while it offers a sign-in -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="card"
	class:active
	class:stored
	class:live={!!onpress}
	style:--brand={brand || 'var(--m-foreground)'}
	role={stored ? 'radio' : 'button'}
	aria-checked={stored ? active : undefined}
	aria-label={name}
	tabindex={onpress ? 0 : -1}
	onclick={() => onpress?.()}
	onkeydown={(event) =>
		event.key === 'Enter' && event.target === event.currentTarget && onpress?.()}
>
	{#if !stored}
		<svg class="dashes" aria-hidden="true"><rect x="0.5" y="0.5" /></svg>
	{/if}
	<span class="mark"><Icon name={glyph} size={24} /></span>
	<span class="text">
		<span class="name"><Runout text={name} /></span>
		{#if status}<span class="status"><Runout text={status} /></span>{/if}
	</span>
	{#if trailing && stored}
		<span class="end">{@render trailing()}</span>
	{:else if offer}
		<span class="end">{@render tools?.()}<span class="offer">{offer}</span></span>
	{/if}
</div>

<style>
	.card {
		position: relative;
		display: flex;
		min-height: 65px;
		align-items: center;
		gap: 10.5px;
		padding: 0 17.5px;
		border: 1px solid transparent;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: transparent;
		transition:
			background-color 160ms ease,
			border-color 160ms ease;
	}

	.card.live {
		cursor: pointer;
	}

	.card.stored {
		border-color: var(--m-border);
		background: var(--m-secondary);
	}

	.card.active {
		border-color: color-mix(in srgb, var(--m-primary) 55%, transparent);
		background: var(--m-secondary);
	}

	.card.live:not(.stored):hover {
		background: var(--m-secondary);
	}

	.card.live.stored:not(.active):hover {
		background: var(--m-muted);
	}

	/* long dashes over the transparent border, which a CSS dashed border draws too short */
	.dashes {
		position: absolute;
		inset: -1px;
		width: calc(100% + 2px);
		height: calc(100% + 2px);
		overflow: visible;
		pointer-events: none;
	}

	.dashes rect {
		width: calc(100% - 1px);
		height: calc(100% - 1px);
		fill: none;
		stroke: var(--m-border);
		stroke-width: 1;
		stroke-dasharray: 6 4;
		rx: var(--m-radius);
	}

	.mark {
		display: flex;
		flex: none;
		color: color-mix(in srgb, var(--m-muted-foreground) 45%, transparent);
		transition: color 160ms ease;
	}

	.stored .mark {
		color: var(--m-muted-foreground);
	}

	.active .mark,
	.card.live:hover .mark {
		color: var(--brand);
	}

	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
	}

	.name,
	.status {
		display: flex;
		min-width: 0;
		line-height: 1.25;
	}

	.name {
		font-weight: 500;
	}

	.card:not(.stored):not(.active) .name {
		color: var(--m-muted-foreground);
		transition: color 160ms ease;
	}

	.card.live:not(.stored):hover .name {
		color: var(--m-foreground);
	}

	.status {
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.active .status {
		color: var(--m-primary);
	}

	.offer {
		flex: none;
		font-size: 13px;
		color: var(--m-muted-foreground);
		transition: color 160ms ease;
	}

	.card.live:hover .offer {
		color: var(--m-foreground);
	}

	.end {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}
</style>
