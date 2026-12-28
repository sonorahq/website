<script lang="ts">
	import { ASPECT, drawGround } from '$lib/mock/ground';
	import { PRESS_SCALE_CARD, press } from '$lib/mock/motion';
	import { coverRadius } from '$lib/mock/settings.svelte';

	/** A name on the reeded glass light of its own, the desktop's `Plate` that a genre opens from. */
	let { name, width, onpress }: { name: string; width: number; onpress: () => void } = $props();

	/** How long the width has to rest before the ground is drawn anew for it. It stretches until then. */
	const REST = 160;

	const height = $derived(width / ASPECT);

	let canvas = $state<HTMLCanvasElement>();
	let drawn = $state(false);

	$effect(() => {
		const [node, wide, tall, title] = [canvas, width, height, name];
		if (!node || wide <= 0) return;
		const draw = () => {
			node.width = Math.round(wide * devicePixelRatio);
			node.height = Math.round(tall * devicePixelRatio);
			drawGround(node, title);
			drawn = true;
		};
		const wait = setTimeout(draw, node.dataset.drawn ? REST : 0);
		node.dataset.drawn = 'true';
		return () => clearTimeout(wait);
	});
</script>

<button
	type="button"
	class:drawn
	style:width="{width}px"
	style:height="{height}px"
	style:--round="calc({coverRadius(width)}px * var(--m-smooth, 1))"
	style:--unit="{height / 112}px"
	use:press={{ depth: PRESS_SCALE_CARD }}
	onclick={onpress}
>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	<span class="rim"></span>
	<span class="name">{name}</span>
</button>

<style>
	button {
		position: relative;
		flex: none;
		padding: 0;
		border: 0;
		border-radius: var(--round);
		corner-shape: var(--m-corner, round);
		background: var(--m-secondary);
		color: var(--m-foreground);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	/* the ground covers the fill, whose colour would show round the corners */
	.drawn {
		background: none;
		color: rgb(255 255 255 / 0.96);
	}

	canvas,
	.rim {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		corner-shape: inherit;
	}

	canvas {
		opacity: 0;
		transition: opacity 250ms var(--m-ease-out-quad);
	}

	.drawn canvas {
		opacity: 1;
	}

	.rim {
		box-shadow: inset 0 0 0 1px var(--m-cover-outline);
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	button:hover .rim {
		background: rgb(255 255 255 / 0.08);
		transition-duration: 0s;
	}

	.name {
		position: absolute;
		right: calc(var(--unit) * 14);
		bottom: calc(var(--unit) * 11);
		left: calc(var(--unit) * 14);
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		font-size: 16.1px;
		font-weight: 600;
		line-height: calc(20 / 15);
	}
</style>
