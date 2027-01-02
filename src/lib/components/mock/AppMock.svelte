<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import type { TransitionConfig } from 'svelte/transition';
	import { site } from '$lib/tint.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { systemAccent } from '$lib/mock/accent';
	import { barHeight, floats, glassy } from '$lib/mock/bar';
	import { extent, WIDE, WINDOW } from '$lib/mock/extent';
	import { reach } from '$lib/mock/packs.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { dim, palette, seeThrough } from '$lib/mock/theme';
	import { dark as isDark } from '$lib/color';
	import { route } from '$lib/mock/route.svelte';
	import { radius, settings } from '$lib/mock/settings.svelte';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { installed } from '$lib/mock/installed.svelte';
	import { library } from '$lib/mock/library.svelte';
	import { toasts } from '$lib/mock/toasts.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { panels } from '$lib/mock/panels.svelte';
	import { together } from '$lib/mock/together.svelte';
	import {
		entranceSpan,
		expoOut,
		motionVars,
		rise,
		sampler,
		springs,
		still as stilled
	} from '$lib/mock/motion';
	import { RAIL, SHELL_ZOOM, SIDEBAR_MIN, shell, Slide, snapWidth } from '$lib/mock/chrome-motion';
	import Aside from './Aside.svelte';
	import Members from './Members.svelte';
	import Menu from './Menu.svelte';
	import SessionDialogs from './SessionDialogs.svelte';
	import ThemeDialogs from './ThemeDialogs.svelte';
	import PlaylistDialog from './PlaylistDialog.svelte';
	import Fullscreen from './Fullscreen.svelte';
	import Grip from './Grip.svelte';
	import Detail from './Detail.svelte';
	import Artist from './screens/Artist.svelte';
	import Customize from './screens/Customize.svelte';
	import ArtistSongs from './screens/ArtistSongs.svelte';
	import Equalizer from './screens/Equalizer.svelte';
	import History from './screens/History.svelte';
	import Genre from './screens/Genre.svelte';
	import Home from './screens/Home.svelte';
	import Library from './screens/Library.svelte';
	import Playlist from './screens/Playlist.svelte';
	import Search from './screens/Search.svelte';
	import Settings from './screens/Settings.svelte';
	import Song from './screens/Song.svelte';
	import PlayerBar from './PlayerBar.svelte';
	import Sidebar from './Sidebar.svelte';
	import TitleBar from './TitleBar.svelte';
	import Toasts from './Toasts.svelte';

	let {
		hold = false,
		colors,
		floor = 0.62
	}: {
		/** Whether the panes stay still under the wheel until the visitor clicks in, for a window laid inline in a page the visitor is scrolling. */
		hold?: boolean;
		/** Every colour token by name, which the window wears instead of the theme picked in its settings. */
		colors?: Record<string, string>;
		/** The least the window shrinks to before its stage scrolls sideways instead. */
		floor?: number;
	} = $props();

	const FADE = 320;
	/** The sidebars' limits, as the desktop's, and the least the page between them keeps. */
	const LEFT_MAX = 400;
	const RIGHT_MIN = 240;
	const RIGHT_MAX = 560;
	/** The least room the page keeps beside an unfolded left sidebar, the desktop's `SNUG`. */
	const SNUG = 420;
	/** The least the page keeps beside the right sidebar, the desktop's `MIN_CONTENT`. */
	const MIN_CONTENT = 200;

	let left = $state(true);
	/** Whether the listener folded the left sidebar to its rail. */
	let railed = $state(false);
	let right = $state(true);
	let leftWidth = $state(195);
	let rightWidth = $state(254);
	/** The width a held grip gives its sidebar, snapped. */
	let leftDrag = $state<number | null>(null);
	let rightDrag = $state<number | null>(null);
	let room = $state(WINDOW.width);
	let tab = $state('lyrics');
	let full = $state(false);
	let stage = $state<string | null>('lyrics');
	/** Whether the player bar floats on the page clear of both sidebars. */
	let apart = $state(false);
	/** How much of each sidebar shows, partway while it slides. */
	let leftShown = $state(195);
	let rightShown = $state(254);
	/** Whether a sidebar lays itself out at the width it shows, as it does while it is resized or folds. */
	let leftMorphs = $state(false);
	let rightMorphs = $state(false);

	const at = $derived(route.now);

	const scale = $derived(Math.min(Math.max(room / WINDOW.width, floor), 1));
	/** The window's size inside, which the interface scale changes. */
	const whole = $derived(extent());

	/** The cover's colour, which the window wears once adaptive colours are turned on in its settings. */
	const tint = $derived(site.cover);
	/** The colours before a picture behind the window thins them. */
	const drawn = $derived(
		colors
			? Object.fromEntries(
					Object.entries(colors).map(([name, value]) => [`--m-${name.replaceAll('_', '-')}`, value])
				)
			: palette(
					tint,
					settings.adaptive,
					settings.theme,
					settings.systemAccent ? systemAccent() : undefined
				)
	);
	/** Whether a picture lies behind the window, which every surface then lets through. */
	const backed = $derived(!colors && !!settings.backgroundImage);
	const solid = $derived(1 - settings.backgroundOpacity);
	const tokens = $derived(backed ? seeThrough(drawn, solid) : drawn);
	const scheme = $derived(
		colors
			? isDark(colors.background)
				? 'dark'
				: 'light'
			: settings.theme === 'System'
				? undefined
				: dim(settings.theme)
					? 'dark'
					: 'light'
	);
	const style = $derived(
		Object.entries(tokens)
			.map(([name, value]) => `${name}:${value}`)
			.join(';')
	);

	const still = $derived((void settings.motion, stilled()));
	const motion = $derived((void settings.pace, motionVars()));
	/** Whether the page runs on under the player bar, a see-through one or a floating one. */
	const underlap = $derived(glassy() || floats());
	const bottom = $derived(underlap ? barHeight() : 0);
	/** How much of the sidebars' foot the bar covers, which is nothing while it floats beside them. */
	const beside = $derived(floats() && apart ? 0 : bottom);
	/** How far above the side panel's foot its floating button stands, in line with a bar floating beside it. */
	const perch = $derived(floats() && apart ? (bottom - 26) / 2 : beside + 12);
	/** Whether the window has room for anything beside the page on the right. */
	const roomy = $derived(whole.width >= WIDE);
	const rightAt = $derived(roomy ? (rightDrag ?? (right ? rightWidth : 0)) : 0);
	/** The desktop's `adapt`: with too little room beside both sidebars the left one folds. */
	const narrow = $derived(whole.width - rightAt - leftWidth < SNUG);
	const leftFull = $derived(railed || narrow ? RAIL : leftWidth);
	const leftAt = $derived(leftDrag ?? (left ? leftFull : 0));
	/** How wide each sidebar lays itself out, which what shows of it is cut from. */
	const leftSpan = $derived(leftMorphs ? Math.max(leftShown, RAIL) : leftFull);
	const rightSpan = $derived(rightMorphs ? Math.max(rightShown, RIGHT_MIN) : rightWidth);
	/** How wide the page stands once the sidebars have landed, its sheet's edges drawn over it. */
	const content = $derived(whole.width - leftAt - rightAt);
	const leftMax = $derived(Math.max(SIDEBAR_MIN, Math.min(LEFT_MAX, whole.width - rightAt - SNUG)));
	const rightMax = $derived(Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, whole.width - MIN_CONTENT)));

	const leftSlide: Slide = new Slide(195, SIDEBAR_MIN, (shown) => {
		leftShown = shown;
		if (!leftSlide.moving && leftDrag === null) leftMorphs = false;
	});
	const rightSlide: Slide = new Slide(254, RIGHT_MIN, (shown) => {
		rightShown = shown;
		if (!rightSlide.moving && rightDrag === null) rightMorphs = false;
	});

	$effect(() => {
		const next = leftAt;
		untrack(() => {
			// folding or unfolding, rather than opening or closing
			if (next && leftShown && next !== leftShown) leftMorphs = true;
			leftSlide.to(next);
		});
	});

	$effect(() => {
		const next = rightAt;
		untrack(() => rightSlide.to(next));
	});

	function dragLeft(width: number) {
		leftMorphs = true;
		leftDrag = snapWidth(narrow ? Math.min(width, RAIL) : width, RAIL, SIDEBAR_MIN);
	}

	/** Keeps what a dragged grip left the sidebar at. One dragged shut opens again as it was before. */
	function dropLeft() {
		if (leftDrag === null) return;
		if (!leftDrag) left = false;
		else if (!narrow) {
			railed = leftDrag === RAIL;
			if (!railed) leftWidth = leftDrag;
		}
		leftDrag = null;
		if (!leftSlide.moving) leftMorphs = false;
	}

	function dragRight(width: number) {
		rightMorphs = true;
		rightDrag = snapWidth(width, 0, RIGHT_MIN);
	}

	function dropRight() {
		if (rightDrag === null) return;
		if (rightDrag) rightWidth = rightDrag;
		else right = false;
		rightDrag = null;
		if (!rightSlide.moving) rightMorphs = false;
	}

	function setRight(open: boolean) {
		right = open;
	}

	/**
	 * The desktop's `show`: a player bar button opens the right sidebar on its tab, or closes it
	 * when that tab already shows, unless `keep` asks it to stay, as the desktop's `reveal`.
	 */
	function showSide(next: string, keep = false) {
		if (!roomy || (next === 'lyrics' && !settings.lyrics)) return;
		if (right && tab === next) {
			if (!keep) setRight(false);
			return;
		}
		tab = next;
		setRight(true);
	}

	// without lyrics the panel turns to the queue, and the fullscreen player to its artwork
	$effect(() => {
		if (settings.lyrics) return;
		if (tab === 'lyrics') tab = 'queue';
		if (stage === 'lyrics') stage = null;
	});

	$effect(() =>
		panels.wire({
			shows: (name) => right && tab === name,
			show: showSide,
			fullscreen: () => (full = true)
		})
	);

	let fading = $state(false);
	let settle = 0;

	$effect(() => {
		reach(settings.icons);
	});

	$effect(() => {
		void tint;
		fading = true;
		clearTimeout(settle);
		settle = window.setTimeout(() => (fading = false), FADE + 20);
		return () => clearTimeout(settle);
	});

	let app = $state<HTMLElement | null>(null);

	$effect(() => {
		menu.bind(app);
		return () => menu.bind(null);
	});

	/** Whether the visitor has clicked into the window since the pointer last came in. Until then the wheel scrolls the page, not the panes. */
	let engaged = $state(false);

	$effect(() => {
		const root = app;
		if (!root) return;
		const engage = () => (engaged = true);
		const release = () => (engaged = false);
		root.addEventListener('pointerdown', engage);
		root.addEventListener('pointerleave', release);
		return () => {
			root.removeEventListener('pointerdown', engage);
			root.removeEventListener('pointerleave', release);
		};
	});

	/** Holds every scrollable pane still while the window is not engaged, including panes that mount meanwhile, and lets them go once it is. */
	$effect(() => {
		const root = app;
		if (!root || engaged || !hold) return;
		const held = new Set<HTMLElement>();
		const freeze = (panes: Iterable<HTMLElement>) => {
			for (const pane of panes) {
				if (held.has(pane) || !pane.isConnected) continue;
				const look = getComputedStyle(pane);
				if (!/auto|scroll/.test(look.overflowX + look.overflowY)) continue;
				pane.style.overflow = 'hidden';
				held.add(pane);
			}
		};
		freeze(root.querySelectorAll<HTMLElement>('*'));
		let queued = 0;
		const fresh = new Set<HTMLElement>();
		const watch = new MutationObserver((records) => {
			for (const { addedNodes } of records)
				for (const node of addedNodes) if (node instanceof HTMLElement) fresh.add(node);
			if (!fresh.size) return;
			queued ||= requestAnimationFrame(() => {
				queued = 0;
				for (const node of fresh) {
					freeze([node]);
					freeze(node.querySelectorAll<HTMLElement>('*'));
				}
				fresh.clear();
			});
		});
		watch.observe(root, { childList: true, subtree: true });
		return () => {
			watch.disconnect();
			cancelAnimationFrame(queued);
			for (const pane of held) pane.style.removeProperty('overflow');
		};
	});

	$effect(() => {
		if (tab === 'members') untrack(() => setRight(true));
	});

	// leaving Spotify ends what Spotify Connect was doing, and signing out of every service
	// ends a Sonora Session too, as the desktop's Sessions button stops offering either
	$effect(() => {
		const service = accounts.active;
		if (service !== 'spotify') {
			together.transfer(null);
			if (together.kind === 'jam') together.leave();
		}
		if (!service && together.kind) together.leave();
	});

	$effect(() => {
		void at;
		void full;
		menu.close();
	});

	let frame = $state<HTMLElement | null>(null);

	$effect(() => (frame ? sight.watch(frame) : undefined));

	$effect(() => {
		void sight.seen;
		untrack(() => player.wake());
	});

	/**
	 * Scrolls the pane of the page under the pointer from the guard below a floating bar, which
	 * keeps the presses meant for the bar off the page's rows and lets the wheel through.
	 */
	function pass(event: WheelEvent) {
		const guard = event.currentTarget as HTMLElement;
		const under = document.elementsFromPoint(event.clientX, event.clientY);
		let pane = under.find((node) => node !== guard && guard.parentElement?.contains(node));
		for (; pane && pane !== guard.parentElement; pane = pane.parentElement ?? undefined) {
			if (pane.scrollHeight <= pane.clientHeight) continue;
			if (!/auto|scroll/.test(getComputedStyle(pane).overflowY)) continue;
			const before = pane.scrollTop;
			pane.scrollTop += event.deltaY;
			if (pane.scrollTop !== before) event.preventDefault();
			return;
		}
	}

	onMount(() => player.join());

	onDestroy(() => {
		leftSlide.stop();
		rightSlide.stop();
		together.release();
		downloads.release();
		menu.close();
		toasts.clear();
		// a dialog left up would stand over the window when the visitor comes back
		library.name(null);
		together.ask(false);
		together.show(false);
		installed.dismiss();
	});

	/**
	 * The fullscreen player opening: it fades in while it zooms up from a little smaller, on the
	 * desktop's shell spring, over the workspace it leaves.
	 */
	function zoomIn(_node: Element): TransitionConfig {
		if (stilled()) return { duration: 0 };
		const made = sampler(shell());
		return {
			duration: made.duration,
			easing: made.at,
			css: (t, u) => `opacity: ${t}; scale: ${1 - SHELL_ZOOM * u}`
		};
	}

	/** The fullscreen player fading out over the workspace at the pace its cover flies back. */
	function fadeAway(_node: Element): TransitionConfig {
		if (stilled()) return { duration: 0 };
		const made = sampler(springs.artworkFlight);
		return { duration: made.duration, easing: made.at, css: (t) => `opacity: ${t * t}` };
	}

	/** Keeps the workspace whole under the fullscreen player while that zooms in over it. */
	function stay(_node: Element): TransitionConfig {
		if (stilled()) return { duration: 0 };
		return { duration: sampler(shell()).duration };
	}

	let scrim = $state<HTMLElement | null>(null);

	/**
	 * The workspace coming back from fullscreen enters the way a page does, under a scrim of the
	 * page colour that fades off it and stops at the player bar, the desktop's `reveal_shell`.
	 */
	function reveal(_node: Element): TransitionConfig {
		if (stilled()) return { duration: 0 };
		return {
			duration: entranceSpan(),
			easing: expoOut,
			tick: (t) => {
				if (scrim) scrim.style.opacity = `${1 - t}`;
			}
		};
	}
