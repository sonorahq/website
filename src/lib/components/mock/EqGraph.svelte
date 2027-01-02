<script lang="ts">
	import {
		equalizer,
		FREQUENCY_RANGE,
		GAIN_RANGE,
		hasGain,
		Q_RANGE,
		response,
		toneResponse,
		type Filter,
		type Kind
	} from '$lib/mock/equalizer.svelte';
	import { still } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { spot } from '$lib/mock/sight.svelte';

	/**
	 * The desktop's equalizer graph: the live response heard under a spectrum of what plays, a node
	 * per filter, and the preamp as a dashed level across it, ported from `ResponseGraph` and the
	 * equalizer's `EqualizerGraph`. Nodes are selected and dragged in either mode, and `reshape`
	 * (advanced mode) adds one on a double click, removes one on a right click and widens one
	 * under the wheel.
	 */
	let { height = 280, reshape = true }: { height?: number; reshape?: boolean } = $props();

	/** The graph's frequency axis in hertz. */
	const LOW = 20;
	const HIGH = 20000;
	/** How many points the response is sampled at, each enabled filter's centre on top. */
	const POINTS = 384;
	const PAD = 8;
	/** How far a selected or hovered node's halo reaches, as a multiple of its radius. */
	const HALO = 1.8;
	/** How big a node at rest is drawn, as a share of its radius. */
	const NODE_REST = 0.75;
	const RING = 2;
	const AREA_FILL = 0.3;
	const BYPASSED_FILL = 0.1;
	const GRID_FAINT = 0.18;
	const GRID_LEVEL = 0.3;
	const GRID_ZERO = 0.3;
	const LABEL = 0.7;
	const REFERENCE = 0.3;
	/** How far a held node must travel before it moves, so a click that selects it edits nothing. */
	const DEADZONE = 3;
	const FREQUENCIES = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
	/** The gain axis's half spans, narrowest first, and the room kept above the furthest reach. */
	const GAIN_SPANS = [6, 9, 12, 18, 24];
	const HEADROOM = 1.5;
	/** How much one wheel step narrows or widens a node, as a power of two. */
	const WIDTH_STEP = 1 / 12;
	/** The levels at the bottom and the top of the plot that the spectrum is drawn between, in dBFS. */
	const SPECTRUM_SCALE: [number, number] = [-90, 0];
	/** How long the spectrum takes to rise in once it arrives, as a fade-in of the sound would. */
	const SPECTRUM_RISE = 700;
	const BARS = 64;
	/** Two clicks this close in time and place make a double click. */
	const DOUBLE = 400;

	const uid = Math.random().toString(36).slice(2);
	let width = $state(0);
	let box = $state<HTMLDivElement | null>(null);
	let tag = $state(0);

	type Grab = {
		id: number;
		press: { x: number; y: number };
		offset: { x: number; y: number };
		origin: { hz: number; db: number };
		adjustable: boolean;
		along: [boolean, boolean];
	};
	let grab = $state<Grab | null>(null);
	let hovered = $state<number | null>(null);
	let last = { at: 0, x: 0, y: 0 };
	let span = $state(GAIN_SPANS[0]);

	const plot = $derived({
		left: PAD * 7,
		top: PAD * 3,
		right: Math.max(width - PAD * 3, PAD * 7),
		bottom: Math.max(height - PAD * 4, PAD * 3)
	});
	const ratio = Math.log(HIGH / LOW);

	const x = (hz: number) =>
		plot.left +
		(plot.right - plot.left) * (Math.log(Math.min(Math.max(hz, LOW), HIGH) / LOW) / ratio);
	const y = (db: number, [low, high]: [number, number] = [-span, span]) =>
		plot.top +
		(plot.bottom - plot.top) * ((high - Math.min(Math.max(db, low), high)) / (high - low));
	const unproject = (px: number, py: number) => {
		const fx = Math.min(Math.max((px - plot.left) / (plot.right - plot.left || 1), 0), 1);
		const fy = Math.min(Math.max((py - plot.top) / (plot.bottom - plot.top || 1), 0), 1);
		return { hz: LOW * Math.exp(fx * ratio), db: span - fy * span * 2 };
	};
	const plotted = (db: number) => Math.max(db, GAIN_RANGE[0]);
	const lift = (kind: Kind) => (kind === 'Low shelf' || kind === 'High shelf' ? 0.5 : 1);
	const figure = (value: number, decimals: number) => {
		const text = value.toFixed(decimals).replace(/\.?0+$/, '');
		return text === '-0' ? '0' : text;
	};

	const on = $derived(equalizer.enabled);
	const preamp = $derived(equalizer.preamp);
	const tone = $derived.by(() => {
		void equalizer.bass;
		void equalizer.treble;
		return toneResponse();
	});
	const heard = $derived(response(equalizer.played.filters));

	/** The response sampled on a log grid plus each enabled filter's centre, in ascending order. */
	const samples = $derived.by(() => {
		const centres = equalizer.played.filters
			.filter((filter) => filter.on && filter.hz >= LOW && filter.hz <= HIGH)
			.map((filter) => filter.hz);
		const grid = Array.from(
			{ length: POINTS },
			(_, at) => LOW * Math.pow(HIGH / LOW, at / (POINTS - 1))
		);
		return [...new Set([...grid, ...centres])]
			.sort((a, b) => a - b)
			.map((hz) => ({ hz, db: plotted(heard(hz)) }));
	});

	/** How far from 0 dB the curve reaches, leaving out the dips of filters with no gain. */
	const reach = $derived.by(() => {
		const gains = response(equalizer.played.filters.filter((filter) => hasGain(filter.kind)));
		return samples.reduce((top, point) => Math.max(top, point.db, Math.abs(gains(point.hz))), 0);
	});

	type Node = {
		id: number;
		hz: number;
		db: number;
		readout: number;
		adjustable: boolean;
		selected: boolean;
		enabled: boolean;
	};
	const nodes = $derived<Node[]>(
		equalizer.filters.map((filter) => {
			const adjustable = hasGain(filter.kind);
			const db = adjustable ? filter.db * lift(filter.kind) + tone(filter.hz) : heard(filter.hz);
			return {
				id: filter.id,
				hz: filter.hz,
				db: plotted(db),
				readout: plotted(adjustable ? filter.db : db),
				adjustable,
				selected: equalizer.selected === filter.id,
				enabled: on && filter.on
			};
		})
	);

	$effect(() => {
		if (grab) return;
		const far = nodes
			.filter((node) => node.adjustable)
			.reduce((top, node) => Math.max(top, Math.abs(node.db)), Math.max(reach, Math.abs(preamp)));
		span = GAIN_SPANS.find((one) => far + HEADROOM <= one) ?? GAIN_SPANS[GAIN_SPANS.length - 1];
	});

	const curve = $derived(samples.map((point) => [x(point.hz), y(point.db)] as const));
	const zero = $derived(y(0));
	const line = $derived(
		curve.map(([px, py], at) => `${at ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('')
	);
	/** The boosts and the cuts as two shapes between the curve and the 0 dB line. */
	const area = (boost: boolean) => {
		const side = (py: number) => (boost ? Math.min(py, zero) : Math.max(py, zero));
		if (!curve.length || curve.every(([, py]) => side(py) === zero)) return '';
		const first = curve[0][0];
		const end = curve[curve.length - 1][0];
		return `M${first} ${zero}${curve.map(([px, py]) => `L${px.toFixed(1)} ${side(py).toFixed(1)}`).join('')}L${end} ${zero}Z`;
	};

	/** The distance between gain labels: 1, 2, 3, 6 or 12 times a power of ten, about six gaps. */
	function gainStep(range: number) {
		const target = range / 6;
		const decade = Math.pow(10, Math.floor(Math.log10(target)));
		return ([1, 2, 3, 6, 12].find((n) => n * decade >= target) ?? 12) * decade;
	}
	const levels = $derived.by(() => {
		const step = gainStep(span * 2);
		const start = Math.ceil(-span / step);
		const end = Math.floor(span / step);
		return Array.from({ length: end - start + 1 }, (_, at) => ({
			db: (start + at) * step,
			first: at === 0
		}));
	});
	const ticks = $derived.by(() => {
		let lastLabel = plot.left - PAD * 10;
		return FREQUENCIES.filter((hz) => {
			const px = x(hz);
			if (px - lastLabel < PAD * 6) return false;
			lastLabel = px;
			return true;
		});
	});
	const hzLabel = (hz: number) => (hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`);

	const lit = $derived(grab?.id ?? hovered ?? equalizer.lit);
	const chosen = $derived(nodes.find((node) => node.selected));
	const readout = $derived.by(() => {
		if (!chosen) return null;
		const frequency =
			chosen.hz >= 1000 ? `${Math.round(chosen.hz / 10) / 100} kHz` : `${Math.round(chosen.hz)} Hz`;
		const gain = Math.round(chosen.readout * 10) / 10;
		const signed = gain > 0 ? `+${gain}` : gain < 0 ? `-${Math.abs(gain)}` : `${Math.abs(gain)}`;
		return `${frequency} · ${signed} dB`;
	});
	const tagSpot = $derived.by(() => {
		if (!chosen) return { left: 0, top: 0 };
		const cx = x(chosen.hz);
		const cy = y(chosen.db);
		const tall = 11 + PAD * 1.25;
		const gap = PAD * HALO + PAD / 2;
		const above = cy - gap - tall;
		return {
			left: Math.max(Math.min(cx - tag / 2, plot.right - tag), plot.left),
			top: above >= plot.top ? above : cy + gap
		};
	});

	function point(event: MouseEvent) {
		const rect = box!.getBoundingClientRect();
		const scale = rect.width / (box!.offsetWidth || 1);
		return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
	}

	/** A selected node wins overlaps, then the nearest centre, then the later-drawn node. */
	function hit(at: { x: number; y: number }): Node | undefined {
		const reachable = (PAD * 1.5) ** 2;
		return nodes
			.map((node, order) => ({
				node,
				order,
				distance: (at.x - x(node.hz)) ** 2 + (at.y - y(node.db)) ** 2
			}))
			.filter((one) => one.distance <= reachable)
			.sort(
				(a, b) =>
					Number(b.node.selected) - Number(a.node.selected) ||
					a.distance - b.distance ||
					b.order - a.order
			)[0]?.node;
	}

	/** A dragged frequency to three significant figures, in range. */
	function placedFrequency(hz: number) {
		const scale = Math.pow(10, 2 - Math.floor(Math.log10(hz)));
		return Math.min(
			Math.max(Math.round(hz * scale) / scale, FREQUENCY_RANGE[0]),
			FREQUENCY_RANGE[1]
		);
	}

	/** A dragged gain to a tenth of a decibel, within the axis shown and in range. */
	function placedGain(db: number) {
		const tenth = Math.round(db * 10) / 10;
		return Math.min(Math.max(tenth, -span, GAIN_RANGE[0]), span, GAIN_RANGE[1]);
	}

	function press(event: PointerEvent) {
		if (event.button !== 0) return;
		const at = point(event);
		const double =
			event.timeStamp - last.at < DOUBLE && Math.hypot(at.x - last.x, at.y - last.y) < 4;
		last = { at: event.timeStamp, x: at.x, y: at.y };
		const node = hit(at);
		grab = null;
		if (node) {
			grab = {
				id: node.id,
				press: at,
				offset: { x: at.x - x(node.hz), y: at.y - y(node.db) },
				origin: { hz: node.hz, db: node.db },
				adjustable: node.adjustable,
				along: [false, false]
			};
			box?.setPointerCapture(event.pointerId);
			equalizer.select(node.id);
		} else if (
			reshape &&
			double &&
			at.x >= plot.left &&
			at.x <= plot.right &&
			at.y >= plot.top &&
			at.y <= plot.bottom
		) {
			const spot = unproject(at.x, at.y);
			const hz = placedFrequency(spot.hz);
			equalizer.add({ hz, db: placedGain(spot.db - tone(hz)) });
		} else {
			equalizer.select(null);
		}
	}

	function move(event: PointerEvent) {
		const at = point(event);
		if (!grab) {
			hovered = hit(at)?.id ?? null;
			return;
		}
		const held = grab;
		if (Math.abs(at.x - held.press.x) >= DEADZONE) held.along[0] = true;
		if (Math.abs(at.y - held.press.y) >= DEADZONE) held.along[1] = true;
		const filter = equalizer.filters.find((one) => one.id === held.id);
		if (!filter || (!held.along[0] && !held.along[1])) return;
		const pointer = unproject(at.x - held.offset.x, at.y - held.offset.y);
		const value = {
			hz: held.along[0] ? pointer.hz : held.origin.hz,
			db: held.along[1] && held.adjustable ? pointer.db : held.origin.db
		};
		const hz = value.hz === filter.hz ? filter.hz : placedFrequency(value.hz);
		const shown = plotted(filter.db * lift(filter.kind) + tone(filter.hz));
		const moved = value.db !== shown;
		const db =
			hasGain(filter.kind) && moved
				? placedGain((value.db - tone(hz)) / lift(filter.kind))
				: filter.db;
		equalizer.update(filter.id, { hz, db }, true);
	}

	function release(event: PointerEvent) {
		if (grab && box?.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
		grab = null;
	}

	function remove(event: MouseEvent) {
		if (!reshape) return;
		const node = hit(point(event));
		if (!node) return;
		event.preventDefault();
		grab = null;
		equalizer.remove(node.id);
	}

	/** Widens the node under a still pointer, a notch a step: up widens it, down narrows it. */
	function widen(event: WheelEvent) {
		if (!reshape) return;
		const node = hit(point(event));
		if (!node || node.id !== hovered) return;
		event.preventDefault();
		const notch = event.deltaMode === 1 ? 3 : 100;
		const steps = -event.deltaY / notch;
		const filter = equalizer.filters.find((one) => one.id === node.id) as Filter;
		const factor = Math.pow(2, steps * WIDTH_STEP);
		const q = Math.min(Math.max(filter.q / factor, Q_RANGE[0]), Q_RANGE[1]);
		equalizer.update(node.id, { q: Math.round(q * 1000) / 1000 }, true);
	}

	$effect(() => {
		const node = box;
		if (!node) return;
		node.addEventListener('wheel', widen, { passive: false });
		return () => node.removeEventListener('wheel', widen);
	});

	/** Whether the graph is on the screen, as it also stands on pages without a window of the mock. */
	let near = $state(false);
	$effect(() => (box ? spot(box, (shown) => (near = shown)) : undefined));

	/** The mock's stand-in for a read of the spectrum: a music-like tilt that moves while it plays. */
	let bars = $state<number[]>([]);
	let since = 0;
	let rise = $state(1);
	$effect(() => {
		if (!player.playing) {
			bars = [];
			since = 0;
			return;
		}
		if (!near) return;
		let frame = 0;
		const run = (now: number) => {
			if (!since) since = now;
			const t = Math.min((now - since) / SPECTRUM_RISE, 1);
			rise = still() ? 1 : 1 - Math.pow(1 - t, 3);
			const loud = 20 * Math.log10(Math.max(player.volume, 0.001));
			bars = Array.from({ length: BARS }, (_, at) => {
				const octave = Math.log2((LOW * Math.pow(HIGH / LOW, at / (BARS - 1))) / 160);
				const swing = 4 * Math.sin(at * 1.3 + now * 0.006) + 3 * Math.sin(at * 0.47 - now * 0.0041);
				return -50 - 1.4 * octave * octave - 3 * Math.max(octave, 0) + swing + loud;
			});
			frame = requestAnimationFrame(run);
		};
		frame = requestAnimationFrame(run);
		return () => cancelAnimationFrame(frame);
	});

	const spectrum = $derived.by(() => {
		if (!bars.length) return null;
		const fade = (SPECTRUM_SCALE[0] - SPECTRUM_SCALE[1]) * (1 - rise);
		const points = bars.map(
			(dbfs, at) =>
				[x(LOW * Math.pow(HIGH / LOW, at / (BARS - 1))), y(dbfs + fade, SPECTRUM_SCALE)] as const
		);
		const edge = points
			.map(([px, py], at) => `${at ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`)
			.join('');
		const fill = `M${points[0][0]} ${plot.bottom}${points.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join('')}L${points[points.length - 1][0]} ${plot.bottom}Z`;
		return { edge, fill };
	});
</script>

<div
	class="graph"
	class:bypassed={!on}
	style:height="{height}px"
	bind:this={box}
	bind:clientWidth={width}
	role="img"
	aria-label="Frequency response, {equalizer.filters.length === 0
		? 'No filters'
		: equalizer.filters.length === 1
			? '1 filter'
			: `${equalizer.filters.length} filters`}, preamp at {figure(preamp, 1)} dB"
	onpointerdown={press}
	onpointermove={move}
	onpointerup={release}
	onpointercancel={release}
	onpointerleave={() => (hovered = null)}
	oncontextmenu={remove}
>
	{#if width}
		<svg class="layer" {width} {height} viewBox="0 0 {width} {height}" aria-hidden="true">
			<defs>
				<linearGradient id="spectrum-{uid}" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" class="ink" stop-opacity="0.12" />
					<stop offset="1" class="ink" stop-opacity="0.03" />
				</linearGradient>
				<linearGradient id="boost-{uid}" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" class="accent" stop-opacity={on ? AREA_FILL : BYPASSED_FILL} />
					<stop offset="1" class="accent" stop-opacity="0" />
				</linearGradient>
				<linearGradient id="cut-{uid}" x1="0" y1="1" x2="0" y2="0">
					<stop offset="0" class="accent" stop-opacity={on ? AREA_FILL : BYPASSED_FILL} />
					<stop offset="1" class="accent" stop-opacity="0" />
				</linearGradient>
			</defs>

			{#if spectrum}
				<path d={spectrum.fill} fill="url(#spectrum-{uid})" />
				<path class="spectrum" d={spectrum.edge} />
			{/if}

			{#each ticks as hz (hz)}
				<rect
					class="faint"
					x={x(hz) - 0.5}
					y={plot.top}
					width="1"
					height={plot.bottom - plot.top}
				/>
				<text class="label" x={x(hz)} y={plot.bottom + PAD} text-anchor="middle">{hzLabel(hz)}</text
				>
			{/each}
			{#each levels as level (level.db)}
				<rect
					class={level.db === 0 ? 'zero' : 'level'}
					x={plot.left}
					y={y(level.db) - 0.5}
					width={plot.right - plot.left}
					height="1"
				/>
				{#if !level.first}
					<text class="label middle" x={plot.left - PAD} y={y(level.db)} text-anchor="end"
						>{level.db} dB</text
					>
				{/if}
			{/each}

			<path d={area(true)} fill="url(#boost-{uid})" />
			<path d={area(false)} fill="url(#cut-{uid})" />
			<line class="reference" x1={plot.left} x2={plot.right} y1={y(preamp)} y2={y(preamp)} />
			<path class="curve" d={line} />
			<text class="label reference-label" x={plot.left + PAD} y={y(preamp) - 11 - PAD}
				>{figure(preamp, 1)} dB</text
			>

			{#each [...nodes.filter((node) => !node.selected), ...nodes.filter((node) => node.selected)] as node (node.id)}
				{@const active = node.selected || lit === node.id}
				{@const radius = active ? PAD : PAD * NODE_REST}
				{@const cx = x(node.hz)}
				{@const cy = y(node.db)}
				<g class="node" class:off={!node.enabled} class:selected={node.selected}>
					{#if active}
						<circle class="halo" {cx} {cy} r={PAD * HALO} opacity={node.selected ? 0.22 : 0.14} />
					{/if}
					<circle class="dot" {cx} {cy} r={radius - RING / 2} stroke-width={RING} />
					{#if !node.adjustable}
						<line
							class="bar"
							x1={cx - radius / 2}
							x2={cx + radius / 2}
							y1={cy}
							y2={cy}
							stroke-width={RING}
						/>
					{/if}
				</g>
			{/each}
		</svg>

		{#if chosen && readout}
			<div
				class="readout"
				class:off={!chosen.enabled}
				bind:clientWidth={tag}
				style:left="{tagSpot.left}px"
				style:top="{tagSpot.top}px"
			>
				<span class="pip"></span>{readout}
			</div>
		{/if}
	{/if}
</div>

<style>
	.graph {
		position: relative;
		width: 100%;
		overflow: hidden;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		font-size: 11px;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.layer {
		position: absolute;
		inset: 0;
		display: block;
	}

	.ink {
		stop-color: var(--m-muted-foreground);
	}

	.accent {
		stop-color: var(--m-primary);
	}

	.bypassed .accent {
		stop-color: var(--m-muted-foreground);
	}

	.spectrum {
		fill: none;
		stroke: var(--m-muted-foreground);
		stroke-opacity: 0.2;
		stroke-width: 1;
	}

	.faint {
		fill: var(--m-border);
		fill-opacity: 0.18;
	}

	.level {
		fill: var(--m-border);
		fill-opacity: 0.3;
	}

	.zero {
		fill: var(--m-muted-foreground);
		fill-opacity: 0.3;
	}

	.label {
		fill: var(--m-muted-foreground);
		fill-opacity: 0.7;
		font-size: 11px;
		dominant-baseline: hanging;
	}

	.label.middle {
		dominant-baseline: central;
	}

	.bypassed .reference-label {
		fill-opacity: 1;
	}

	.reference {
		stroke: var(--m-muted-foreground);
		stroke-opacity: 0.3;
		stroke-width: 1;
		stroke-dasharray: 4 3;
	}

	.bypassed .reference {
		stroke-opacity: 0.5;
	}

	.curve {
		fill: none;
		stroke: var(--m-primary);
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.bypassed .curve {
		stroke: var(--m-muted-foreground);
		stroke-opacity: 0.7;
	}

	.node {
		--accent: var(--m-primary);
	}

	.node.off {
		--accent: var(--m-muted-foreground);
	}

	.halo {
		fill: var(--accent);
	}

	.dot {
		fill: var(--m-background);
		stroke: var(--accent);
	}

	.bar {
		stroke: var(--accent);
	}

	.selected .dot {
		fill: var(--accent);
		stroke: var(--m-background);
	}

	.selected .bar {
		stroke: var(--m-background);
	}

	.readout {
		position: absolute;
		display: flex;
		align-items: center;
		gap: 6px;
		height: 21px;
		padding: 0 8px;
		border: 1px solid var(--m-border);
		border-radius: min(var(--m-radius), 10.5px);
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		font-size: 11px;
		white-space: nowrap;
		pointer-events: none;
	}

	.pip {
		width: 5.5px;
		height: 5.5px;
		flex: none;
		border-radius: 50%;
		background: var(--m-primary);
	}

	.readout.off .pip {
		background: var(--m-muted-foreground);
	}
</style>
