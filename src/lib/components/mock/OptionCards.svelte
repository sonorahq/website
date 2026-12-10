<script lang="ts" generics="T extends { id: string; label: string; detail?: string }">
	import type { Snippet } from 'svelte';
	import OptionCard from './OptionCard.svelte';

	/**
	 * Option cards in the desktop's settings `grid`: `columns` across, 12 px apart, each filling
	 * its column. `disabled` and `tooltip` say which cards cannot be chosen and why.
	 */
	let {
		options,
		chosen,
		onpick,
		thumb,
		height = 78,
		columns = 4,
		disabled = () => false,
		tooltip = () => ''
	}: {
		options: T[];
		chosen: (option: T) => boolean;
		onpick: (option: T) => void;
		thumb: Snippet<[T]>;
		height?: number;
		columns?: number;
		disabled?: (option: T) => boolean;
		tooltip?: (option: T) => string;
	} = $props();
</script>

<div class="cards" role="radiogroup" style:--columns={columns}>
	{#each options as option (option.id)}
		<OptionCard
			label={option.label}
			detail={option.detail}
			{height}
			selected={chosen(option)}
			disabled={disabled(option)}
			tooltip={tooltip(option)}
			onpick={() => onpick(option)}
		>
			{#snippet thumb()}{@render thumbOf(option)}{/snippet}
		</OptionCard>
	{/each}
</div>

{#snippet thumbOf(option: T)}{@render thumb(option)}{/snippet}

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 10.5px;
	}
</style>
