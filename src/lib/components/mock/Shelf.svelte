<script lang="ts">
	import type { Snippet } from 'svelte';
	import { glide, goal } from '$lib/mock/glide';
	import Icon from './Icon.svelte';
	import Pager from './Pager.svelte';
	import Runout from './Runout.svelte';

	/**
	 * A titled run of equally wide slots that scrolls sideways a page at a time, the desktop's
	 * `Strip`. The scroller reaches past the content by the page inset on either side and fades its
	 * slots out across it. `Rail` and `Picks` fill it.
	 */
	let {
		title,
		slots,
		across,
		slot,
		gap,
		bleed = 0,
		width = $bindable(0),
		onmore = undefined,
		action = undefined,
		children
	}: {
		title: string;
		/** How many slots there are and how many of them a page shows. */
		slots: number;
		across: number;
		/** How wide a slot stands and the room between two. */
		slot: number;
		gap: number;
		/** How far a slot reaches past its column on either side. */
		bleed?: number;
		/** The width of the content the slots span. */
		width?: number;
		/** Makes the title a link to the page the shelf is the first row of. */
		onmore?: () => void;
		/** A control at the right of the title, before the pager. */
		action?: Snippet;
		children: Snippet;
	} = $props();

	const INSET = 24;
	/** How close to a page the shelf counts as standing on it. */
	const STEADY = 0.5;

	let scroller = $state<HTMLDivElement>();
	let offset = $state(0);
	let aim = $state(0);

	const side = $derived(INSET - bleed);
	const pages = $derived(Math.max(Math.ceil(slots / Math.max(across, 1)), 1));
	const row = $derived((slot + gap) * across);
	const reach = $derived(Math.max((slot + gap) * slots - gap - (width + bleed * 2), 0));
	/** The last page ends where the shelf does, so it may start less than a row after the one before. */
	const starts = $derived(Array.from({ length: pages }, (_, page) => Math.min(row * page, reach)));

	const at = $derived.by(() => {
		const last = pages - 1;
		if (last === 0 || offset >= reach) return last;
		const page = Math.min(Math.floor(Math.max(offset, 0) / row), last - 1);
		const [from, to] = [starts[page], starts[page + 1]];
		return page + Math.min(Math.max((offset - from) / (to - from), 0), 1);
	});
	const previous = $derived(starts.findLastIndex((start) => start < aim - STEADY));
	const next = $derived(starts.findIndex((start) => start > aim + STEADY));

	function turn(page: number) {
		if (!scroller) return;
		aim = starts[page];
		glide(scroller, 'x', aim);
	}

	$effect(() => {
		void reach;
		if (!scroller) return;
		offset = scroller.scrollLeft;
		aim = Math.min(goal(scroller, 'x'), reach);
	});
</script>

<section class="shelf" bind:clientWidth={width}>
	<div class="head">
		<div class="heading">
			{#if onmore}
				<button type="button" class="more" aria-label="Open {title}" onclick={onmore}>
					<h2><Runout text={title} /></h2>
					<span class="chevron"><Icon name="chevron-right" size={19} /></span>
				</button>
			{:else}
				<h2><Runout text={title} /></h2>
			{/if}
		</div>
		{#if action}<span class="action">{@render action()}</span>{/if}
		{#if slots > across}
			<div class="pages">
				<Pager
					{pages}
					{at}
					label={title}
					previous={previous < 0 ? null : previous}
					next={next < 0 ? null : next}
					onturn={turn}
				/>
			</div>
		{/if}
	</div>
	<div
		class="scroller"
		bind:this={scroller}
		style:margin-inline="{-INSET}px"
		style:--side="{side}px"
		onscroll={() => {
			if (!scroller) return;
			offset = scroller.scrollLeft;
			aim = goal(scroller, 'x');
		}}
	>
		<div class="row" style:gap="{gap}px">{@render children()}</div>
	</div>
</section>

<style>
	.shelf {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 10.5px;
		width: 100%;
		min-width: 0;
	}

	/* the title's line stands taller than the head and hangs out over its top, as the desktop's does */
	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 14px;
		height: 33.5px;
	}

	.heading,
	.more {
		display: flex;
		min-width: 0;
	}

	.heading {
		align-items: baseline;
		gap: 7px;
	}

	.more {
		align-items: center;
		gap: 3.5px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	h2 {
		min-width: 0;
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		line-height: 39px;
		letter-spacing: normal;
	}

	.chevron {
		position: relative;
		top: 2px;
		display: flex;
		flex: none;
		color: var(--m-muted-foreground);
	}

	.more:hover .chevron {
		color: var(--m-foreground);
	}

	.action {
		display: flex;
		flex: none;
		align-items: center;
		height: 39px;
		margin-left: auto;
	}

	.pages {
		display: flex;
		flex: none;
		align-items: center;
		height: 39px;
	}

	.scroller {
		margin-bottom: -4px;
		padding: 0 var(--side) 4px;
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;
		mask-image: linear-gradient(
			90deg,
			transparent,
			#000 var(--side),
			#000 calc(100% - var(--side)),
			transparent
		);
	}

	.scroller::-webkit-scrollbar {
		display: none;
	}

	.row {
		display: flex;
		width: max-content;
	}
</style>
