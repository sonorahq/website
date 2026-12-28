<script lang="ts">
	import type { TransitionConfig } from 'svelte/transition';
	import { sampler, springs, still } from '$lib/mock/motion';
	import { toasts } from '$lib/mock/toasts.svelte';
	import Control from './Control.svelte';
	import Icon from './Icon.svelte';

	/** The pile of notes over the player bar, the newest in front of those before it. */
	let {
		foot
	}: {
		/** How tall the player bar stands. */
		foot: number;
	} = $props();

	/** How far each older note peeks out over the one before it, and how much smaller it stands. */
	const PEEK = 10;
	const SHRINK = 0.05;

	const pile = $derived(toasts.list.toReversed());

	/** A note coming up from the player bar and going back down into it. */
	function lift(_node: Element): TransitionConfig {
		if (still()) return { duration: 0 };
		const made = sampler(springs.flight);
		return {
			duration: made.duration,
			easing: made.at,
			css: (t, u) => `opacity: ${t}; transform: translateY(${u * 60}px)`
		};
	}
</script>

<div
	class="pile"
	style:bottom="{foot + 14}px"
	role="status"
	onpointerenter={() => toasts.hold(true)}
	onpointerleave={() => toasts.hold(false)}
>
	{#each pile as toast, depth (toast.id)}
		{@const [before, after = ''] = toast.message.split('{name}')}
		<div
			class="place"
			style:z-index={10 - depth}
			style:translate="0 {-depth * PEEK}px"
			style:scale={1 - depth * SHRINK}
		>
			<div class="toast" transition:lift|global inert={depth > 0}>
				<Icon name="circle-check" />
				<p>
					{before}{#if toast.name}<b>{toast.name}</b>{/if}{after}
				</p>
				{#if toast.undo}
					<Control
						small
						variant="secondary"
						label="Undo"
						onclick={() => {
							toast.undo?.();
							toasts.dismiss(toast.id);
						}}
					/>
				{/if}
				<Control small icon="x" title="Dismiss" onclick={() => toasts.dismiss(toast.id)} />
			</div>
		</div>
	{/each}
</div>

<style>
	.pile {
		position: absolute;
		left: 50%;
		z-index: 30;
		width: 364px;
		translate: -50%;
	}

	.place {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		transform-origin: bottom;
		transition:
			translate var(--m-spring-reorder-span) var(--m-spring-reorder),
			scale var(--m-spring-reorder-span) var(--m-spring-reorder);
	}

	.toast {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		gap: 10.5px;
		padding: 16px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round-dialog);
		corner-shape: var(--m-corner);
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		box-shadow:
			0 10px 15px -3px rgb(0 0 0 / 0.1),
			0 4px 6px -4px rgb(0 0 0 / 0.1);
		font-size: 13px;
		line-height: 1.25;
	}

	.toast > :global(svg) {
		color: var(--m-status-success);
	}

	p {
		flex: 1;
		min-width: 0;
		margin: 0;
		color: color-mix(in srgb, var(--m-popover-foreground) 20%, var(--m-muted-foreground));
	}

	b {
		font-weight: 600;
		color: var(--m-popover-foreground);
	}

	/* the cross stays out of the card's height, as its line does on the desktop */
	.toast > :global(button) {
		margin-block: -4px;
	}
</style>
