<script module lang="ts">
	import { pace, still } from '$lib/mock/motion';

	/** How far apart the end of a line and its own beginning behind it are. */
	const GAP = 44;
	/** How many pixels a line runs in a second at the usual pace. */
	const SPEED = 30;
	/** How long the lines that run on their own rest before each run, in milliseconds. */
	const REST = 3000;
	/** How long the pointer rests on a line before the line runs. */
	const POINTED = 600;
	/** The spring that takes a line back to its beginning, in seconds. */
	const BACK = 0.25;
	/** The least width a cut edge fades over. */
	const FADE = 20;
	/** How far a line may measure past its room and still count as fitting. */
	const SLACK = 1;
	/** How close to its beginning a line going back counts as there. */
	const LANDED = 0.05;

	/** One line that runs on its own, as the others see it. */
	type Runner = { run: () => void; back: () => void; busy: () => boolean };

	/**
	 * The lines that run on their own. They start at the same moment and rest until the last of them
	 * is back at its beginning, so a title and the artists under it move together.
	 */
	const company = {
		lines: new Set<Runner>(),
		timer: 0,
		join(line: Runner) {
			clearTimeout(this.timer);
			this.timer = 0;
			for (const other of this.lines) other.back();
			this.lines.add(line);
			this.rest();
		},
		leave(line: Runner) {
			this.lines.delete(line);
			if (this.lines.size) this.rest();
			else {
				clearTimeout(this.timer);
				this.timer = 0;
			}
		},
		rest() {
			if (this.timer || [...this.lines].some((line) => line.busy())) return;
			this.timer = window.setTimeout(() => {
				this.timer = 0;
				for (const line of this.lines) line.run();
			}, REST);
		}
	};
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { tip } from '$lib/mock/tip';

	/**
	 * One line of text, the desktop's `ClippedText`. A line without room for its end fades out at the
	 * edge and runs past once while the pointer rests on it, or again and again with `marquee`. Under
	 * reduced motion it stays still and shows its whole text as a tooltip.
	 */
	let {
		text,
		marquee = false,
		children = undefined
	}: {
		text: string;
		/** Runs the line on its own, for the few lines that stand alone. */
		marquee?: boolean;
		/** Draws the line in place of its plain text, which `text` still names. It is drawn a second time behind the line as it runs. */
		children?: Snippet;
	} = $props();

	let element = $state<HTMLSpanElement>();
	let line = $state<HTMLSpanElement>();
	let room = $state(0);
	let width = $state(0);
	let tall = $state(0);
	/** Whether the copy that follows the line is drawn, which it is only on the move. */
	let moving = $state(false);
	/** How far the line is along the way to its next beginning. */
	let way = $state(0);

	const cut = $derived(width > room + SLACK);
	const quiet = $derived((void settings.motion, still()));
	const soft = $derived(Math.min(Math.max(FADE, tall), room / 2));
	const lead = $derived(soft * Math.min(Math.max(Math.min(way, width + GAP - way) / FADE, 0), 1));

	let frame = 0;
	let timer = 0;
	let homeward = false;

	function rest() {
		cancelAnimationFrame(frame);
		frame = 0;
		way = 0;
		moving = false;
		homeward = false;
		if (marquee) company.rest();
	}

	function run() {
		if (!cut || quiet || moving) return;
		moving = true;
		let last = performance.now();
		const step = (now: number) => {
			way += (Math.min(now - last, 64) / 1000) * (SPEED / pace());
			last = now;
			if (way >= width + GAP || !sight.seen) rest();
			else frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
	}

	/** Takes a line on the move back to its beginning, however far along it is. */
	function back() {
		clearTimeout(timer);
		if (!moving || homeward) return;
		cancelAnimationFrame(frame);
		homeward = true;
		const from = way;
		const start = performance.now();
		const omega = (2 * Math.PI) / (BACK * pace());
		const step = (now: number) => {
			const t = (now - start) / 1000;
			way = from * (1 + omega * t) * Math.exp(-omega * t);
			if (way <= LANDED) rest();
			else frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
	}

	function measure() {
		if (!element || !line) return;
		room = element.clientWidth;
		width = line.offsetWidth;
		tall = line.offsetHeight;
	}

	$effect(() => {
		if (!element || !line) return;
		const watch = new ResizeObserver(measure);
		watch.observe(element);
		watch.observe(line);
		measure();
		return () => watch.disconnect();
	});

	$effect(() => {
		void text;
		return () => {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
			frame = 0;
			way = 0;
			moving = false;
			homeward = false;
		};
	});

	$effect(() => {
		if (!marquee || !cut || quiet || !sight.seen) return;
		void text;
		const runner: Runner = { run, back, busy: () => moving };
		company.join(runner);
		return () => company.leave(runner);
	});
</script>

<span
	class="runout"
	class:cut
	bind:this={element}
	use:tip={cut && quiet ? text : undefined}
	style:--lead="{lead}px"
	style:--tail="{soft}px"
	role="presentation"
	onpointerenter={() => {
		if (marquee || !cut || quiet) return;
		clearTimeout(timer);
		timer = window.setTimeout(run, POINTED);
	}}
	onpointerleave={() => {
		if (!marquee) back();
	}}
>
	<span class="strip" style:translate={way ? `${-way}px` : undefined}>
		<span class="line" bind:this={line}
			>{#if children}{@render children()}{:else}{text}{/if}</span
		>
		{#if moving}
			<span class="copy" style:left="{width + GAP}px" aria-hidden="true"
				>{#if children}{@render children()}{:else}{text}{/if}</span
			>
		{/if}
	</span>
</span>

<style>
	.runout {
		display: block;
		flex: 0 1 auto;
		min-width: 0;
		max-width: 100%;
		/* room for the letters that reach out of a tight line, which the clip would cut */
		margin-block: -4px;
		padding-block: 4px;
		overflow: hidden;
		white-space: nowrap;
	}

	.cut {
		mask-image: linear-gradient(
			90deg,
			transparent,
			#000 var(--lead),
			#000 calc(100% - var(--tail)),
			transparent
		);
	}

	.strip {
		position: relative;
		display: block;
		width: max-content;
	}

	.line {
		display: block;
		width: max-content;
	}

	.copy {
		position: absolute;
		top: 0;
	}
</style>
