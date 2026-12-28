<script lang="ts">
	import type { Snippet } from 'svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { press } from '$lib/mock/motion';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	/**
	 * The desktop's `Picker`: a small filled button naming the current choice, with a chevron,
	 * that opens the shared menu under its right edge (`start` lines it up on the left). A
	 * `sticky` picker keeps its menu open so several of `chosen` can be flipped in a row, and
	 * its button names the choice rather than a value.
	 */
	let {
		value = '',
		options = [],
		width = 190,
		start = false,
		sticky = false,
		chosen = undefined,
		disabled = false,
		name = '',
		wide = false,
		leading = undefined,
		onpick = undefined
	}: {
		value?: string;
		options?: string[];
		width?: number;
		start?: boolean;
		sticky?: boolean;
		/** The options ticked in a sticky menu. A plain picker ticks `value`. */
		chosen?: string[];
		disabled?: boolean;
		name?: string;
		/** Stretches the button across its slot with the chevron at the far end, as the equalizer's
		 *  sound picker stands. */
		wide?: boolean;
		leading?: Snippet;
		onpick?: (value: string) => void;
	} = $props();

	const owner = `picker-${Math.random().toString(36).slice(2)}`;
	const open = $derived(menu.owner === owner);

	function toggle(trigger: HTMLElement) {
		if (disabled) return;
		menu.from(
			trigger,
			owner,
			() => ({
				width,
				items: options.map((option) => ({
					id: option,
					label: option,
					selected: sticky ? (chosen ?? []).includes(option) : option === value,
					stays: sticky,
					onclick: () => onpick?.(option)
				}))
			}),
			{ align: start ? 'start' : 'end' }
		);
	}
</script>

<button
	type="button"
	class="picker"
	class:open
	class:wide
	aria-haspopup="menu"
	aria-expanded={open}
	aria-label={name || undefined}
	{disabled}
	use:press
	onclick={(event) => {
		event.stopPropagation();
		toggle(event.currentTarget);
	}}
>
	{#if leading}{@render leading()}{/if}
	<span class="label"><Runout text={value} /></span>
	<Icon name="chevron-down" size={16} />
</button>

<style>
	.picker {
		display: inline-flex;
		flex: none;
		min-width: 0;
		align-items: center;
		gap: 4px;
		height: 26px;
		padding: 0 9px;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-rest);
		color: var(--m-foreground);
		font: inherit;
		font-size: 13px;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.picker:hover:not(:disabled) {
		background: var(--m-control-hover);
		transition-duration: 0s;
	}

	.picker.open {
		background: var(--m-control-active);
	}

	.picker:disabled {
		background: var(--m-control-wide);
		color: color-mix(in srgb, var(--m-muted-foreground) 70%, transparent);
		cursor: default;
	}

	.picker.wide {
		width: 100%;
	}

	.label {
		display: flex;
		min-width: 0;
	}

	.wide .label {
		flex: 1;
	}
</style>
