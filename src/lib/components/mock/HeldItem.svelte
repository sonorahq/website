<script lang="ts">
	import type { Action } from 'svelte/action';
	import { arrange } from '$lib/mock/arrange.svelte';
	import Icon from './Icon.svelte';

	/**
	 * The item the visitor carries over the window on the Customize panels page. It turns into what
	 * it would be in the slot it is held over, and into a small card anywhere else.
	 */
	const flying = $derived(arrange.flying);
	const pose = $derived(arrange.pose);
	const solid = $derived(Math.min(Math.max(pose?.solid ?? 0, 0), 1) * 100);

	/** Lays the item over the whole window, which the page it is drawn in would cut off. */
	const over: Action<HTMLElement> = (node) => {
		node.closest('.app')?.append(node);
		return { destroy: () => node.remove() };
	};
</script>

{#if flying && pose}
	<div class="shield" class:holding={!!arrange.held} use:over aria-hidden="true">
		<div
			class="card"
			style:width="{pose.width}px"
			style:height="{pose.height}px"
			style:translate="{pose.x - pose.width / 2}px {pose.y - pose.height / 2}px"
			style:--solid="{solid}%"
		>
			<span class="icon" style:left="calc({(1 - pose.named) * 50}% + {pose.named * 20}px)">
				<Icon name={flying.icon} size={16 + (solid / 100) * 4} />
			</span>
			{#if pose.named > 0.05}
				<span class="label" style:opacity={pose.named}>{flying.label}</span>
			{/if}
		</div>
	</div>
{/if}

<style>
	.shield {
		position: absolute;
		inset: 0;
		z-index: 50;
		overflow: hidden;
		pointer-events: none;
	}

	.shield.holding {
		pointer-events: auto;
		cursor: grabbing;
	}

	/* a hovered button over the bars, which gains the ground and the edge of a card away from them */
	.card {
		position: absolute;
		top: 0;
		left: 0;
		box-sizing: border-box;
		border: 1px solid color-mix(in srgb, var(--m-border) var(--solid), transparent);
		border-radius: calc(var(--m-radius) * 2 * var(--m-smooth, 1));
		corner-shape: var(--m-corner);
		background:
			linear-gradient(var(--m-secondary-hover), var(--m-secondary-hover)),
			color-mix(in srgb, var(--m-background) var(--solid), transparent);
		color: var(--m-foreground);
		box-shadow:
			0 10px 15px -3px rgb(0 0 0 / calc(var(--solid) * 0.1)),
			0 4px 6px -4px rgb(0 0 0 / calc(var(--solid) * 0.1));
		overflow: hidden;
		white-space: nowrap;
	}

	.icon {
		position: absolute;
		top: 50%;
		display: flex;
		translate: -50% -50%;
	}

	.label {
		position: absolute;
		top: 50%;
		left: 36.75px;
		white-space: nowrap;
		translate: 0 -50%;
	}
</style>
