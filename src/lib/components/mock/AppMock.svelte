<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import type { TransitionConfig } from 'svelte/transition';
	import { site } from '$lib/tint.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { reach } from '$lib/mock/packs.svelte';
	import { dim, palette } from '$lib/mock/theme';
	import { dark as isDark } from '$lib/color';
	import { route } from '$lib/mock/route.svelte';
	import { radius, settings } from '$lib/mock/settings.svelte';
	import { ADAPTIVE, scheme as siteScheme } from '$lib/scheme.svelte';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { together } from '$lib/mock/together.svelte';
	import {
		curve,
		entranceSpan,
		expoOut,
		motionVars,
		rise,
		sampler,
		springs,
		still as stilled
	} from '$lib/mock/motion';
	import { SHELL_ZOOM, SLIDE, shell, slideTiming } from '$lib/mock/chrome-motion';
	import Aside from './Aside.svelte';
	import Members from './Members.svelte';
	import Menu from './Menu.svelte';
	import SessionDialogs from './SessionDialogs.svelte';
	import ThemeDialogs from './ThemeDialogs.svelte';
	import Fullscreen from './Fullscreen.svelte';
	import Grip from './Grip.svelte';
	import Detail from './Detail.svelte';
	import Artist from './screens/Artist.svelte';
	import Equalizer from './screens/Equalizer.svelte';
	import History from './screens/History.svelte';
	import Home from './screens/Home.svelte';
	import Library from './screens/Library.svelte';
	import Playlist from './screens/Playlist.svelte';
	import Search from './screens/Search.svelte';
	import Settings from './screens/Settings.svelte';
	import PlayerBar from './PlayerBar.svelte';
	import Sidebar from './Sidebar.svelte';
	import TitleBar from './TitleBar.svelte';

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

	const WIDTH = 1170;
	const HEIGHT = 730;
	const FADE = 320;
	/** The sidebars' limits, as the desktop's, and the least the page between them keeps. */
	const LEFT_MIN = 160;
	const LEFT_MAX = 400;
	const RIGHT_MIN = 240;
	const RIGHT_MAX = 560;
	/** The least room the page keeps beside a docked left sidebar, the desktop's `SNUG`. */
	const SNUG = 420;
	/** The least the page keeps beside the right sidebar, the desktop's `MIN_CONTENT`. */
	const MIN_CONTENT = 200;

	/** Whether the listener wants the left sidebar open, kept while the window is too cramped. */
	let left = $state(true);
	/** What the toggle chose while cramped, until the room changes again. */
	let forced = $state<boolean | null>(null);
	let right = $state(true);
	let leftWidth = $state(195);
	let rightWidth = $state(254);
	let room = $state(WIDTH);
	let tab = $state('lyrics');
	let full = $state(false);
	let stage = $state<string | null>('lyrics');
	/** How tall the player bar draws, which a see-through bar lets the page run under. */
	let barHeight = $state(76);
	/** Whether each sidebar is sliding out or back after its toggle, and so drawn while it goes. */
	let slidingLeft = $state(false);
	let slidingRight = $state(false);

	const at = $derived(route.now);

	const scale = $derived(Math.min(Math.max(room / WIDTH, floor), 1));

	/** The adaptive theme wears the site's colour, so the window and the page around it always match. */
	const tint = $derived(site.tint);
	const tokens = $derived(
		colors
			? Object.fromEntries(
					Object.entries(colors).map(([name, value]) => [`--m-${name.replaceAll('_', '-')}`, value])
				)
			: palette(tint, settings.adaptive, settings.theme)
	);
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
	/** The desktop's `player_bar_translucent`: a see-through bar wants the blur as well. */
	const underlap = $derived(settings.playerBarTransparent && settings.blur);
	// the desktop's `adapt`: with too little room beside both sidebars the left one steps
	// aside, and its toggle then lays it over the page instead of beside it
	const cramped = $derived(WIDTH - leftWidth - (right ? rightWidth : 0) < SNUG);
	const shown = $derived(forced ?? (left && !cramped));
	const overlays = $derived(cramped && shown);
	const docked = $derived(shown && !overlays);
	/** How wide the page stands once the sidebars have landed, its sheet's edges drawn over it. */
	const content = $derived(WIDTH - (docked ? leftWidth : 0) - (right ? rightWidth : 0));
	const leftMax = $derived(
		Math.max(LEFT_MIN, Math.min(LEFT_MAX, WIDTH - (right ? rightWidth : 0) - SNUG))
	);
	const rightMax = $derived(Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, WIDTH - MIN_CONTENT)));
	/** Whether a side of the sheet meets a sidebar, which rounds its corners and draws its edge there. */
	const besideLeft = $derived(docked || slidingLeft);
	const besideRight = $derived(right || slidingRight);
	const leftTiming = $derived(slidingLeft ? slideTiming('width') : undefined);
	const rightTiming = $derived(slidingRight ? slideTiming('width') : undefined);
	const sheetTiming = $derived(
		slidingLeft || slidingRight ? slideTiming('border-radius') : undefined
	);

	$effect(() => {
		void cramped;
		forced = null;
	});

	let slideTimers = { left: 0, right: 0 };

	/**
	 * Lets a sidebar slide out or back on the desktop's `SLIDE` spring. Only the listener's own
	 * toggle slides one, so an edge drag or a cramped window moves it at once.
	 */
	function slide(side: 'left' | 'right') {
		if (still) return;
		const span = Math.round(curve(SLIDE).duration) + 40;
		clearTimeout(slideTimers[side]);
		if (side === 'left') slidingLeft = true;
		else slidingRight = true;
		slideTimers[side] = window.setTimeout(() => {
			if (side === 'left') slidingLeft = false;
			else slidingRight = false;
		}, span);
	}

	function toggleLeft() {
		if (cramped) forced = !shown;
		else {
			slide('left');
			left = !left;
		}
	}

	function setRight(open: boolean) {
		if (open === right) return;
		slide('right');
		right = open;
	}

	/**
	 * The desktop's `show`: a player bar button opens the right sidebar on its tab, or closes it
	 * when that tab already shows, unless `keep` asks it to stay, as the desktop's `reveal`.
	 */
	function showSide(next: string, keep = false) {
		if (right && tab === next) {
			if (!keep) setRight(false);
			return;
		}
		tab = next;
		setRight(true);
	}

	let fading = $state(false);
	let settle = 0;

	/** The window wears the site's scheme: Sonora's adaptive theme for the adaptive one, the same built-in theme otherwise. */
	$effect(() => {
		const name = siteScheme.current;
		settings.adaptive = name === ADAPTIVE;
		settings.theme = name === ADAPTIVE ? 'Dark' : name;
	});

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
		const freeze = () => {
			for (const pane of root.querySelectorAll<HTMLElement>('*')) {
				if (held.has(pane)) continue;
				const look = getComputedStyle(pane);
				if (!/auto|scroll/.test(look.overflowX + look.overflowY)) continue;
				pane.style.overflow = 'hidden';
				held.add(pane);
			}
		};
		freeze();
		let queued = 0;
		const watch = new MutationObserver(() => {
			queued ||= requestAnimationFrame(() => {
				queued = 0;
				freeze();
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

	$effect(() => {
		player.wake();
	});

	onDestroy(() => {
		clearTimeout(slideTimers.left);
		clearTimeout(slideTimers.right);
		player.release();
		together.release();
		downloads.release();
		menu.close();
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

<div class="stage" bind:clientWidth={room} style:height="{HEIGHT * scale}px">
	<div class="sizer" style:width="{WIDTH * scale}px" style:height="{HEIGHT * scale}px">
		<div
			class="app"
			bind:this={app}
			class:fading={fading && !still}
			class:still
			style="{style};{motion}"
			style:color-scheme={scheme}
			style:--m-radius="{radius()}px"
			style:--m-left="{leftWidth}px"
			style:--m-right="{rightWidth}px"
			style:--m-bottom="{underlap ? barHeight : 0}px"
			style:transform="scale({scale})"
		>
			{#if full}
				<div class="shell full" in:zoomIn out:fadeAway>
					<Fullscreen bind:panel={stage} onleave={() => (full = false)} />
				</div>
			{:else}
				<div class="shell" in:reveal out:stay>
					<TitleBar left={shown} ontoggle={toggleLeft} bind:right={() => right, setRight} />
					<div class="body">
						<div
							class="side left"
							style:width="{docked ? leftWidth : 0}px"
							style:transition={leftTiming}
						>
							{#if docked || slidingLeft}
								<Sidebar />
							{/if}
						</div>
						<div
							class="sheet"
							class:left={besideLeft}
							class:right={besideRight}
							class:footed={!underlap}
							style:--tl={docked ? 'var(--corner)' : '0px'}
							style:--tr={right ? 'var(--corner)' : '0px'}
							style:transition={sheetTiming}
						>
							<!-- the settings header stays put across its tabs and the equalizer, whose pages rise under it on their own -->
							{#key at.screen === 'settings' || at.screen === 'equalizer' ? 'settings' : at}
								<div class="page" in:rise>
									{#if at.screen === 'home'}
										<Home />
									{:else if at.screen === 'search'}
										<Search room={content} />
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
									{:else if at.screen === 'artist'}
										<Artist id={at.id ?? 'chopin'} />
									{:else if at.screen === 'playlist'}
										<Playlist id={at.id ?? 'quiet-hours'} />
									{:else}
										<Detail id={at.id ?? 'airs'} />
									{/if}
								</div>
							{/key}
							<span class="edge" aria-hidden="true"></span>
						</div>
						<div
							class="side right"
							style:width="{right ? rightWidth : 0}px"
							style:transition={rightTiming}
							style:--m-right="{rightWidth - 1}px"
						>
							{#if right || slidingRight}
								{#key tab}
									<div class="tab" in:rise>
										{#if tab === 'members'}
											<Members />
										{:else}
											<Aside {tab} />
										{/if}
									</div>
								{/key}
							{/if}
						</div>
						{#if overlays}
							<button
								type="button"
								class="dismiss"
								aria-label="Close the sidebar"
								onclick={() => (forced = false)}
							></button>
							<div class="overlay"><Sidebar overlaid /></div>
						{/if}
						{#if docked && !slidingLeft}
							<Grip
								side="left"
								bind:width={leftWidth}
								min={LEFT_MIN}
								max={leftMax}
								label="Resize the sidebar"
							/>
						{/if}
						{#if right && !slidingRight}
							<Grip
								side="right"
								bind:width={rightWidth}
								min={RIGHT_MIN}
								max={rightMax}
								label="Resize the side panel"
							/>
						{/if}
					</div>
					<div class="foot" class:floating={underlap} bind:clientHeight={barHeight}>
						<PlayerBar {tab} open={right} onshow={showSide} onfullscreen={() => (full = true)} />
					</div>
					<div
						class="scrim"
						bind:this={scrim}
						style:bottom="{barHeight}px"
						aria-hidden="true"
					></div>
				</div>
			{/if}
			<SessionDialogs />
			<ThemeDialogs />
			<Menu width={WIDTH} height={HEIGHT} />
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
		width: 1170px;
		height: 730px;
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

	/* the page lies on the chrome as a sheet, rounded wherever a sidebar or an opaque player bar meets it and square against the window, with its edge drawn over the page */
	.sheet {
		--corner: calc(min(var(--m-radius), 10px) * 1.5);
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		isolation: isolate;
		background: var(--m-background);
		border-radius: var(--tl, 0px) var(--tr, 0px) var(--br, 0px) var(--bl, 0px);
	}

	.edge {
		position: absolute;
		inset: 0;
		z-index: 100;
		border: 0 solid var(--m-sidebar-border);
		border-top-width: 1px;
		border-radius: inherit;
		pointer-events: none;
		transition: inherit;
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

	/* the shield an overlaid sidebar lays over the page, unseen, so a click beside it closes it */
	.dismiss {
		position: absolute;
		inset: 0;
		z-index: 5;
		padding: 0;
		border: 0;
		background: none;
		cursor: default;
	}

	.overlay {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		z-index: 6;
		isolation: isolate;
		display: flex;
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
