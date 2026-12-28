<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { TransitionConfig } from 'svelte/transition';
	import { entranceSpan, expoOut, rise, still } from '$lib/mock/motion';
	import Answers from './Answers.svelte';

	/**
	 * The desktop's dialog. The buttons in `actions` draw as its answers, tall and filled, whatever
	 * they ask for themselves. Escape dismisses it, as a click beside the panel does.
	 */

	let {
		title = '',
		detail = '',
		width = 385,
		ondismiss,
		body,
		actions
	}: {
		title?: string;
		detail?: string;
		/** How wide the panel stands, the desktop's cover width times 2.75 unless a dialog asks for more. */
		width?: number;
		ondismiss?: () => void;
		body?: Snippet;
		actions?: Snippet;
	} = $props();

	/**
	 * Lifts a dialog that a page opens out of the page, so it covers the whole window. Svelte looks
	 * for it where it mounted it, so it has to be taken away here.
	 */
	function hoist(node: HTMLElement) {
		const app = node.closest<HTMLElement>('.app');
		if (app && node.parentElement !== app) app.append(node);
		return { destroy: () => node.remove() };
	}

	/**
	 * The scrim comes on at once and fades where it stands on the way out, apart from the panel,
	 * which shrinks as it fades and would bare the window's edges if the scrim shrank with it.
	 */
	function linger(_node: Element): TransitionConfig {
		if (still()) return { duration: 0 };
		return { duration: entranceSpan(), easing: expoOut, css: (t) => `opacity: ${t}` };
	}
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && ondismiss?.()} />

<div class="frame" use:hoist>
	<button type="button" class="shield" aria-label="Dismiss" onclick={() => ondismiss?.()} out:linger
	></button>
	<div class="panel" role="dialog" aria-label={title} style:width="{width}px" in:rise out:rise>
		<div class="head">
			<span class="title">{title}</span>
			{#if detail}<span class="detail">{detail}</span>{/if}
		</div>
		{#if body}
			<div class="body" class:tail={!!actions}>{@render body()}</div>
		{/if}
		{#if actions}
			<div class="actions"><Answers>{@render actions()}</Answers></div>
		{/if}
	</div>
</div>

<style>
	/* the window is the dialog's frame, and the panel centres in the room under the title bar */
	.frame {
		position: absolute;
		inset: 0;
		/* over a page's floating header, under the menus a dialog may open */
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 60px 24px 24px;
		pointer-events: none;
	}

	.shield {
		position: absolute;
		inset: 0;
		border: 0;
		padding: 0;
		background: var(--m-overlay);
		cursor: default;
		pointer-events: auto;
	}

	.panel {
		position: relative;
		display: flex;
		max-width: 100%;
		max-height: 100%;
		flex-direction: column;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round-dialog);
		corner-shape: var(--m-corner);
		background: var(--m-popover);
		box-shadow:
			0 10px 15px -3px rgb(0 0 0 / 0.1),
			0 4px 6px -4px rgb(0 0 0 / 0.1);
		overflow: hidden;
		pointer-events: auto;
	}

	.head {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 5.25px;
		padding: 24px 24px 0;
	}

	.title {
		font-size: 16px;
		font-weight: 600;
		line-height: 16px;
	}

	.detail {
		color: var(--m-muted-foreground);
	}

	/* with no action row under it the body carries the panel's bottom inset itself */
	.body {
		display: flex;
		flex: 1;
		min-height: 0;
		flex-direction: column;
		gap: 16px;
		padding: 24px;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: color-mix(in srgb, var(--m-muted-foreground) 45%, transparent) transparent;
		color: var(--m-muted-foreground);
	}

	.body.tail {
		padding-bottom: 8px;
	}

	.actions {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: flex-end;
		gap: 7px;
		padding: 16px 24px 24px;
	}
</style>
