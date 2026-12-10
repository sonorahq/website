<script lang="ts">
	import type { Action } from 'svelte/action';
	import { menu } from '$lib/mock/menu.svelte';
	import { rise } from '$lib/mock/motion';
	import MenuPanel from './MenuPanel.svelte';

	let { width: room, height: tall }: { width: number; height: number } = $props();

	const MARGIN = 8;
	const GAP = 4;
	/** The title bar's height. The shield starts under it, so its buttons still take a click. */
	const CHROME = 36;

	type Open = NonNullable<typeof menu.open>;

	const open = $derived(menu.open);
	/** Each showing of a menu is a block of its own, so the one before it fades out where it stood. */
	const shown = $derived(open ? [open] : []);

	/**
	 * Stands a menu where it opened, kept inside the window and flipped over its trigger when it
	 * does not fit under it. It measures the panel itself and places it again when it changes size.
	 */
	const perch: Action<HTMLElement, Open> = (node, at) => {
		const place = () => {
			const width = node.offsetWidth;
			const height = node.offsetHeight;
			// a menu opened at a point stands a nudge right of it and below it, the desktop's `NUDGE`
			let left = at.align === 'end' ? at.x - width : at.x + (at.span ? 0 : GAP);
			left = Math.min(Math.max(left, MARGIN), room - width - MARGIN);
			const below = at.above ? at.y - GAP - height : at.y + GAP;
			const flipped = at.above ? at.y + at.span + GAP : at.y - at.span - GAP - height;
			let top = below;
			if (!at.above && below + height > tall - MARGIN && at.span) top = flipped;
			if (at.above && below < MARGIN && at.span) top = flipped;
			top = Math.min(Math.max(top, MARGIN), tall - height - MARGIN);
			node.style.left = `${left}px`;
			node.style.top = `${top}px`;
			node.style.setProperty('--room', `${room - left - width}px`);
			node.classList.toggle('flip', left + width * 2 + 12 > room);
		};
		place();
		const watch = new ResizeObserver(place);
		watch.observe(node);
		return { destroy: () => watch.disconnect() };
	};

	function dismiss(event: Event) {
		event.preventDefault();
		menu.close();
	}

	/** A press anywhere outside the menu and its trigger closes it, the title bar's included. */
	function outside(event: PointerEvent) {
		const now = menu.open;
		if (!now) return;
		const target = event.target as Element | null;
		if (target?.closest('.anchor')) return;
		if (now.trigger && target && now.trigger.contains(target)) return;
		menu.close();
	}
</script>

<svelte:window
	onkeydown={(event) => event.key === 'Escape' && menu.close()}
	onpointerdowncapture={outside}
/>

{#if open}
	<div
		class="shield"
		role="presentation"
		style:top="{CHROME}px"
		onmousedown={dismiss}
		oncontextmenu={dismiss}
		onwheel={() => menu.close()}
	></div>
{/if}
{#each shown as current (current)}
	{@const sheet = current.build()}
	<div class="anchor" use:perch={current} in:rise out:rise>
		<MenuPanel
			items={sheet.items}
			tiles={sheet.tiles}
			width={sheet.width}
			least={sheet.least}
			footer={sheet.footer}
		/>
	</div>
{/each}

<style>
	.shield {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 40;
	}

	.anchor {
		position: absolute;
		z-index: 41;
	}
</style>
