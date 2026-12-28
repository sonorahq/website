<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { clock, shelf } from '$lib/mock/album';
	import { barCover as barSide, cornerDrop } from '$lib/mock/bar';
	import { systemAccent } from '$lib/mock/accent';
	import { extent } from '$lib/mock/extent';
	import { stage } from '$lib/mock/lyrics';
	import { curve, pace, sampler, springs, still, type Spring } from '$lib/mock/motion';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { coverRadius, radius, settings } from '$lib/mock/settings.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { artistOf, titlePage } from '$lib/mock/song';
	import { palette, seeThrough } from '$lib/mock/theme';
	import type { TransitionConfig } from 'svelte/transition';
	import Ambient from './Ambient.svelte';
	import Aside from './Aside.svelte';
	import Control from './Control.svelte';
	import Like from './Like.svelte';
	import Runout from './Runout.svelte';
	import Segmented from './Segmented.svelte';
	import Sessions from './Sessions.svelte';
	import Timeline from './Timeline.svelte';
	import Transport from './Transport.svelte';
	import Visualizer from './Visualizer.svelte';
	import VolumeRise from './VolumeRise.svelte';

	let { panel = $bindable('lyrics'), onleave }: { panel?: string | null; onleave?: () => void } =
		$props();

	const TITLE_BAR = 36;
	const PLAYER_BAR = 76;
	const COVER_TALL = 0.46;
	const COVER_WIDE = 0.34;
	const COVER_TALL_REST = 0.56;
	const COVER_WIDE_REST = 0.4;
	const COVER_MIN = 96;
	const COVER_MAX = 520;
	const COVER_MAX_REST = 560;
	const COVER_LAYER_PAD = 2;
	/** The page's gaps and paddings in rems, the desktop's `COLUMN_GAP`, `PAGE_PAD`, `META_GAP`, `PAGE_SIDE` and `ROW_GAP`. */
	const COLUMN_GAP = 1.25;
	const PAGE_PAD = 1.5;
	const META_GAP = 0.25;
	const PAGE_SIDE = 2;
	const ROW_GAP = 2;
	const DECK_LIFT = 2;
	const DOCK = 1.15;
	const DOCK_FULL = 1.7;
	/** How far the controls sink as they fall asleep, and how hard they blur once nearly gone. */
	const SINK = 24;
	const DOCK_BLUR = 8;
	const SEEK_MAX = 420;
	const VISUALIZER_MIN = 160;
	const VEIL = 0.34;
	const VEIL_LEAD = 10;
	const CONTRAST = 0.34;
	/** How long the pointer has to rest before the controls fall asleep, and how far it has to move to wake them. */
	const REST = 1000;
	const WAKE_TRAVEL = 3;
	/** The desktop's `Springs::RESPONSIVE`, which the controls fall asleep and wake on. */
	const RESPONSIVE = { stiffness: 360, damping: 38 };
	/** How much smaller than its size the player starts as it opens. */
	const SHELL_ZOOM = 0.03;
	/** A closed panel fading out, a little quicker than one comes in. */
	const PANEL_LEAVE: Spring = { duration: 0.24, bounce: 0 };
	const INSET = 24;
	const PHI = 1.618;
	/** The gap between the pill and the leave button, and the room that button takes. */
	const CORNER_GAP = 8;
	const LEAVE_WIDTH = 32;
	/** The share of the way to sleep in which the leave button fades, before its room beside a pill that stays closes. */
	const LEAVE_FADE = 0.5;
	/** How far above the panel's foot its floating button stands. */
	const PERCH = 56;
	/** The clocks' size, how wide their slots are and how wide a digit and a colon draw. */
	const CLOCK = 11;
	const DIGIT = 6.95;
	const COLON = 3.1;

	const whole = $derived(extent());
	const rem = $derived(settings.fontSize);
	const text = (ratio: number) => Math.round(settings.fontSize * ratio);
	const split = $derived(panel !== null);
	const tint = $derived(shelf.get(player.track.album)?.tint);
	const ambient = $derived(settings.ambient);
	const drawn = $derived(
		palette(
			ambient || settings.adaptive ? tint : undefined,
			true,
			ambient ? 'Dark' : String(settings.theme),
			settings.systemAccent ? systemAccent() : undefined
		)
	);
	/** The ambient field covers a picture behind the window, and the plain page lets it through. */
	const tokens = $derived(
		settings.backgroundImage && !ambient ? seeThrough(drawn, 1 - settings.backgroundOpacity) : drawn
	);
	const style = $derived(
		Object.entries(tokens)
			.map(([name, value]) => `${name}:${value}`)
			.join(';')
	);

	// The desktop's cover fit: everything the cover shares the column with, measured, and the
	// room left for the cover awake and at rest.
	const meta = $derived(
		Math.round(text(1.69) * PHI) + rem * META_GAP + Math.round(settings.fontSize * PHI)
	);
	const drop = $derived(cornerDrop());
	const foot = $derived(rem * PAGE_PAD + DECK_LIFT - drop);
	const stack = $derived(TITLE_BAR + rem * COLUMN_GAP * 2 + foot + meta);
	const dock = $derived(PLAYER_BAR * (split ? DOCK : DOCK_FULL));
	const fit = (tall: number, wide: number, reserve: number, ceiling: number) =>
		Math.max(
			Math.min(whole.height * tall, whole.height - reserve, whole.width * wide, ceiling),
			COVER_MIN
		);
	const near = $derived(fit(COVER_TALL, COVER_WIDE, stack + dock, COVER_MAX));
	const slack = $derived(Math.max(whole.height - stack - dock - near, 0));
	const above = $derived(TITLE_BAR + slack / 2 - COVER_LAYER_PAD);
	const far = $derived(
		Math.max(
			Math.min(fit(COVER_TALL_REST, COVER_WIDE_REST, stack, COVER_MAX_REST), near + above * 2),
			near
		)
	);
	const side = $derived(Math.round(near));
	const deck = $derived(
		Math.max(Math.min(SEEK_MAX, (whole.width - rem * (PAGE_SIDE * 2 + ROW_GAP)) / 2), 0)
	);

	/** What the pill in the corner picks from. */
	const views = $derived([
		{ id: 'artwork', label: 'Artwork', icon: 'disc-3' },
		...(settings.lyrics ? [{ id: 'lyrics', label: 'Lyrics', icon: 'mic-vocal' }] : []),
		{ id: 'queue', label: 'Queue', icon: 'list-music' }
	]);
	const screens: Record<string, string> = { lyrics: 'Lyrics', queue: 'Queue' };
	const wanted = $derived(
		settings.visualizer !== 'Off' &&
			settings.visualizerScreens.includes(panel === null ? 'Artwork' : screens[panel])
	);

	let root = $state<HTMLElement | null>(null);
	let cover = $state<HTMLElement | null>(null);
	let metaBox = $state<HTMLElement | null>(null);
	let controls = $state<HTMLElement | null>(null);
	let panelBox = $state<HTMLElement | null>(null);
	let natural = $state(0);
	let presence = $state(0);
	let reach = $state(VISUALIZER_MIN);

	$effect(() => {
		void side;
		void panel;
		void foot;
		if (!root || !metaBox) return;
		const frame = root.getBoundingClientRect();
		const line = metaBox.getBoundingClientRect();
		const scale = frame.height / whole.height || 1;
		reach = Math.max((frame.bottom - line.bottom) / scale - INSET, VISUALIZER_MIN);
	});

	/** The theme's primary, lifted or lowered until it stands out from the dark field it is drawn on. */
	function legible(color: string): string {
		const match = color.match(/hsl\((\S+) (\S+)% (\S+)%/);
		if (!match) return color;
		const lightness = Number(match[3]) / 100;
		const behind = 10 / 255;
		if (Math.abs(lightness - behind) >= CONTRAST) return color;
		const lifted = behind + CONTRAST <= 1 ? behind + CONTRAST : Math.max(behind - CONTRAST, 0);
		return `hsl(${match[1]} ${match[2]}% ${Math.round(lifted * 1000) / 10}%)`;
	}

	const accent = $derived(legible(tokens['--m-primary']));

	let awake = $state(true);
	/** How far the controls have fallen asleep, from 0 awake to 1 asleep, on the responsive spring. */
	let idle = $state(0);
	const hide = $derived(
		settings.fullscreenControls === 'Always shown'
			? 0
			: settings.fullscreenControls === 'Always hidden'
				? 1
				: idle
	);
	const lift = $derived(Math.round((far - side) / 2) * hide);
	const shift = $derived(Math.round(natural / 2) * hide);
	const presented = $derived((near + (far - near) * hide) / side);
	/** How far the leave button has faded, and how open the room it stands in is. A pill that stays moves into that room once the button is gone. */
	const leaveFade = $derived(hide > 0 ? idle : Math.min(idle / LEAVE_FADE, 1));
	const leaveRoom = $derived(hide > 0 ? 1 : Math.min((1 - idle) / (1 - LEAVE_FADE), 1));

	/** How wide the place under a clock is, from the bar's end to twice the middle of the clock's text. */
	function slot(text: string): number {
		const label = CLOCK * (settings.playerBarTimeLeft ? 4 : 3.4);
		const drawn = [...text].reduce((sum, sign) => sum + (/\d/.test(sign) ? DIGIT : COLON), 0);
		return Math.round(label * 2 - drawn);
	}

	const starts = $derived(slot(clock(player.elapsed)));
	const ends = $derived(
		slot(
			settings.playerBarTimeLeft
				? `-${clock(Math.max(player.track.length - Math.floor(player.elapsed), 0))}`
				: clock(player.track.length)
		)
	);

	const artist = $derived(artistOf(player.track.artist));

	function openAlbum() {
		if (!shelf.has(player.track.album)) return;
		route.go({ screen: 'album', id: player.track.album });
		onleave?.();
	}

	function openTitle() {
		route.go(titlePage(player.track));
		onleave?.();
	}

	function openArtist() {
		if (!artist) return;
		route.go({ screen: 'artist', id: artist.id });
		onleave?.();
	}

	const context = (event: MouseEvent) =>
		menu.at(event, `track-${player.id}`, () => trackMenu(player.track));
	const drowse = (by: number) => (by > 0.006 && by < 1 ? `blur(${DOCK_BLUR * by}px)` : undefined);

	let rest = 0;
	let last: { x: number; y: number } | null = null;
	/** Whether the pointer rests on something that keeps the controls awake. */
	let parked = false;

	function stir() {
		awake = true;
		clearTimeout(rest);
		rest = window.setTimeout(function settle() {
			if (parked) {
				rest = window.setTimeout(settle, REST);
				return;
			}
			awake = false;
		}, REST);
	}

	function hover(event: PointerEvent) {
		const travel = last ? Math.hypot(event.clientX - last.x, event.clientY - last.y) : Infinity;
		if (travel < WAKE_TRAVEL) return;
		last = { x: event.clientX, y: event.clientY };
		stir();
	}

	/** Whether the press now going on only woke the sleeping controls, so its click lands nowhere. */
	let rousing = false;

	function rouse(event: PointerEvent) {
		rousing = !awake;
		if (rousing) event.stopPropagation();
		stir();
	}

	function swallow(event: MouseEvent) {
		if (!rousing) return;
		rousing = false;
		event.stopPropagation();
		event.preventDefault();
	}

	function park(on: boolean) {
		parked = on;
		if (on) stir();
	}

	/** Leaves on Escape, as the desktop does, unless the key has a menu or a dialog to close first. */
	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || menu.open) return;
		if (!root?.closest('.app')?.querySelector('[role="dialog"]')) onleave?.();
	}

	let beat = 0;
	let sleeper = 0;
	const motion = { x: 0, v: 0 };

	$effect(() => {
		const goal = awake ? 0 : 1;
		if (still()) {
			motion.x = goal;
			motion.v = 0;
			idle = goal;
			return;
		}
		beat = performance.now();
		cancelAnimationFrame(sleeper);
		sleeper = requestAnimationFrame(function step(now) {
			const dt = Math.min((now - beat) / 1000, 0.064);
			beat = now;
			const steps = Math.max(Math.ceil(dt / (1 / 240)), 1);
			for (let i = 0; i < steps; i += 1) {
				motion.v +=
					(-RESPONSIVE.stiffness * (motion.x - goal) - RESPONSIVE.damping * motion.v) *
					(dt / steps);
				motion.x += motion.v * (dt / steps);
			}
			if (Math.abs(motion.x - goal) < 0.001 && Math.abs(motion.v) < 0.01) {
				motion.x = goal;
				motion.v = 0;
				idle = goal;
				return;
			}
			idle = Math.min(Math.max(motion.x, 0), 1);
			sleeper = requestAnimationFrame(step);
		});
		return () => cancelAnimationFrame(sleeper);
	});

	/** The window's own zoom, which every rectangle read off the page is divided by. */
	const zoom = () => (root ? root.getBoundingClientRect().width / whole.width || 1 : 1);

	/** Slides `node` from where `from` stood to where it stands now, on `spring`, and scales it along when `scaled`. */
	function fly(node: HTMLElement | null, from: DOMRect | null, spring: Spring, scaled = false) {
		if (!node || !from || still()) return;
		const to = node.getBoundingClientRect();
		const ratio = zoom();
		const dx = (from.left - to.left) / ratio;
		const dy = (from.top - to.top) / ratio;
		const grow = scaled && to.width ? from.width / to.width : 1;
		if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(grow - 1) < 0.002) return;
		const made = curve(spring);
		node.animate(
			[
				{ transform: `translate(${dx}px, ${dy}px) scale(${grow})`, transformOrigin: 'top left' },
				{ transform: 'none', transformOrigin: 'top left' }
			],
			{ duration: made.duration, easing: made.easing }
		);
	}

	/** The entrance the content a switch brings in makes, as the desktop's `entering(switching)`, on the flight spring. */
	function enter(node: HTMLElement | null) {
		if (!node || still()) return;
		const made = curve(springs.flight);
		node.animate(
			[
				{ opacity: 0, scale: '0.99', filter: 'blur(1.5px)' },
				{ opacity: 1, scale: '1', filter: 'blur(0px)' }
			],
			{ duration: made.duration, easing: made.easing }
		);
	}

	const rect = (node: HTMLElement | null) => node?.getBoundingClientRect() ?? null;

	/** Shows `next` beside the cover, flying the cover, its title and the controls to where the new layout puts them. */
	async function show(next: string | null) {
		stir();
		if (next === panel) return;
		const from = { cover: rect(cover), meta: rect(metaBox), deck: rect(controls) };
		panel = next;
		await tick();
		fly(cover, from.cover, springs.artworkFlight, true);
		fly(metaBox, from.meta, springs.flight);
		fly(controls, from.deck, springs.flight);
		if (next !== null) enter(panelBox);
	}

	/** A panel the pill closed fades out where it stood, out of the layout, while the cover takes the middle. */
	function leaving(node: Element): TransitionConfig {
		if (still()) return { duration: 0 };
		const box = node as HTMLElement;
		const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = box;
		Object.assign(box.style, {
			position: 'absolute',
			left: `${offsetLeft}px`,
			top: `${offsetTop}px`,
			width: `${offsetWidth}px`,
			height: `${offsetHeight}px`
		});
		const made = sampler(PANEL_LEAVE);
		return {
			duration: made.duration,
			css: (_t, u) => `opacity: ${1 - made.at(u)}`
		};
	}

	/** The player bar's cover in the workspace, which the big cover flies from as the player opens and back onto as it closes. */
	const barCover = () =>
		root?.closest('.app')?.querySelector<HTMLElement>('.shell:not(.full) .foot img') ?? null;

	type Place = { left: number; top: number; size: number };

	/** Where `node` stands in the window by layout, ignoring the zoom the shells move by. */
	function laid(node: HTMLElement): Place {
		const app = root?.closest('.app');
		let left = 0;
		let top = 0;
		let at: Element | null = node;
		while (at instanceof HTMLElement && at !== app) {
			left += at.offsetLeft;
			top += at.offsetTop;
			at = at.offsetParent;
		}
		return { left, top, size: node.offsetWidth };
	}

	/** Where `node` shows in the window now, scaled or not. */
	function seen(node: HTMLElement): Place {
		const app = root?.closest('.app') as HTMLElement | null;
		const frame = app?.getBoundingClientRect();
		const box = node.getBoundingClientRect();
		const ratio = frame ? frame.width / whole.width || 1 : 1;
		return {
			left: (box.left - (frame?.left ?? 0)) / ratio,
			top: (box.top - (frame?.top ?? 0)) / ratio,
			size: box.width / ratio
		};
	}

	/**
	 * Flies a copy of the cover from `from` to `to` above both shells on the artwork flight
	 * spring, its corners going from `radii[0]` to `radii[1]` pixels as seen, and keeps `hidden` out of sight
	 * until it lands. A copy that `fades` comes into view with the opening player.
	 */
	function travel(
		from: Place,
		to: Place,
		radii: [number, number],
		hidden: HTMLElement[],
		fades: boolean
	) {
		const app = root?.closest('.app') as HTMLElement | null;
		if (!app || !player.track.cover || !to.size) return;
		const copy = document.createElement('img');
		copy.src = player.track.cover;
		copy.alt = '';
		Object.assign(copy.style, {
			position: 'absolute',
			left: `${to.left}px`,
			top: `${to.top}px`,
			width: `${to.size}px`,
			height: `${to.size}px`,
			objectFit: 'cover',
			zIndex: '20',
			pointerEvents: 'none',
			transformOrigin: 'top left'
		});
		copy.style.setProperty('corner-shape', 'var(--m-corner)');
		app.append(copy);
		const made = curve(springs.artworkFlight);
		const flight = copy.animate(
			[
				{
					transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.size / to.size})`,
					borderRadius: `${radii[0] / (from.size / to.size)}px`
				},
				{ transform: 'none', borderRadius: `${radii[1]}px` }
			],
			{ duration: made.duration, easing: made.easing, fill: 'forwards' }
		);
		if (fades) {
			const shell = curve({ ...springs.shell, duration: springs.shell.duration * pace() });
			copy.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: shell.duration,
				easing: shell.easing,
				fill: 'backwards'
			});
		}
		for (const node of hidden) node.style.visibility = 'hidden';
		flight.onfinish = flight.oncancel = () => {
			copy.remove();
			for (const node of hidden) node.style.visibility = '';
		};
	}

	/** How much larger a radius draws as a smooth corner than as a round one. */
	const smooth = () =>
		parseFloat(
			getComputedStyle(root?.closest('.app') ?? document.body).getPropertyValue('--m-smooth')
		) || 1;
	/** The big cover's corners, tighter than a page's cover so a side this long does not bulge. */
	const curved = $derived(Math.min(radius() * 2, coverRadius(side)));
	/** The corners the flying cover leaves from and lands on, the player bar's and the big cover's. */
	const tight = () => coverRadius(barSide()) * smooth();
	const round = () => curved * smooth();

	/** As the player closes, its cover flies back down onto the player bar's, above the player fading out. */
	function closing(_node: Element): TransitionConfig {
		if (still()) return { duration: 0 };
		const art = cover?.querySelector<HTMLElement>('.cover');
		if (!art) return { duration: 0 };
		const from = seen(art);
		art.style.visibility = 'hidden';
		requestAnimationFrame(() => {
			const bar = barCover();
			if (bar) travel(from, laid(bar), [round(), tight()], [bar], false);
		});
		return { duration: 0 };
	}

	onMount(() => {
		stage.fullscreen = true;
		stir();
		const bar = barCover();
		const art = cover?.querySelector<HTMLElement>('.cover');
		if (still() || !bar || !art) return;
		travel(seen(bar), laid(art), [tight(), round()], [art, bar], true);
	});

	onDestroy(() => {
		stage.fullscreen = false;
		clearTimeout(rest);
	});
</script>

{#snippet pill()}
	<div role="presentation" onpointerenter={() => park(true)} onpointerleave={() => park(false)}>
		<Segmented
			options={views}
			value={panel ?? 'artwork'}
			name="Now playing views"
			named={false}
			blurred={ambient}
			onpick={(id) => show(id === 'artwork' ? null : id)}
		/>
	</div>
{/snippet}

{#snippet deckControls()}
	<div
		class="controls"
		bind:this={controls}
		style:max-width="{deck}px"
		style:opacity={hide > 0 ? 1 - hide : undefined}
		role="group"
		onpointerenter={() => park(true)}
		onpointerleave={() => park(false)}
	>
		<Timeline swell="large" />
		<div class="transport">
			<span class="tool start" style:width="{starts}px">
				{#if settings.sessionsButton && accounts.active}
					<Sessions onmembers={() => onleave?.()} />
				{/if}
			</span>
			<Transport big frosted={ambient} />
			<span class="tool end" style:width="{ends}px"><VolumeRise frosted={ambient} /></span>
		</div>
	</div>
{/snippet}

{#snippet docked(cap: number)}
	<div
		class="dock"
		style:min-height={hide >= 1 ? `${natural || cap}px` : undefined}
		style:filter={drowse(hide)}
	>
		{#if hide < 1}
			<div class="sinking" style:top="{SINK * hide}px" bind:clientHeight={natural}>
				{@render deckControls()}
			</div>
		{/if}
	</div>
{/snippet}

<svelte:window onkeydowncapture={escape} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class="fullscreen"
	{style}
	class:dark={ambient}
	class:asleep={!awake}
	bind:this={root}
	role="main"
	aria-label="Now playing"
	out:closing
	onpointermove={hover}
	onpointerdowncapture={rouse}
	onclickcapture={swallow}
	onkeydown={stir}
	onwheel={stir}
>
	{#if ambient}
		<Ambient {tint} moving={settings.ambientMotion && player.playing} paused={!sight.seen} />
	{/if}

	<div class="band"></div>

	<div class="scene" style:padding-bottom="{foot}px">
		<div class="behind" class:over={split}>
			<Visualizer
				color={accent}
				style={String(settings.visualizer)}
				playing={player.playing}
				gain={settings.visualizerAbsolute ? 1 : player.volume}
				max={reach}
				shown={wanted}
				bind:presence
			/>
			{#if presence > 0 && hide < 1}
				<div
					class="veil"
					style:height="{whole.height * VEIL}px"
					style:opacity={(1 - hide) * Math.min(presence * VEIL_LEAD, 1)}
				></div>
			{/if}
		</div>

		<div class="row" class:split>
			<div class="column" class:half={split} style:top="{shift}px">
				<div class="art" bind:this={cover} style:width="{side}px" style:height="{side}px">
					<button
						type="button"
						class="cover"
						style:scale={presented !== 1 ? presented : undefined}
						style:border-radius="calc({curved}px * var(--m-smooth, 1))"
						aria-label={shelf.get(player.track.album)?.title}
						onclick={openAlbum}
						oncontextmenu={context}
					>
						<img src={player.track.cover} alt="" />
					</button>
				</div>

				<div class="meta" bind:this={metaBox}>
					<div class="lifted" style:top="{lift}px">
						<div class="line">
							<span class="flank"></span>
							<button type="button" class="title" onclick={openTitle} oncontextmenu={context}>
								<Runout text={player.track.title} marquee />
							</button>
							<span class="flank" style:opacity={hide > 0 ? 1 - hide : undefined}>
								<Like id={player.id} small barred />
							</span>
						</div>
						<button type="button" class="artist" onclick={openArtist}>
							<Runout text={player.track.artist} marquee />
						</button>
					</div>
				</div>

				{#if split}
					{@render docked(PLAYER_BAR * DOCK)}
				{/if}
			</div>

			{#if split}
				<div class="panel" bind:this={panelBox} out:leaving>
					<Aside tab={panel ?? 'lyrics'} stripped perch={PERCH} fade={48} />
				</div>
			{/if}
		</div>

		{#if !split}
			{@render docked(PLAYER_BAR * DOCK_FULL)}
		{/if}
	</div>

	{#if idle < 1 || hide < 1}
		<div class="corner" style:bottom="{-drop}px">
			{#if hide < 1}
				<div class="sinking" style:top="{SINK * hide}px" style:opacity={1 - hide}>
					{@render pill()}
				</div>
			{/if}
			<span
				class="room"
				style:width="{LEAVE_WIDTH * leaveRoom}px"
				style:margin-left="{CORNER_GAP * leaveRoom}px"
			>
				{#if leaveFade < 1}
					<span
						class="leave"
						role="group"
						style:translate="0 {SINK * leaveFade}px"
						style:opacity={1 - leaveFade}
						onpointerenter={() => park(true)}
						onpointerleave={() => park(false)}
					>
						<Control
							icon="minimize"
							title="Leave Now playing"
							small
							barred
							frosted={ambient}
							perch="above"
							onclick={onleave}
						/>
					</span>
				{/if}
			</span>
		</div>
	{/if}
</div>

<style>
	.fullscreen {
		position: absolute;
		inset: 0;
		z-index: 8;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--m-background);
		color: var(--m-foreground);
		transform-origin: center;
	}

	.fullscreen.dark {
		color-scheme: dark;
	}

	.fullscreen.asleep,
	.fullscreen.asleep :global(*) {
		cursor: none;
	}

	.band {
		height: 36px;
		flex: none;
	}

	.scene {
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		flex-direction: column;
		gap: 17.5px;
		padding: 0 28px;
	}

	.behind {
		position: absolute;
		inset: -36px 0 0;
		pointer-events: none;
	}

	.behind.over {
		z-index: 1;
	}

	.veil {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		backdrop-filter: blur(12px);
		mask-image: linear-gradient(
			to top,
			#000,
			rgb(0 0 0 / 0.97) 25%,
			rgb(0 0 0 / 0.82) 50%,
			rgb(0 0 0 / 0.51) 75%,
			transparent
		);
	}

	.row {
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 28px;
	}

	.column {
		position: relative;
		z-index: 2;
		display: flex;
		width: 100%;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 17.5px;
	}

	.column.half {
		flex: 1;
		width: auto;
		height: 100%;
	}

	.art {
		position: relative;
		flex: none;
	}

	.cover {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		corner-shape: var(--m-corner);
		overflow: hidden;
		background: var(--m-muted);
		cursor: pointer;
	}

	.cover img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.meta {
		display: flex;
		width: 100%;
		min-width: 0;
		flex: none;
		flex-direction: column;
	}

	.lifted {
		position: relative;
		display: flex;
		width: 100%;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		gap: 3.5px;
	}

	.line {
		display: flex;
		width: 100%;
		min-width: 0;
		align-items: center;
		gap: 7px;
	}

	/* both sides are at least as wide as the heart, so a long title gives way before it does */
	.flank {
		display: flex;
		flex: 1;
		min-width: 32px;
		align-items: center;
	}

	.title,
	.artist {
		min-width: 0;
		max-width: 100%;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		line-height: 1.618;
		cursor: pointer;
	}

	.title {
		font-size: 24px;
		font-weight: 600;
		color: inherit;
	}

	.artist {
		font-size: 14px;
		color: color-mix(in srgb, var(--m-foreground) 56%, transparent);
	}

	.title:hover,
	.artist:hover {
		text-decoration: underline;
	}

	.title,
	.artist {
		text-shadow:
			0 0 2px color-mix(in srgb, var(--m-background) 45%, transparent),
			0 0 8px color-mix(in srgb, var(--m-background) 45%, transparent);
	}

	.panel {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		height: 100%;
		flex-direction: column;
	}

	.dock {
		position: relative;
		z-index: 2;
		display: flex;
		width: 100%;
		flex: none;
		align-items: flex-start;
		justify-content: center;
	}

	.sinking {
		position: relative;
		display: flex;
		width: 100%;
		justify-content: center;
	}

	.corner .sinking {
		width: auto;
	}

	.controls {
		display: flex;
		width: 100%;
		flex: none;
		flex-direction: column;
		align-items: center;
		gap: 10.5px;
	}

	.transport {
		position: relative;
		display: flex;
		width: 100%;
		justify-content: center;
	}

	.tool {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tool.start {
		left: 0;
	}

	.tool.end {
		right: 0;
	}

	.corner {
		position: absolute;
		right: 17.5px;
		z-index: 3;
		display: flex;
		height: 76px;
		align-items: center;
	}

	.room {
		position: relative;
		display: flex;
		flex: none;
		justify-content: flex-end;
		align-items: center;
	}

	.leave {
		position: relative;
		display: flex;
	}
</style>
