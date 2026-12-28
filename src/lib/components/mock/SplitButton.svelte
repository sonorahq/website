<script lang="ts">
	import type { TransitionConfig } from 'svelte/transition';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { press, sampler, springs, still } from '$lib/mock/motion';
	import Control from './Control.svelte';

	/**
	 * The desktop's `SplitButton`: an action with a chevron past a hairline that opens a menu of the
	 * other ways to do it. A press shrinks both halves as one. Without a `sheet` it is the plain
	 * action, and the chevron folds in and out as the sheet comes and goes.
	 */
	let {
		label = '',
		icon = '',
		small = false,
		name,
		sheet = undefined,
		onclick = undefined
	}: {
		label?: string;
		icon?: string;
		small?: boolean;
		/** What the chevron is called in its tooltip and for screen readers. */
		name: string;
		/** Builds the menu the chevron opens. */
		sheet?: () => Sheet;
		onclick?: (event: MouseEvent) => void;
	} = $props();

	const owner = $props.id();
	const open = $derived(menu.owner === owner);
	let capsule = $state<HTMLElement>();

	function toggle() {
		if (!capsule || !sheet) return;
		const window = capsule.closest('.app')?.getBoundingClientRect();
		const box = capsule.getBoundingClientRect();
		const past = !!window && box.left + box.width / 2 > window.left + window.width / 2;
		menu.from(capsule, owner, sheet, { align: past ? 'end' : 'start' });
	}

	/** Folds the chevron out of the action's end on the spring a button resizes on. */
	function fold(node: HTMLElement): TransitionConfig {
		if (still()) return { duration: 0 };
		const width = node.offsetWidth;
		const { duration, at } = sampler(springs.resize);
		return {
			duration,
			easing: at,
			css: (t) => `width: ${t * width}px; opacity: ${t}; overflow: clip`
		};
	}
</script>

<div
	class="capsule"
	bind:this={capsule}
	role={sheet ? 'group' : undefined}
	aria-label={sheet ? label : undefined}
	use:press
>
	<Control
		{label}
		{icon}
		variant="secondary"
		{small}
		seam={sheet ? 'right' : undefined}
		held
		{onclick}
	/>
	{#if sheet}
		<span class="tail" transition:fold>
			<Control
				icon="chevron-down"
				title={name}
				variant="secondary"
				{small}
				selected={open}
				expanded={open}
				seam="left"
				held
				onclick={toggle}
			/>
		</span>
	{/if}
</div>

<style>
	.capsule {
		display: inline-flex;
		flex: none;
	}

	/* the page shows through the gap and draws the line between the halves */
	.tail {
		display: flex;
		flex: none;
		justify-content: flex-end;
		padding-left: 1px;
	}
</style>
