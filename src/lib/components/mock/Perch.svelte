<script lang="ts">
	import { fading } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';
	import Control from './Control.svelte';

	/** A small glass button floating over the foot of a scrolling panel, the desktop's `perched`. */
	let {
		title,
		bottom = 12,
		onclick
	}: {
		title: string;
		/** How far above the panel's foot it floats, in pixels. */
		bottom?: number;
		onclick: () => void;
	} = $props();
</script>

<div class="perch" style:bottom="{bottom}px" in:fading>
	<span class="glass" class:clear={settings.blur}>
		<Control icon="undo-2" {title} small perch="above" {onclick} />
	</span>
</div>

<style>
	.perch {
		position: absolute;
		right: 0;
		left: 0;
		z-index: 2;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	.glass {
		position: relative;
		display: flex;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-popover);
		pointer-events: auto;
	}

	.glass::after {
		content: '';
		position: absolute;
		inset: 0;
		border: 1px solid var(--m-border);
		border-radius: inherit;
		corner-shape: inherit;
		pointer-events: none;
	}

	.clear {
		background: color-mix(in srgb, var(--m-popover) 20%, transparent);
		backdrop-filter: blur(8px);
	}
</style>
