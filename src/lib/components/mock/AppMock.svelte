<script lang="ts">
	import { onDestroy } from 'svelte';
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

	const still = $derived(settings.motion === 'Never');
	// the desktop's `adapt`: with too little room beside both sidebars the left one steps
	// aside, and its toggle then lays it over the page instead of beside it
	const cramped = $derived(WIDTH - leftWidth - (right ? rightWidth : 0) < SNUG);
	const shown = $derived(forced ?? (left && !cramped));
	const overlays = $derived(cramped && shown);
	const docked = $derived(shown && !overlays);
	const content = $derived(WIDTH - (docked ? leftWidth + 1 : 0) - (right ? rightWidth + 1 : 0));
	const leftMax = $derived(
		Math.max(LEFT_MIN, Math.min(LEFT_MAX, WIDTH - (right ? rightWidth : 0) - SNUG))
	);
	const rightMax = $derived(Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, WIDTH - MIN_CONTENT)));

	$effect(() => {
		void cramped;
		forced = null;
	});

	function toggleLeft() {
		if (cramped) forced = !shown;
		else left = !left;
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
		settle = setTimeout(() => (fading = false), FADE + 20);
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
		if (tab === 'members') right = true;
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
		player.release();
		together.release();
		downloads.release();
		menu.close();
	});
</script>

<div class="stage" bind:clientWidth={room} style:height="{HEIGHT * scale}px">
	<div class="sizer" style:width="{WIDTH * scale}px" style:height="{HEIGHT * scale}px">
		<div
			class="app"
			bind:this={app}
			class:fading={fading && !still}
			class:still
			{style}
			style:color-scheme={scheme}
			style:--m-radius="{radius()}px"
			style:--m-left="{leftWidth}px"
			style:--m-right="{rightWidth}px"
			style:transform="scale({scale})"
		>
			{#if full}
				<Fullscreen bind:panel={stage} onleave={() => (full = false)} />
			{:else}
				<TitleBar left={shown} ontoggle={toggleLeft} bind:right />
				<div class="body">
					{#if docked}
						<Sidebar />
					{/if}
					<div
						class="sheet"
						class:left={docked}
						class:right
						class:footed={!settings.playerBarTransparent}
					>
						{#if at.screen === 'home'}
							<Home />
						{:else if at.screen === 'search'}
							<Search room={content} />
						{:else if at.screen === 'library'}
							<Library tab={at.tab ?? 'Songs'} />
						{:else if at.screen === 'history'}
							<History />
						{:else if at.screen === 'settings'}
							<Settings
								tab={at.tab ?? 'General'}
								room={content}
								onequalizer={() => route.go({ screen: 'equalizer' })}
							/>
						{:else if at.screen === 'equalizer'}
							<Equalizer />
						{:else if at.screen === 'artist'}
							<Artist id={at.id ?? 'chopin'} />
						{:else if at.screen === 'playlist'}
							<Playlist id={at.id ?? 'quiet-hours'} />
						{:else}
							<Detail id={at.id ?? 'airs'} />
						{/if}
					</div>
					{#if right && tab === 'members'}
						<Members />
					{:else if right}
						<Aside {tab} />
					{/if}
					{#if overlays}
						<button
							type="button"
							class="dismiss"
							aria-label="Close the sidebar"
							onclick={() => (forced = false)}
						></button>
						<div class="overlay"><Sidebar /></div>
					{/if}
					{#if docked}
						<Grip
							side="left"
							bind:width={leftWidth}
							min={LEFT_MIN}
							max={leftMax}
							label="Resize the sidebar"
						/>
					{/if}
					{#if right}
						<Grip
							side="right"
							bind:width={rightWidth}
							min={RIGHT_MIN}
							max={rightMax}
							label="Resize the side panel"
						/>
					{/if}
				</div>
				<PlayerBar bind:tab onfullscreen={() => (full = true)} />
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

	.body {
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		background: var(--m-sidebar);
	}

	/* the page lies on the chrome as a sheet, edged and rounded wherever a sidebar or an opaque player bar meets it, square against the window */
	.sheet {
		--corner: calc(min(var(--m-radius), 10px) * 1.5);
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		background: var(--m-background);
		border-top: 1px solid var(--m-sidebar-border);
	}

	.sheet.left {
		border-left: 1px solid var(--m-sidebar-border);
		border-top-left-radius: var(--corner);
	}

	.sheet.right {
		border-right: 1px solid var(--m-sidebar-border);
		border-top-right-radius: var(--corner);
	}

	.sheet.footed {
		border-bottom: 1px solid var(--m-sidebar-border);
	}

	.sheet.footed.left {
		border-bottom-left-radius: var(--corner);
	}

	.sheet.footed.right {
		border-bottom-right-radius: var(--corner);
	}

	.dismiss {
		position: absolute;
		inset: 0;
		z-index: 5;
		padding: 0;
		border: 0;
		background: color-mix(in srgb, var(--m-background) 35%, transparent);
		cursor: default;
		animation: fade 200ms ease;
	}

	.overlay {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		z-index: 6;
		display: flex;
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
		animation: slide 250ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@keyframes slide {
		from {
			transform: translateX(-12px);
			opacity: 0;
		}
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
