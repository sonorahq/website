<script lang="ts" generics="T extends string">
	import { press } from '$lib/mock/motion';
	import Icon from './Icon.svelte';

	/**
	 * The desktop's `TabBar`: small ghost buttons in one bordered pill, the chosen one filled.
	 * `blurred` is the bar floating over the settings pages, frosted and shadowed. The button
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

<div class="bar" class:blurred class:disabled role="tablist" aria-label={name}>
	{#each options as option (option.id)}
		<button
			type="button"
			role="tab"
			class="item"
			class:on={option.id === value}
			class:calm={calm === option.id}
			aria-selected={option.id === value}
			aria-label={option.label}
			title={named ? undefined : option.label}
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
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
		background: var(--m-secondary);
	}

	.bar.blurred {
		background: color-mix(in srgb, var(--m-popover) 20%, transparent);
		backdrop-filter: blur(8px);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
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
		border-radius: max(calc(var(--m-radius) - 3.5px), 0px);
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

	.item.on,
	.item.on:hover:not(:disabled) {
		background: var(--m-secondary-active);
	}

	.item:disabled {
		cursor: default;
	}
</style>