</script>

<div
	class="stage"
	bind:this={frame}
	bind:clientWidth={room}
	style:height="{WINDOW.height * scale}px"
>
	<div
		class="sizer"
		style:width="{WINDOW.width * scale}px"
		style:height="{WINDOW.height * scale}px"
	>
		<div
			class="app"
			bind:this={app}
			class:fading={fading && !still}
			class:still
			class:backed
			style="{style};{motion}"
			style:color-scheme={scheme}
			style:--m-radius="{radius()}px"
			style:--m-right="{rightWidth}px"
			style:--m-bottom="{bottom}px"
			style:--thick={backed ? solid : undefined}
			style:width="{whole.width}px"
			style:height="{whole.height}px"
			style:font-family={settings.typeface === 'Default'
				? undefined
				: `'${settings.typeface}', Inter, system-ui, sans-serif`}
			style:transform="scale({scale * settings.interfaceScale})"
		>
			{#if backed}
				<div class="wallpaper" style:background={drawn['--m-background']} aria-hidden="true">
					<img src={settings.backgroundImage} alt="" />
				</div>
			{/if}
			{#if full}
				<div class="shell full" in:zoomIn out:fadeAway>
					<Fullscreen bind:panel={stage} onleave={() => (full = false)} />
				</div>
			{:else}
				<div class="shell" in:reveal out:stay>
					<TitleBar bind:left bind:right={() => right, setRight} />
					<div class="body">
						<div class="side left" style:width="{leftShown}px" style:--m-bottom="{beside}px">
							{#if leftAt || leftShown}
								<Sidebar width={leftSpan} />
							{/if}
						</div>
						<div class="bed">
							<div
								class="sheet"
								class:left={leftShown > 0}
								class:right={rightShown > 0}
								class:footed={!underlap}
								style:--tl="calc(var(--corner) * {Math.min(leftShown / leftSpan, 1)})"
								style:--tr="calc(var(--corner) * {Math.min(rightShown / rightSpan, 1)})"
							>
								<!-- the settings header stays put across its tabs and the equalizer, whose pages rise under it on their own -->
								{#key at.screen === 'settings' || at.screen === 'equalizer' ? 'settings' : at}
									<div class="page" in:rise>
										{#if at.screen === 'home'}
											<Home />
										{:else if at.screen === 'search'}
											<Search />
										{:else if at.screen === 'library'}
											<Library tab={at.tab ?? 'Songs'} folder={at.id} />
										{:else if at.screen === 'history'}
											<History />
										{:else if at.screen === 'settings'}
											<Settings
												tab={at.tab ?? 'General'}
												drill={at.id}
												room={content}
												onequalizer={() => route.go({ screen: 'equalizer' })}
											/>
										{:else if at.screen === 'equalizer'}
											<Equalizer room={content} />
										{:else if at.screen === 'customize'}
											<Customize />
										{:else if at.screen === 'artist'}
											<Artist id={at.id ?? 'chopin'} />
										{:else if at.screen === 'artist-songs'}
											<ArtistSongs id={at.id} favorites={at.tab === 'Favorites'} />
										{:else if at.screen === 'song'}
											<Song id={at.id ?? 'n2'} room={content} />
										{:else if at.screen === 'genre'}
											<Genre id={at.id} />
										{:else if at.screen === 'playlist'}
											<Playlist id={at.id ?? 'quiet-hours'} />
										{:else}
											<Detail id={at.id ?? 'airs'} />
										{/if}
									</div>
								{/key}
								{#if floats()}
									<span class="fade" style:height="{bottom * 2}px" aria-hidden="true"></span>
									<div
										class="guard"
										role="presentation"
										style:height="{barHeight()}px"
										onwheel={pass}
										oncontextmenu={(event) => event.preventDefault()}
									></div>
								{/if}
								<span class="edge" aria-hidden="true"></span>
							</div>
						</div>
						<div
							class="side right"
							style:width="{rightShown}px"
							style:--m-right="{rightSpan - 1}px"
							style:--m-bottom="{beside}px"
						>
							{#if rightAt || rightShown}
								{#key tab}
									<div class="tab" in:rise>
										{#if tab === 'members'}
											<Members />
										{:else}
											<Aside {tab} foot={bottom} {perch} fade={floats() ? 24 : 0} />
										{/if}
									</div>
								{/key}
							{/if}
						</div>
						{#if leftAt || leftDrag !== null}
							<Grip
								side="left"
								width={leftShown}
								stops={[0, RAIL, SIDEBAR_MIN]}
								max={leftMax}
								clear={leftShown > RAIL}
								label="Resize the sidebar"
								onresize={dragLeft}
								onsettle={dropLeft}
							/>
						{/if}
						{#if rightAt || rightDrag !== null}
							<Grip
								side="right"
								width={rightShown}
								stops={[0, RIGHT_MIN]}
								max={rightMax}
								label="Resize the side panel"
								onresize={dragRight}
								onsettle={dropRight}
							/>
						{/if}
					</div>
					<div class="foot" class:floating={underlap} class:island={floats()}>
						<PlayerBar
							sheet={{ left: leftShown, width: whole.width - leftShown - rightShown }}
							bind:apart
						/>
					</div>
					<div
						class="scrim"
						bind:this={scrim}
						style:bottom="{barHeight()}px"
						aria-hidden="true"
					></div>
				</div>
			{/if}
			<SessionDialogs />
			<ThemeDialogs />
			<PlaylistDialog />
			<Toasts foot={barHeight()} />
			<Menu width={whole.width} height={whole.height} />
		</div>
	</div>
</div>

<style>
	.stage {
		width: 100%;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
	}

	.sizer {
		margin: 0 auto;
		overflow: hidden;
	}

	.app {
		position: relative;
		display: flex;
		flex-direction: column;
		transform-origin: top left;
		overflow: hidden;
		font-size: 14px;
		line-height: 1.618;
		letter-spacing: normal;
		color: var(--m-foreground);
		background: var(--m-background);
		user-select: none;
	}

	/* a picture behind the window, over the page colour it lets through where it is clear itself */
	.wallpaper,
	.wallpaper img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.wallpaper img {
		object-fit: cover;
	}

	/* over a picture every part of the window paints its thinned colour once, so the ones that lie
	   under another go bare, and the bar's glass thins with them */
	.backed,
	.backed .body,
	.backed :global(.region) {
		background: none;
	}

	/* the pixel the panel leaves under the sheet's edge */
	.backed .tab {
		background: linear-gradient(var(--m-sidebar), var(--m-sidebar)) 0 0 / 1px 100% no-repeat;
	}

	.backed :global(.bar.glass) {
		--fill: calc(0.85 * var(--thick));
		background: color-mix(in srgb, var(--m-popover) calc(var(--fill) * 100%), transparent);
		backdrop-filter: blur(18px) saturate(calc(1 + 0.12 / (1 - var(--fill))));
	}

	/* a shell fills the window, and the fullscreen player stands over the workspace while the two
	   swap. Each shell stacks on its own, so nothing raised inside the workspace, such as its
	   floating player bar, can rise above the player fading in over it */
	.shell {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: flex;
		flex-direction: column;
	}

	.shell.full {
		z-index: 1;
	}

	.body {
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		background: var(--m-sidebar);
	}

	/* a sidebar beside the page shows as much of itself as has slid out, cut along the side facing the page */
	.side {
		position: relative;
		isolation: isolate;
		display: flex;
		flex: none;
		min-height: 0;
		overflow: hidden;
	}

	.side.left {
		justify-content: flex-end;
	}

	/* the right sidebar's edge is the sheet's, so its own border is an unseen pixel inside it */
	.side.right {
		justify-content: flex-start;
	}

	.tab {
		display: flex;
		flex: none;
		min-height: 0;
		padding-left: 1px;
		background: var(--m-sidebar);
	}

	/* holds the page's sheet, whose shadow fills what its round corners leave of the chrome */
	.bed {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
	}

	/* the page lies on the chrome as a sheet, rounded wherever a sidebar or an opaque player bar meets it and square against the window, with its edge drawn over the page */
	.sheet {
		--corner: calc(min(var(--m-radius), 10px) * 1.5 * var(--m-smooth, 1));
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		isolation: isolate;
		background: var(--m-background);
		box-shadow: 0 0 0 20px var(--m-sidebar);
		border-radius: var(--tl, 0px) var(--tr, 0px) var(--br, 0px) var(--bl, 0px);
		corner-shape: var(--m-corner);
	}

	.edge {
		position: absolute;
		inset: 0;
		z-index: 100;
		border: 0 solid var(--m-sidebar-border);
		border-top-width: 1px;
		border-radius: inherit;
		corner-shape: inherit;
		pointer-events: none;
	}

	.sheet.left .edge {
		border-left-width: 1px;
	}

	.sheet.right .edge {
		border-right-width: 1px;
	}

	.sheet.footed {
		--bl: var(--tl);
		--br: var(--tr);
	}

	.sheet.footed .edge {
		border-bottom-width: 1px;
	}

	.page {
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		padding: 0;
		transform-origin: center;
	}

	/* a see-through player bar floats over the foot of the page, which runs on under it */
	.foot {
		position: relative;
		flex: none;
	}

	.foot.floating {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 7;
	}

	.foot.island {
		pointer-events: none;
	}

	.guard {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 6;
	}

	/* the page blurs and fades under a floating bar, so it passes behind the bar rather than through it */
	.fade {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 6;
		background: color-mix(in srgb, var(--m-background) 50%, transparent);
		backdrop-filter: blur(6px);
		mask-image: linear-gradient(
			to bottom,
			transparent,
			rgb(0 0 0 / 0.16) 25%,
			rgb(0 0 0 / 0.5) 50%,
			rgb(0 0 0 / 0.84) 75%,
			#000
		);
		pointer-events: none;
	}

	.scrim {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		z-index: 8;
		background: var(--m-background);
		opacity: 0;
		pointer-events: none;
	}

	.fading,
	.fading :global(*) {
		transition:
			background-color 320ms cubic-bezier(0.33, 1, 0.68, 1),
			border-color 320ms cubic-bezier(0.33, 1, 0.68, 1),
			color 320ms cubic-bezier(0.33, 1, 0.68, 1);
	}

	.still,
	.still :global(*) {
		transition: none !important;
		animation: none !important;
	}

	@media (prefers-reduced-motion: reduce) {
		.fading,
		.fading :global(*) {
			transition: none;
		}
	}
</style>
