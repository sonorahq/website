<script lang="ts" generics="T extends string">
	import { press } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';
	import { tip } from '$lib/mock/tip';
	import Icon from './Icon.svelte';

	/**
	 * The desktop's `TabBar`: small ghost buttons in one pill of the quiet control grey, the chosen
	 * one filled.
	 * `blurred` is a bar that floats over a page, frosted and shadowed. The button
	 * clicked last keeps its hover fill off until the pointer leaves it, so the change of
	 * selection never flashes.
	 */
	let {
		options,
		value,
		onpick,
		name = '',
		blurred = false,
		disabled = false,
		named = true
	}: {
		options: { id: T; label: string; icon?: string }[];
		value: T | null;
		onpick: (id: T) => void;
		name?: string;
		blurred?: boolean;
		disabled?: boolean;
		/** Whether the buttons show their labels, or only their icons with the label as a tooltip. */
		named?: boolean;
	} = $props();

	let calm = $state<T | null>(null);
</script>

<div
	class="bar"
	class:blurred
	class:clear={blurred && settings.blur}
	class:disabled
	role="tablist"
	aria-label={name}
>
	{#each options as option (option.id)}
		<button
			type="button"
			role="tab"
			class="item"
			class:on={option.id === value}
			class:quiet={!named && !!option.icon && option.id !== value}
			class:calm={calm === option.id}
			aria-selected={option.id === value}
			aria-label={option.label}
			use:tip={named ? undefined : option.label}
			{disabled}
			use:press
			onpointerleave={() => calm === option.id && (calm = null)}
			onclick={() => {
				calm = option.id;
				onpick(option.id);
			}}
		>
			{#if option.icon}<Icon name={option.icon} size={16} />{/if}
			{#if named || !option.icon}<span>{option.label}</span>{/if}
		</button>
	{/each}
</div>

<style>
	.bar {
		display: flex;
		flex: none;
		max-width: 100%;
		align-items: center;
		gap: 3.5px;
		padding: 3.5px;
		border: 1px solid transparent;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		background-clip: border-box;
	}

	.bar.blurred {
		border-color: var(--m-border);
		background: var(--m-popover);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
	}

	.bar.clear {
		background: color-mix(in srgb, var(--m-popover) 20%, transparent);
		backdrop-filter: blur(8px);
	}

	.bar.disabled {
		opacity: 0.4;
	}

	.item {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 4px;
		height: 26px;
		padding: 0 8px;
		border: 0;
		/* the bar's own corners less its padding and edge */
		border-radius: calc(max(var(--m-radius) - 4.5px, 0px) + max(0px, var(--m-radius) - 9px) * 999);
		background: transparent;
		color: var(--m-foreground);
		font: inherit;
		font-size: 13px;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.item:hover:not(.calm):not(:disabled) {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	/* a bar of bare icons mutes the ones not chosen */
	.item.quiet {
		color: var(--m-muted-foreground);
	}

	.item.on,
	.item.on:hover:not(:disabled) {
		background: var(--m-secondary-active);
	}

	/* on the flat bar the chosen button takes the quiet grey a second time */
	.bar:not(.blurred) .item.on,
	.bar:not(.blurred) .item.on:hover:not(:disabled) {
		background: var(--m-control-wide);
	}

	.item:disabled {
		cursor: default;
	}
</style>
