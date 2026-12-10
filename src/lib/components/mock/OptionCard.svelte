<script lang="ts">
	import type { Snippet } from 'svelte';
	import { press } from '$lib/mock/motion';
	import Icon from './Icon.svelte';

	/**
	 * One option of a visual choice, as the desktop's `OptionCard`: a thumbnail that shows the
	 * option, its name under it, and a ring around the chosen one. A card that can be chosen
	 * brightens its edge, fill and name under the pointer over 140 ms. A disabled card sits under
	 * a veil of the page colour. `variants` puts a chevron after the name, which then opens
	 * `onvariants` instead of choosing the card, and `ondelete` a trash button in its corner.
	 */
	let {
		label = '',
		detail = '',
		height = 78,
		width = undefined,
		selected = false,
		disabled = false,
		dashed = false,
		tooltip = '',
		variants = false,
		thumb,
		onpick = undefined,
		onvariants = undefined,
		ondelete = undefined
	}: {
		label?: string;
		detail?: string;
		height?: number;
		width?: number;
		selected?: boolean;
		disabled?: boolean;
		dashed?: boolean;
		tooltip?: string;
		variants?: boolean;
		thumb?: Snippet;
		onpick?: () => void;
		onvariants?: (trigger: HTMLElement) => void;
		ondelete?: () => void;
	} = $props();

	const live = $derived(!disabled && !!onpick);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="card"
	class:selected
	class:disabled
	class:live
	style:width={width ? `${width}px` : undefined}
	role={dashed ? 'button' : 'radio'}
	aria-checked={dashed ? undefined : selected}
	aria-label={label || tooltip}
	aria-disabled={disabled}
	title={tooltip || undefined}
	tabindex={live ? 0 : -1}
	onclick={() => live && onpick?.()}
	onkeydown={(event) => live && (event.key === 'Enter' || event.key === ' ') && onpick?.()}
>
	<div class="frame" style:height="{height}px">
		<div class="thumb" class:dashed>{@render thumb?.()}</div>
		{#if disabled}<div class="veil"></div>{/if}
		{#if selected}<div class="ring"></div>{/if}
		{#if ondelete}
			<button
				type="button"
				class="delete"
				title="Delete theme"
				aria-label="Delete theme"
				use:press
				onclick={(event) => {
					event.stopPropagation();
					ondelete?.();
				}}><Icon name="trash-2" size={16} /></button
			>
		{/if}
	</div>
	{#if label || detail}
		<div class="words">
			{#if label}
				{#if variants && !disabled}
					<button
						type="button"
						class="name"
						aria-label="{label} variants"
						onclick={(event) => {
							event.stopPropagation();
							onvariants?.(event.currentTarget);
						}}
					>
						<span>{label}</span><Icon name="chevron-down" size={12} />
					</button>
				{:else}
					<span class="name"
						><span>{label}</span>{#if variants}<Icon name="chevron-down" size={12} />{/if}</span
					>
				{/if}
			{/if}
			{#if detail}<span class="detail">{detail}</span>{/if}
		</div>
	{/if}
</div>

<style>
	.card {
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		outline: none;
	}

	.card.live {
		cursor: pointer;
	}

	.frame {
		position: relative;
		width: 100%;
	}

	.thumb {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
		background: color-mix(in srgb, var(--m-secondary) 45%, transparent);
		color: var(--m-foreground);
		transition:
			border-color 140ms ease,
			background-color 140ms ease;
	}

	.thumb.dashed {
		border-style: dashed;
	}

	.card.live:not(.selected):hover .thumb {
		border-color: var(--m-muted-foreground);
		background: var(--m-secondary-hover);
	}

	.veil {
		position: absolute;
		inset: 0;
		border-radius: var(--m-radius);
		background: color-mix(in srgb, var(--m-background) 55%, transparent);
	}

	.ring {
		position: absolute;
		inset: -4px;
		border: 2px solid var(--m-foreground);
		border-radius: calc(var(--m-radius) + 4px);
		pointer-events: none;
	}

	.disabled .ring {
		border-color: color-mix(in srgb, var(--m-foreground) 45%, transparent);
	}

	.delete {
		position: absolute;
		right: 4px;
		bottom: 4px;
		display: flex;
		height: 26px;
		align-items: center;
		padding: 0 8px;
		border: 0;
		border-radius: var(--m-radius);
		background: transparent;
		color: var(--m-foreground);
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.delete:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.words {
		display: flex;
		max-width: 100%;
		flex-direction: column;
		align-items: center;
		gap: 1.75px;
	}

	.disabled .words {
		opacity: 0.45;
	}

	.name {
		display: flex;
		max-width: 100%;
		align-items: center;
		gap: 3.5px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--m-muted-foreground);
		font: inherit;
		font-size: 13px;
		transition: color 140ms ease;
	}

	button.name {
		cursor: pointer;
	}

	.name span {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.card.live:hover .name,
	.selected .name {
		color: var(--m-foreground);
	}

	.selected .name {
		font-weight: 500;
	}

	.detail {
		max-width: 100%;
		overflow: hidden;
		font-size: 12px;
		color: var(--m-muted-foreground);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
