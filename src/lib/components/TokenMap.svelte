<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import { normal } from '$lib/color';
	import { FIELDS } from '$lib/mock/theme';
	import AppMock from './mock/AppMock.svelte';

	/**
	 * The live Sonora mock with every colour token it shows labelled in the margins and tied to a
	 * spot that wears it. It finds those spots itself: it repaints one token at a time with a
	 * marker colour and sees which elements change, so the labels follow the mock to any screen.
	 */
	let {
		colors,
		labels = true,
		focus = $bindable(null),
		loaded = $bindable(false),
		onpick,
		children
	}: {
		/** Every colour token by name, which the mock wears. */
		colors: Record<string, string>;
		/** Whether the labels and their leader lines are drawn. */
		labels?: boolean;
		/** The token whose every use is outlined in the mock. */
		focus?: string | null;
		/** Whether the mock has taken its measured size and been labelled, for the page to show a loading state until then. */
		loaded?: boolean;
		/** Called with a label's token when it is clicked. */
		onpick?: (token: string) => void;
		/** More of Sonora laid under the mock at its width, labelled the same way. It sets the colour tokens itself on an element marked `data-paint`. */
		children?: Snippet;
	} = $props();

	type Kind = 'fill' | 'text' | 'edge';
	type Side = 'top' | 'right' | 'bottom' | 'left';
	/** One element painting a token, as fill, text or one edge of its border. */
	type Use = { element: Element; kind: Kind; side?: Side };
	type Box = { x: number; y: number; width: number; height: number };
	/** A point a label may point at: one of the points a use offers, by its place in that list. */
	type Spot = { use: Use; index: number; x: number; y: number; weight: number };
	/** Where a label sits in its margin and the spot its line points at. */
	type Label = { token: string; left: boolean; x: number; y: number; at: number };

	/** The width of each margin the labels sit in. */
	const MARGIN = 158;
	/** How far apart label rows sit, centre to centre. */
	const ROW = 22;
	/** How long the DOM must sit still before the screen is scanned again. */
	const SETTLE = 450;
	/** How long a scroll outside the mock must rest before the labels pick their spots again. */
	const REST = 150;
	/** The most uses per token that compete for its label's spot. */
	const CANDIDATES = 48;
	/** Where along an edge its spots lie. */
	const ALONG = [0.5, 0.04, 0.96, 0.2, 0.8];
	/** The most spots one fill or edge offers its label. */
	const SAMPLES = 8;
	/** How much a spot loses per pixel it lies from the nearer side of the window, so lines stay short. */
	const REACH = 0.35;
	/** Past this distance another label's spot no longer pushes a spot away. */
	const SPREAD = 120;
	/** The most uses of the focused token that are outlined at once. */
	const OUTLINES = 240;
	const SENTINELS = ['rgb(1, 2, 3)', 'rgb(3, 2, 1)'];
	const PROPS = [
		'background-color',
		'background-image',
		'box-shadow',
		'color',
		'border-top-color',
		'border-right-color',
		'border-bottom-color',
		'border-left-color',
		'fill',
		'stroke'
	];
	const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];

	let frame = $state<HTMLElement | null>(null);
	let width = $state(0);
	let height = $state(0);
	let placed = $state<Label[]>([]);
	let outlines = $state<Box[]>([]);
	let probing = $state(false);
	/** Whether a scan has finished, so a layout draws real labels. */
	let scanned = false;

	/** Every use of each token the last scan found. Not reactive, since only positions are drawn. */
	let uses = new Map<string, Use[]>();
	/** The spot each label points at, kept while it stays in view so labels hold still on scroll. */
	let anchors = new Map<string, Spot>();
	let scanning = 0;
	let settle = 0;
	let queued = 0;
	let resting = 0;

	const margin = $derived(labels ? MARGIN : 0);

	onMount(() => {
		const root = frame!;
		// a class change can hand an element to another token, while the probe's own inline styles never touch a class
		const watching = { childList: true, subtree: true, attributeFilter: ['class'] };
		const watch = new MutationObserver(later);
		watch.observe(root.querySelector('.window')!, watching);
		watch.observe(root.querySelector('.below')!, watching);
		const resized = new ResizeObserver(() => place());
		resized.observe(root);
		// the labels ride along when the page around the mock scrolls, so only a scroll inside it moves them off their spots
		const scrolled = (event: Event) => {
			clearTimeout(resting);
			if (root.contains(event.target as Node)) place();
			else resting = window.setTimeout(place, REST);
		};
		document.addEventListener('scroll', scrolled, { capture: true, passive: true });
		requestAnimationFrame(scan);
		return () => {
			watch.disconnect();
			resized.disconnect();
			document.removeEventListener('scroll', scrolled, true);
			clearTimeout(settle);
			clearTimeout(resting);
			cancelAnimationFrame(queued);
			scanning++;
		};
	});

	$effect(() => {
		void labels;
		place();
	});

	/** A new focus moves only the outlines, so it skips the hit testing that places the labels. */
	$effect(() => {
		void focus;
		const next = requestAnimationFrame(() => {
			const view = measure();
			if (view) outline(view);
		});
		return () => cancelAnimationFrame(next);
	});

	/** New colours can land in the middle of a scan and spoil its reads, so every change scans again. */
	$effect(() => {
		void colors;
		later();
	});

	/** The elements that carry the colour tokens: the mock's window and every painted part under it. */
	function regions(): HTMLElement[] {
		return frame ? [...frame.querySelectorAll<HTMLElement>('.app, .below [data-paint]')] : [];
	}

	/** Scans again once the mock has stopped changing for a moment. */
	function later() {
		clearTimeout(settle);
		settle = window.setTimeout(scan, SETTLE);
	}

	/**
	 * Finds which token paints each colour of every element by group testing. Each pass repaints
	 * the tokens whose number has one bit set with a marker colour, and a second round does the same
	 * for the complement of each number, so the passes a colour changes
	 * in spell out the number of the token behind it. A colour mixed from two tokens reads as
	 * their numbers combined, which no mock colour does. Every pass sets its markers and puts them
	 * back within one task, so no frame ever paints them.
	 */
	async function scan() {
		const roots = regions();
		if (!roots.length) return;
		const run = ++scanning;
		const elements = roots.flatMap((root) => [root, ...root.querySelectorAll('*')]);
		const names = FIELDS.map((token) => `--m-${token.replaceAll('_', '-')}`);
		probing = true;
		await tick();
		if (run !== scanning) return;
		const base = read(elements);
		const bits = Math.ceil(Math.log2(FIELDS.length + 2));
		const full = (1 << bits) - 1;
		const masks = base.map(() => new Array<number>(PROPS.length).fill(0));
		const inverse = base.map(() => new Array<number>(PROPS.length).fill(0));
		for (let pass = 0; pass < bits * 2; pass++) {
			if (run !== scanning) return;
			const bit = pass % bits;
			const flipped = pass >= bits;
			const code = (index: number) => (flipped ? ~(index + 1) & full : index + 1);
			const picked = names.filter((_, index) => (code(index) >> bit) & 1);
			const into = flipped ? inverse : masks;
			const before = roots.map((root) => picked.map((name) => root.style.getPropertyValue(name)));
			roots.forEach((root, at) =>
				picked.forEach((name, index) =>
					root.style.setProperty(
						name,
						SENTINELS.find((value) => normal(value) !== normal(before[at][index]))!
					)
				)
			);
			const marked = read(elements);
			roots.forEach((root, at) =>
				picked.forEach((name, index) => root.style.setProperty(name, before[at][index]))
			);
			marked.forEach((now, index) => {
				for (let prop = 0; prop < PROPS.length; prop++) {
					if (now[prop] !== base[index][prop]) into[index][prop] |= 1 << bit;
				}
			});
			await tick();
		}
		if (run !== scanning) return;

		const found = new Map<string, Use[]>();
		const add = (mask: number, use: Use) => {
			const token = FIELDS[mask - 1];
			if (!token) return;
			const list = found.get(token) ?? [];
			if (
				!list.some(
					(other) =>
						other.element === use.element && other.kind === use.kind && other.side === use.side
				)
			) {
				list.push(use);
			}
			found.set(token, list);
		};
		elements.forEach((element, index) => {
			// a colour from one token changes in exactly the passes of its number or of its complement,
			// so the two masks complement each other; a colour mixed from several tokens never does
			const mask = masks[index].map((value, prop) =>
				(value ^ inverse[index][prop]) === full ? value : 0
			);
			for (const prop of [0, 1, 2]) if (mask[prop]) add(mask[prop], { element, kind: 'fill' });
			if (inked(element)) {
				for (const prop of [3, 8, 9]) if (mask[prop]) add(mask[prop], { element, kind: 'text' });
			}
			SIDES.forEach((side, at) => {
				if (mask[4 + at] && base[index][10 + at] !== '0px') {
					add(mask[4 + at], { element, kind: 'edge', side });
				}
			});
		});
		probing = false;
		scanned = true;
		uses = found;
		place();
	}

	/** Each element's painted colours, in the order of `PROPS`, then its four border widths. */
	function read(elements: Element[]): string[][] {
		return elements.map((element) => {
			const look = getComputedStyle(element);
			return [
				...PROPS.map((prop) => look.getPropertyValue(prop)),
				look.borderTopWidth,
				look.borderRightWidth,
				look.borderBottomWidth,
				look.borderLeftWidth
			];
		});
	}

	/** Whether an element draws its colour itself: text of its own, or a vector shape. */
	function inked(element: Element): boolean {
		if (element instanceof SVGElement) return true;
		for (const node of element.childNodes) {
			if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return true;
		}
		return false;
	}

	/** Lays the labels and outlines out again on the next frame. */
	function place() {
		cancelAnimationFrame(queued);
		queued = requestAnimationFrame(layout);
	}

	type View = {
		origin: DOMRect;
		rects: DOMRect[];
		clip: (element: Element) => Box | null;
	};

	/** Where the map and its regions sit on screen now, with a way to find how much of an element shows. */
	function measure(): View | null {
		const roots = regions();
		if (!frame || !roots.length) return null;
		const origin = frame.getBoundingClientRect();
		const rects = roots.map((region) => region.getBoundingClientRect());
		const clips = new Map<Element, DOMRect | null>();
		const clip = (element: Element): Box | null => {
			const at = roots.findIndex((region) => region === element || region.contains(element));
			return at < 0 ? null : visible(element, roots[at], rects[at], clips);
		};
		return { origin, rects, clip };
	}

	/** Outlines every use of the focused token that shows. */
	function outline({ origin, clip }: View) {
		const list = focus ? (uses.get(focus) ?? []) : [];
		const boxes: Box[] = [];
		for (const use of list) {
			if (boxes.length >= OUTLINES) break;
			const box = clip(use.element);
			if (!box) continue;
			boxes.push({
				x: box.x - origin.left,
				y: box.y - origin.top,
				width: box.width,
				height: box.height
			});
		}
		outlines = boxes;
	}

	function layout() {
		const view = measure();
		if (!view) return;
		const { origin, rects, clip } = view;
		const bounds = new DOMRect(
			Math.min(...rects.map((rect) => rect.left)),
			Math.min(...rects.map((rect) => rect.top)),
			Math.max(...rects.map((rect) => rect.right)) - Math.min(...rects.map((rect) => rect.left)),
			Math.max(...rects.map((rect) => rect.bottom)) - Math.min(...rects.map((rect) => rect.top))
		);
		const spots = new Map<string, Spot[]>();
		for (const [token, list] of uses) {
			const found: Spot[] = [];
			for (const use of list) {
				if (found.length >= CANDIDATES) break;
				const box = clip(use.element);
				if (!box) continue;
				let taken = 0;
				for (const [index, point] of points(use, box).entries()) {
					if (!hits(use, point.tx ?? point.x, point.ty ?? point.y)) continue;
					found.push({
						use,
						index,
						x: point.x - origin.left,
						y: point.y - origin.top,
						weight: Math.log2(1 + box.width * box.height) / 4
					});
					if (++taken >= SAMPLES) break;
				}
			}
			if (found.length) spots.set(token, found);
		}

		const chosen: Label[] = [];
		const start = bounds.left - origin.left;
		const end = bounds.right - origin.left;
		const order = [...spots.keys()].sort((a, b) => spots.get(a)!.length - spots.get(b)!.length);
		const kept = new Map<string, Spot>();
		for (const token of order) {
			const before = anchors.get(token);
			const same = spots
				.get(token)!
				.find((spot) => spot.use === before?.use && spot.index === before.index);
			let best = same ?? spots.get(token)![0];
			let score = same ? Infinity : -Infinity;
			for (const spot of same ? [] : spots.get(token)!) {
				const near = chosen.reduce(
					(least, other) => Math.min(least, Math.hypot(other.x - spot.x, other.at - spot.y)),
					SPREAD
				);
				const reach = Math.min(spot.x - start, end - spot.x);
				const value = near + spot.weight - reach * REACH;
				if (value > score) {
					score = value;
					best = spot;
				}
			}
			kept.set(token, best);
			const middle = (start + end) / 2;
			chosen.push({ token, left: best.x < middle, x: best.x, y: best.y, at: best.y });
		}
		anchors = kept;
		placed = labels ? stack(chosen, bounds.top - origin.top, bounds.bottom - origin.top) : [];

		outline(view);
		if (scanned) loaded = true;
	}

	/**
	 * Spreads each margin's labels down its height in the order of their spots, as near each
	 * spot as the rows allow, moving labels to the other margin when one has more than fit.
	 */
	function stack(chosen: Label[], top: number, bottom: number): Label[] {
		const room = Math.max(1, Math.floor((bottom - top) / ROW));
		const left = chosen.filter((label) => label.left).sort((a, b) => a.x - b.x);
		const right = chosen.filter((label) => !label.left).sort((a, b) => b.x - a.x);
		while (left.length > room && right.length < room) right.push({ ...left.pop()!, left: false });
		while (right.length > room && left.length < room) left.push({ ...right.pop()!, left: true });
		return [...column(left, top, bottom), ...column(right, top, bottom)];
	}

	function column(labels: Label[], top: number, bottom: number): Label[] {
		const sorted = labels.toSorted((a, b) => a.at - b.at);
		let floor = top + ROW / 2;
		for (const label of sorted) {
			label.y = Math.max(label.at, floor);
			floor = label.y + ROW;
		}
		let ceiling = bottom - ROW / 2;
		for (const label of sorted.toReversed()) {
			label.y = Math.min(label.y, ceiling);
			ceiling = label.y - ROW;
		}
		return sorted;
	}

	/**
	 * The spots of a use its label may point at, best first. An edge is tested a few pixels inside
	 * its element at `tx`, `ty`, since a scaled hairline is too thin to hit.
	 */
	function points(use: Use, box: Box): { x: number; y: number; tx?: number; ty?: number }[] {
		const { x, y, width: w, height: h } = box;
		if (use.kind === 'edge') {
			const inset = Math.min(3, w / 3, h / 3);
			return ALONG.map((part) => {
				if (use.side === 'top') return { x: x + w * part, y: y + 0.5, ty: y + inset };
				if (use.side === 'bottom') return { x: x + w * part, y: y + h - 0.5, ty: y + h - inset };
				if (use.side === 'left') return { x: x + 0.5, y: y + h * part, tx: x + inset };
				return { x: x + w - 0.5, y: y + h * part, tx: x + w - inset };
			});
		}
		if (use.kind === 'text') {
			const range = document.createRange();
			const node = [...use.element.childNodes].find(
				(child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()
			);
			if (node) {
				range.selectNodeContents(node);
				const rect = range.getClientRects()[0];
				if (rect)
					return [{ x: rect.left + Math.min(rect.width / 2, 12), y: rect.top + rect.height / 2 }];
			}
			return [{ x: x + w / 2, y: y + h / 2 }];
		}
		const found: { x: number; y: number }[] = [];
		const steps = [0.5, 0.2, 0.8, 0.35, 0.65, 0.1, 0.9];
		for (const fy of steps) for (const fx of steps) found.push({ x: x + w * fx, y: y + h * fy });
		return found;
	}

	/** Whether the point shows the use rather than something laid over it. */
	function hits(use: Use, x: number, y: number): boolean {
		const hit = document.elementFromPoint(x, y);
		if (!hit) return false;
		if (hit === use.element) return true;
		if (!use.element.contains(hit)) return false;
		if (use.kind !== 'fill') return true;
		for (let at: Element | null = hit; at && at !== use.element; at = at.parentElement) {
			const look = getComputedStyle(at);
			if (look.backgroundColor !== 'rgba(0, 0, 0, 0)' || look.backgroundImage !== 'none') {
				return false;
			}
		}
		return true;
	}

	/**
	 * The part of an element the visitor can see: its box cut by every ancestor that clips up to
	 * its region. Null when nothing of it shows.
	 */
	function visible(
		element: Element,
		region: HTMLElement,
		bounds: DOMRect,
		clips: Map<Element, DOMRect | null>
	): Box | null {
		if (!element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) {
			return null;
		}
		const rect = element.getBoundingClientRect();
		let left = Math.max(rect.left, bounds.left);
		let top = Math.max(rect.top, bounds.top);
		let right = Math.min(rect.right, bounds.right);
		let bottom = Math.min(rect.bottom, bounds.bottom);
		for (let at = element.parentElement; at && at !== region; at = at.parentElement) {
			if (!clips.has(at)) {
				const look = getComputedStyle(at);
				const clipped = look.overflowX !== 'visible' || look.overflowY !== 'visible';
				clips.set(at, clipped ? at.getBoundingClientRect() : null);
			}
			const edge = clips.get(at);
			if (!edge) continue;
			left = Math.max(left, edge.left);
			top = Math.max(top, edge.top);
			right = Math.min(right, edge.right);
			bottom = Math.min(bottom, edge.bottom);
		}
		if (right - left < 1 || bottom - top < 1) return null;
		return { x: left, y: top, width: right - left, height: bottom - top };
	}

	function tick() {
		return new Promise((done) => requestAnimationFrame(() => done(undefined)));
	}
</script>

<div
	class="map"
	class:labelled={labels}
	class:probing
	class:loaded
	bind:this={frame}
	bind:clientWidth={width}
	bind:clientHeight={height}
	style:--margin="{margin}px"
>
	<div class="window">
		<AppMock {colors} floor={0.4} />
	</div>

	<div class="below">{@render children?.()}</div>

	<div class="marks" aria-hidden="true">
		<svg class="lines" {width} {height} viewBox="0 0 {width} {height}">
			{#each placed as label (label.token)}
				{@const end = label.left ? margin - 6 : width - margin + 6}
				<path
					class:lit={focus === label.token}
					d="M {end} {label.y} L {label.left
						? end + 10
						: end - 10} {label.y} L {label.x} {label.at}"
				/>
				<circle class:lit={focus === label.token} cx={label.x} cy={label.at} r="3" />
			{/each}
		</svg>
		{#each outlines as box, index (index)}
			<span
				class="ring"
				style:left="{box.x}px"
				style:top="{box.y}px"
				style:width="{box.width}px"
				style:height="{box.height}px"
			></span>
		{/each}
	</div>

	{#each placed as label (label.token)}
		<button
			type="button"
			class="label"
			class:right={!label.left}
			class:lit={focus === label.token}
			style:top="{label.y}px"
			style:--swatch={colors[label.token]}
			onpointerenter={() => (focus = label.token)}
			onpointerleave={() => (focus = null)}
			onfocus={() => (focus = label.token)}
			onblur={() => (focus = null)}
			onclick={() => onpick?.(label.token)}
		>
			<span class="swatch"></span>
			<span class="name">{label.token}</span>
		</button>
	{/each}
</div>

<style>
	/* no wider than the mock at full size and its margins, so the parts under it line up with it */
	.map {
		position: relative;
		max-width: calc(1170px + 2 * var(--margin));
		margin-inline: auto;
		padding-inline: var(--margin);
	}

	/* until the mock has measured itself it keeps the window's shape, so nothing below moves */
	.map:not(.loaded) .window {
		aspect-ratio: 1170 / 730;
		overflow: hidden;
	}

	/* the window has the rounded corners of a desktop window */
	.window :global(.sizer) {
		border-radius: 12px;
	}

	.probing :global(*) {
		transition: none !important;
	}

	.marks {
		position: absolute;
		inset: 0;
		pointer-events: none;
		z-index: 2;
		overflow: hidden;
	}

	.lines {
		position: absolute;
		inset: 0;
		overflow: visible;
	}

	path {
		fill: none;
		stroke: var(--faint);
		stroke-width: 1;
		transition: stroke 0.15s ease;
	}

	circle {
		fill: var(--fg);
		stroke: var(--bg);
		stroke-width: 1.5;
	}

	path.lit {
		stroke: var(--fg);
		stroke-width: 1.5;
	}

	circle.lit {
		r: 4;
	}

	.ring {
		position: absolute;
		border-radius: 2px;
		outline: 2px solid #ff2bd6;
		outline-offset: -1px;
		background: rgb(255 43 214 / 0.12);
	}

	.label {
		position: absolute;
		left: 0;
		z-index: 3;
		width: calc(var(--margin) - 8px);
		height: 20px;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 6px;
		padding: 0 4px;
		transform: translateY(-50%);
		border-radius: 6px;
		font-family: var(--mono);
		font-size: 11px;
		color: var(--muted-fg);
		white-space: nowrap;
	}

	.label.right {
		right: 0;
		left: auto;
		flex-direction: row-reverse;
	}

	.label:hover,
	.label.lit,
	.label:focus-visible {
		color: var(--fg);
		background: var(--secondary);
	}

	.swatch {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		background:
			linear-gradient(var(--swatch), var(--swatch)),
			repeating-conic-gradient(#bbb 0% 25%, #fff 0% 50%) 0 0 / 6px 6px;
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.45);
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
