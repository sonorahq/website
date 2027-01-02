<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import {
		corners,
		drills,
		layouts,
		lyricsSources,
		notice,
		providers,
		qualities,
		scrobblers,
		search,
		seekStyles,
		tabs,
		team,
		version,
		writingSystems,
		type Block,
		type Chip,
		type Row,
		type Scrobbler,
		type ScrobblerForm,
		type Section
	} from '$lib/mock/catalog';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { equalizer, sounds } from '$lib/mock/equalizer.svelte';
	import { installed } from '$lib/mock/installed.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { pace, press, rise, still, unfold } from '$lib/mock/motion';
	import { reach } from '$lib/mock/packs.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { tip } from '$lib/mock/tip';
	import {
		coverRadius,
		holds,
		settings,
		settingsLayout,
		settingsSearch
	} from '$lib/mock/settings.svelte';
	import { colorsOf, dim, families } from '$lib/mock/theme';
	import Logo from '../../Logo.svelte';
	import ThemeMiniature from '../../ThemeMiniature.svelte';
	import Control from '../Control.svelte';
	import Icon from '../Icon.svelte';
	import Modal from '../Modal.svelte';
	import OptionCard from '../OptionCard.svelte';
	import OptionCards from '../OptionCards.svelte';
	import Picker from '../Picker.svelte';
	import ProviderCard from '../ProviderCard.svelte';
	import ResponseSketch from '../ResponseSketch.svelte';
	import Runout from '../Runout.svelte';
	import Scrubber from '../Scrubber.svelte';
	import Segmented from '../Segmented.svelte';
	import SettingGroup from '../SettingGroup.svelte';
	import SettingRow from '../SettingRow.svelte';
	import SettingsHeader from '../SettingsHeader.svelte';
	import SettingsPreview from '../SettingsPreview.svelte';
	import Switch from '../Switch.svelte';

	let {
		tab = 'General',
		drill = undefined,
		room = 662,
		onequalizer = undefined
	}: {
		tab?: string;
		/** The drill-in page on show, such as `accounts`, which takes the place of the tab. */
		drill?: string;
		room?: number;
		onequalizer?: () => void;
	} = $props();

	/** The drill-in page under its own back link, if one is open. */
	const opened = $derived(drill && drills[drill] ? drill : null);
	const shownTab = $derived(
		opened ? drills[opened].tab : tabs.some((one) => one.id === tab) ? tab : 'General'
	);
	const layout = $derived(settingsLayout(room));
	/** The card grid's columns as the desktop's `grid`: fewer as the column narrows. */
	const columns = $derived(layout.roomy ? 4 : layout.snug ? 3 : 2);

	/** How far past the header the rows keep dissolving, as the desktop's `FADE_TAIL`. */
	const FADE_TAIL = 48;
	/** How long the setting a search opened stays lit, and how long its light takes to fade. */
	const MARK_HOLD = 1400;
	const MARK_FADE = 900;
	/** The theme rail's cards, as the desktop's `CARD`, `THUMB` and `SLICES`. */
	const CARD = 150;
	const THUMB = 96;
	const SLICES = 4;
	const PACKS = ['Lucide', 'Iconoir', 'Remix', 'Solar'];
	const SAMPLE = ['house', 'heart-filled', 'play-filled', 'shuffle', 'search'];
	const RADII: Record<string, number> = { Square: 0, Subtle: 6, Rounded: 10, Round: 20 };
	const BUFFERS = [128, 256, 512, 1024, 2048, 4096];
	/** The sleep slider: off at the left, a minute a step to two hours with the quarter hours
	 *  four steps wide, then end of track at the far right, as the desktop's. */
	const MAGNETS = [15, 30, 45, 60];
	const MAGNET = 4;
	const SLEEP_MAX = 120;
	const SLEEP_LAST = SLEEP_MAX + MAGNETS.length * (MAGNET - 1) + 1;
	const CACHE = [1, 64];
	/** The steps and bounds of the interface scale and of the two lyrics sizes. */
	const SCALE_STEP = 0.1;
	const SCALES = [0.5, 2];
	/** How strongly a chip that is on fills with the accent, at rest and under the pointer. */
	const CHIP = 'color-mix(in srgb, var(--m-primary) 24%, transparent)';
	const CHIP_HOVER = 'color-mix(in srgb, var(--m-primary) 32%, transparent)';
	/** How long the pretend browser takes to link a scrobbling service, in milliseconds. */
	const LINKING = 1600;
	/** How wide the dialog that links a scrobbling service stands. */
	const LINK_DIALOG = 560;

	const store = settings as unknown as Record<string, unknown>;
	const running = $derived(page.data.versions?.desktop?.replace(/^v/, '') ?? version);
	const locales = $derived(['System', ...(page.data.locales ?? [])]);
	const listener = { name: 'Alex Rivera', id: '31mfqtv7xk2dwrbn4hpz8ecajlyu' };

	let top = $state(128);
	let scroller = $state<HTMLElement | null>(null);
	let lit = $state<string | null>(null);
	let level = $state(0);
	let recording = $state<string | null>(null);

	onMount(() => {
		for (const pack of PACKS) reach(pack);
	});

	const searching = $derived(settingsSearch.listed.trim().length > 0);
	const shown = (row: Row) => holds(row.needs, accounts.active);
	const results = $derived(searching ? search(settingsSearch.listed, shown) : []);
	const pages: Section[] = $derived(
		opened ? [drills[opened].section] : (tabs.find((one) => one.id === shownTab)?.sections ?? [])
	);

	/** A new tab, page or list of results starts at its top, since where the last one was
	 *  scrolled to answers for nothing there. */
	$effect(() => {
		void `${shownTab}-${opened}-${searching}`;
		if (scroller) scroller.scrollTop = 0;
	});

	/** Scrolls the setting a search result opened to just under the header and lights it, the
	 *  light holding a moment and then fading out on the ease-out-quad curve. */
	$effect(() => {
		const key = settingsSearch.reveal;
		if (!key || !scroller) return;
		let frame = 0;
		tick().then(() => {
			const target = scroller?.querySelector<HTMLElement>(`[data-slot="${key}"]`);
			if (!target || !scroller) return;
			const box = target.getBoundingClientRect();
			const frame0 = scroller.getBoundingClientRect();
			const scale = frame0.height / scroller.offsetHeight || 1;
			scroller.scrollTop += (box.top - frame0.top) / scale - top - FADE_TAIL;
			settingsSearch.reveal = null;
			lit = key;
			level = 1;
			const start = performance.now();
			const fade = still() ? 0 : MARK_FADE * pace();
			const step = (now: number) => {
				const gone = now - start - MARK_HOLD;
				if (gone < 0) level = 1;
				else if (gone >= fade) {
					level = 0;
					lit = null;
					return;
				} else {
					const t = gone / fade;
					level = 1 - (1 - (1 - t) * (1 - t));
				}
				frame = requestAnimationFrame(step);
			};
			frame = requestAnimationFrame(step);
		});
		return () => cancelAnimationFrame(frame);
	});

	function go(stop: { tab: string; id?: string }) {
		settingsSearch.listed = '';
		settingsSearch.typed = '';
		route.go({ screen: 'settings', ...stop });
	}

	function open(row: Row) {
		if (row.opens === 'equalizer') return onequalizer?.();
		if (row.opens === 'customize') return route.go({ screen: 'customize' });
		if (row.opens === 'community') return installed.browse(true);
		if (row.opens && drills[row.opens]) go({ tab: drills[row.opens].tab, id: row.opens });
	}

	function flip(key: string) {
		store[key] = !store[key];
	}

	/** Whether a row stands muted with its control held, as the desktop disables a setting that
	 *  another one takes out of use. */
	function held(row: Row): boolean {
		if (row.key === 'playerBarIslandPage') return settings.playerBarIsland === 'Off';
		if (row.key === 'playerBarTransparent') return !settings.blur;
		if (row.key === 'controlsLeft') return settings.serverDecorations;
		if (row.key === 'matchRate') return true;
		return false;
	}

	/** What a row's info mark says, which follows what holds the setting back. */
	function detailOf(row: Row): string {
		if (!row.hint) return '';
		if (row.key === 'playerBarIslandPage' && held(row))
			return 'Turn on Island to choose where it stands';
		if (row.key === 'playerBarTransparent' && held(row))
			return 'Turn on Blur UI to let pages scroll underneath a frosted player bar';
		return row.detail ?? '';
	}

	function titleOf(row: Row): string {
		if (row.key === 'scrobbleProvider') return `Scrobble ${accounts.current?.name ?? ''} plays`;
		if (row.key === 'version') return `Sonora ${running}`;
		return row.title;
	}

	function drillLabel(row: Row): string {
		if (row.key === 'lyricsSources')
			return `${lyricsSources.filter((one) => !settings.lyricsOff.includes(one)).length} selected`;
		return row.label ?? '';
	}

	const sleepSlot = (minutes: number) => {
		if (minutes <= 0) return 0;
		if (minutes > SLEEP_MAX) return SLEEP_LAST;
		const before = MAGNETS.filter((magnet) => magnet < minutes).length;
		const wide = MAGNETS.includes(minutes) ? MAGNET : 1;
		return minutes + before * (MAGNET - 1) + Math.floor((wide - 1) / 2);
	};

	function sleepAt(fraction: number): number {
		const slot = Math.round(Math.min(Math.max(fraction, 0), 1) * SLEEP_LAST);
		if (slot === 0) return 0;
		if (slot === SLEEP_LAST) return SLEEP_MAX + 1;
		let first = 1;
		for (let minute = 1; minute <= SLEEP_MAX; minute++) {
			const wide = MAGNETS.includes(minute) ? MAGNET : 1;
			if (slot < first + wide) return minute;
			first += wide;
		}
		return SLEEP_MAX;
	}

	const sleepLabel = $derived(
		settings.sleepAfter === 0
			? 'Off'
			: settings.sleepAfter > SLEEP_MAX
				? 'End of track'
				: `${settings.sleepAfter} mins`
	);

	type Scale = 'interfaceScale' | 'panelLyrics' | 'fullscreenLyrics';

	function stepScale(key: Scale, by: number) {
		const [low, high] = SCALES;
		settings[key] = Math.round(Math.min(Math.max(settings[key] + by, low), high) * 10) / 10;
	}

	/** How solid the window stands, or how little of the background image shows through it. */
	const opacity = $derived(
		settings.backgroundImage ? 1 - settings.backgroundOpacity : settings.opacity
	);

	function setOpacity(to: number) {
		const share = Math.round(to * 100) / 100;
		if (settings.backgroundImage) settings.backgroundOpacity = Math.round((1 - share) * 100) / 100;
		else settings.opacity = share;
	}

	let pictures = $state<HTMLInputElement | null>(null);

	/** Lays the picked file behind the window. It stays in this tab and is never uploaded. */
	function setBackground(file: File | undefined) {
		if (settings.backgroundImage) URL.revokeObjectURL(settings.backgroundImage);
		if (file && !settings.backgroundImage) settings.backgroundOpacity = 0.3;
		settings.backgroundImage = file ? URL.createObjectURL(file) : '';
		settings.backgroundName = file?.name ?? '';
	}

	/** The scrobbling service the browser is linking, and the one whose dialog is open. */
	let linking = $state<string | null>(null);
	let prompt = $state<{ service: Scrobbler; form: ScrobblerForm } | null>(null);
	let linkTimer = 0;

	/** Starts a link. A service with nothing to type goes straight to the browser. */
	function connect(service: Scrobbler) {
		if (service.form) prompt = { service, form: service.form };
		else inBrowser(service);
	}

	function inBrowser(service: Scrobbler) {
		cancelLink();
		linking = service.id;
		linkTimer = window.setTimeout(() => {
			linking = null;
			link(service);
		}, LINKING);
	}

	function cancelLink() {
		clearTimeout(linkTimer);
		linking = null;
	}

	function link(service: Scrobbler) {
		if (!settings.linked.includes(service.id)) settings.linked = [...settings.linked, service.id];
		settings.scrobbles = { ...settings.scrobbles, [service.id]: true };
	}

	/** Links the service whose dialog is open. A key of the listener's own still signs in through the browser. */
	function submitLink() {
		if (!prompt) return;
		const { service, form } = prompt;
		prompt = null;
		if (form === service.keys) inBrowser(service);
		else link(service);
	}

	$effect(() => cancelLink);

	function stepBuffer(by: number) {
		const at = BUFFERS.indexOf(settings.buffer);
		settings.buffer = BUFFERS[Math.min(Math.max(at + by, 0), BUFFERS.length - 1)];
	}

	/** The variant each family's card names, once one of its variants was chosen. */
	let remembered = $state<Record<string, string>>({});

	$effect(() => {
		const family = families.find((one) => one.variants.includes(String(settings.theme)));
		if (family && family.variants.length > 1)
			remembered = { ...remembered, [family.id]: String(settings.theme) };
	});

	const variantOf = (family: { id: string; variants: string[] }) =>
		family.variants.includes(String(settings.theme))
			? String(settings.theme)
			: (remembered[family.id] ?? family.variants.find((name) => dim(name)) ?? family.variants[0]);

	const builtIn = (id: string) => id === 'system' || id === 'dark' || id === 'light';
	const slicesOf = (family: { id: string; variants: string[] }) =>
		family.id === 'system' ? ['Dark', 'Light'] : family.variants.slice(0, SLICES);

	function variants(family: { id: string; variants: string[] }, trigger: Element) {
		menu.from(
			trigger,
			`variants-${family.id}`,
			() => ({
				width: 170,
				items: family.variants.map((name) => ({
					id: name,
					label: name,
					checked: settings.theme === name,
					onclick: () => (settings.theme = name)
				}))
			}),
			{ align: 'start' }
		);
	}

	/** Picks a theme, which as the desktop's adaptive switch does falls back to Dark when the
	 *  adaptive theme turns on over a theme it cannot tint. */
	function adapt(on: boolean) {
		settings.adaptive = on;
		if (on && !['System', 'Dark', 'Light'].includes(String(settings.theme)))
			settings.theme = 'Dark';
	}

	let rail = $state<HTMLElement | null>(null);
	let edges = $state({ back: false, on: false, seen: [false, false] });

	function measureRail() {
		if (!rail) return;
		const back = rail.scrollLeft > 0.5;
		const on = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 0.5;
		edges = { back, on, seen: [edges.seen[0] || back, edges.seen[1] || on] };
	}

	function watch(node: HTMLElement, measure: () => void) {
		const observer = new ResizeObserver(() => measure());
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	function slide(forward: boolean) {
		if (!rail) return;
		rail.scrollBy({ left: (forward ? 1 : -1) * rail.clientWidth * 0.75, behavior: 'smooth' });
	}

	/** The groups of a section with their rules applied, and whether the untitled ones keep the
	 *  label column so their rows line up with the named ones. */
	function groupsOf(section: Section) {
		const groups = section.groups.filter((group) => holds(group.needs, accounts.active));
		return { groups, indent: groups.some((group) => group.title) };
	}

	/** The keys a shortcut answers to now, the listener's own or its default. */
	const keysOf = (row: Row) =>
		row.key in settings.keybinds ? settings.keybinds[row.key] : (row.keys ?? null);

	function record(event: KeyboardEvent) {
		if (!recording) return;
		event.preventDefault();
		event.stopPropagation();
		const bare = !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey;
		if (bare && event.key === 'Escape') return (recording = null);
		if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) return;
		const spelled = bare && event.key === 'Backspace' ? null : spell(event);
		settings.keybinds = { ...settings.keybinds, [recording]: spelled };
		recording = null;
	}

	function spell(event: KeyboardEvent): string {
		const names: Record<string, string> = {
			' ': 'space',
			ArrowLeft: 'left',
			ArrowRight: 'right',
			ArrowUp: 'up',
			ArrowDown: 'down',
			Escape: 'escape',
			Enter: 'enter',
			Backspace: 'backspace',
			Delete: 'delete',
			Tab: 'tab'
		};
		const key = names[event.key] ?? event.key.toLowerCase();
		return [event.ctrlKey && 'ctrl', event.metaKey && 'super', event.altKey && 'alt']
			.concat(event.shiftKey && key.length > 1 ? 'shift' : false)
			.filter(Boolean)
			.concat(key)
			.join('-');
	}

	/** The caps of a keystroke spelled the desktop's way, modifiers first. */
	function caps(keys: string): string[] {
		const parts = keys.endsWith('--') ? [...keys.slice(0, -2).split('-'), '-'] : keys.split('-');
		const named: Record<string, string> = {
			ctrl: 'Ctrl',
			super: 'Super',
			alt: 'Alt',
			shift: 'Shift',
			space: 'Space',
			escape: 'Esc',
			enter: 'Enter',
			tab: 'Tab',
			backspace: 'Backspace',
			delete: 'Delete',
			up: '↑',
			down: '↓',
			left: '←',
			right: '→'
		};
		return parts.map((part) => named[part] ?? part.toUpperCase());
	}

	const keybindsChanged = $derived(Object.keys(settings.keybinds).length > 0);

	function move(source: string, to: number) {
		const order = settings.lyricsOrder.filter((one) => one !== source);
		order.splice(to, 0, source);
		settings.lyricsOrder = order;
	}

	function toggleSource(source: string) {
		if (settings.lyricsOff.includes(source)) {
			settings.lyricsOff = settings.lyricsOff.filter((one) => one !== source);
			settings.lyricsOrder = [...settings.lyricsOrder, source];
		} else {
			settings.lyricsOff = [...settings.lyricsOff, source];
			settings.lyricsOrder = settings.lyricsOrder.filter((one) => one !== source);
		}
	}

	let dragged = $state<string | null>(null);
	let gap = $state<number | null>(null);

	function signIn(glyph: string) {
		if (accounts.waiting) return;
		if (accounts.stored(glyph)) accounts.use(glyph);
		else accounts.signIn(glyph);
	}

	const initials = (name: string) =>
		name
			.split(/\s+/)
			.map((part) => part[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();
</script>

<svelte:window onkeydowncapture={record} />

{#snippet button(label: string, disabled = false, icon = '', onclick = () => {})}
	<Control small variant="secondary" {label} {icon} {disabled} {onclick} />
{/snippet}

{#snippet chip(entry: Chip)}
	{@const on = Boolean(store[entry.key]) && holds(entry.needs, accounts.active)}
	{@const off = !holds(entry.needs, accounts.active)}
	<Control
		small
		variant="secondary"
		icon={entry.icon}
		label={entry.label}
		title={entry.detail}
		quiet={!on}
		tint={on ? '' : 'muted'}
		fill={on ? CHIP : ''}
		fillHover={on ? CHIP_HOVER : ''}
		selected={on}
		disabled={off}
		onclick={() => flip(entry.key)}
	/>
{/snippet}

{#snippet keycaps(keys: string)}
	<span class="keys">
		{#each caps(keys) as cap, at (at)}
			{#if cap === '←' || cap === '→'}
				{@const left = cap === '←'}
				<kbd
					><span role="img" aria-label={left ? 'Left arrow' : 'Right arrow'}>
						<Icon name={left ? 'arrow-left' : 'arrow-right'} size={13} />
					</span></kbd
				>
			{:else}
				<kbd><span>{cap}</span></kbd>
			{/if}
		{/each}
	</span>
{/snippet}

{#snippet whole(entry: Row, icon: string, aside: string)}
	<button type="button" class="whole" use:press onclick={() => open(entry)}>
		<span class="title"><Runout text={entry.title} /></span>
		{#if entry.key === 'accounts'}
			<span class="marks">
				{#each providers as one (one.glyph)}
					<span
						class="mark"
						style:color={accounts.active === one.glyph
							? one.brand || 'var(--m-foreground)'
							: accounts.stored(one.glyph)
								? 'var(--m-foreground)'
								: 'color-mix(in srgb, var(--m-muted-foreground) 30%, transparent)'}
						><Icon name={one.glyph} size={16} /></span
					>
				{/each}
				<span
					class="mark"
					style:color={accounts.active
						? 'color-mix(in srgb, var(--m-muted-foreground) 30%, transparent)'
						: 'var(--m-foreground)'}><Icon name="file-music" size={16} /></span
				>
			</span>
		{/if}
		{#if aside}<span class="aside"><Runout text={aside} /></span>{/if}
		<Icon name={icon} size={16} />
	</button>
{/snippet}

{#snippet row(entry: Row)}
	{@const off = held(entry)}
	{#if entry.control === 'drill'}
		{@render whole(entry, 'chevron-right', drillLabel(entry))}
	{:else if entry.control === 'outward'}
		{@render whole(entry, 'external-link', entry.label ?? '')}
	{:else if entry.control === 'equalizer'}
		<!-- the way into the equalizer: the row opens its page, its picker and switch work in place -->
		<div
			class="whole"
			role="button"
			tabindex="0"
			aria-label={entry.title}
			onclick={() => open(entry)}
			onkeydown={(event) => event.key === 'Enter' && open(entry)}
		>
			<span class="title">{entry.title}</span>
			<Picker
				value={equalizer.sound}
				options={sounds()}
				width={190}
				name="Sound"
				onpick={(name) => equalizer.choose(name)}
			>
				{#snippet leading()}<ResponseSketch />{/snippet}
			</Picker>
			<Switch checked={equalizer.enabled} label="Equalizer" onchange={() => equalizer.toggle()} />
			<Icon name="chevron-right" size={14} />
		</div>
	{:else if entry.control === 'block' && entry.value === 'discord'}
		<SettingsPreview kind="discord" />
	{:else if entry.control === 'chips' && entry.key === 'discordOptions'}
		<div class="chips wrap">
			{#each entry.chips ?? [] as one (one.key)}
				{#if one.needs !== 'spotifyConnect' || holds('spotifyConnect', accounts.active)}
					{@render chip(one)}
				{/if}
			{/each}
		</div>
	{:else if entry.control === 'keybind'}
		{@const keys = keysOf(entry)}
		<SettingRow title={entry.title}>
			{#if entry.key in settings.keybinds}
				<Control
					small
					icon="undo-2"
					title="Reset to default"
					onclick={() => {
						const { [entry.key]: _, ...rest } = settings.keybinds;
						settings.keybinds = rest;
					}}
				/>
			{/if}
			<button
				type="button"
				class="button"
				class:selected={recording === entry.key}
				class:muted={!keys && recording !== entry.key}
				aria-label="Change the shortcut for {entry.title}"
				use:press
				onclick={() => (recording = recording === entry.key ? null : entry.key)}
			>
				{#if recording === entry.key}Press keys…{:else if keys}{@render keycaps(keys)}{:else}Not set{/if}
			</button>
		</SettingRow>
	{:else}
		<SettingRow
			title={titleOf(entry)}
			detail={detailOf(entry)}
			disabled={off && (entry.key === 'controlsLeft' || entry.key === 'matchRate')}
			status={entry.control === 'version' ? 'Not checked yet' : ''}
			yielding={entry.control === 'field'}
		>
			{#if entry.control === 'switch'}
				<Switch
					checked={Boolean(store[entry.key]) && !(entry.key === 'playerBarTransparent' && off)}
					disabled={off}
					label={entry.title}
					onchange={() => flip(entry.key)}
				/>
			{:else if entry.control === 'picker'}
				<Picker
					value={String(store[entry.key] ?? '')}
					options={entry.key === 'language' ? locales : (entry.options ?? [])}
					width={entry.width ?? 190}
					name={entry.title}
					onpick={(value) => (store[entry.key] = value)}
				/>
			{:else if entry.control === 'picks'}
				{@const picked = store[entry.key] as string[]}
				<Picker
					value={entry.label}
					options={entry.options ?? []}
					width={entry.width ?? 190}
					sticky
					chosen={picked}
					name={entry.title}
					onpick={(value) =>
						(store[entry.key] = picked.includes(value)
							? picked.filter((one) => one !== value)
							: [...picked, value])}
				/>
			{:else if entry.control === 'segmented'}
				{#if entry.key === 'controlsLeft'}
					<Segmented
						name={entry.title}
						options={(entry.options ?? []).map((id) => ({ id, label: id }))}
						value={settings.controlsLeft ? 'Left' : 'Right'}
						disabled={off}
						onpick={(id) => (settings.controlsLeft = id === 'Left')}
					/>
				{:else}
					<Segmented
						name={entry.title}
						options={(entry.options ?? []).map((id) => ({ id, label: id }))}
						value={String(store[entry.key])}
						onpick={(id) => (store[entry.key] = id)}
					/>
				{/if}
			{:else if entry.control === 'chips'}
				<div class="chips">
					{#each entry.chips ?? [] as one (one.key)}{@render chip(one)}{/each}
				</div>
			{:else if entry.control === 'slider'}
				{#if entry.key === 'opacity'}
					<div class="slider">
						<Scrubber
							fraction={opacity}
							label={entry.title}
							empty="var(--m-muted)"
							onseek={setOpacity}
						/>
					</div>
					<span class="reading percent">{Math.round(opacity * 100)}%</span>
				{:else if entry.key === 'sleep'}
					<span class="reading sleep" class:quiet={settings.sleepAfter === 0}>{sleepLabel}</span>
					<div class="slider">
						<Scrubber
							fraction={sleepSlot(settings.sleepAfter) / SLEEP_LAST}
							label={entry.title}
							onseek={(to: number) => (settings.sleepAfter = sleepAt(to))}
						/>
					</div>
				{:else}
					<span class="reading sleep">{settings.cacheGb} GB</span>
					<div class="slider">
						<Scrubber
							fraction={(settings.cacheGb - CACHE[0]) / (CACHE[1] - CACHE[0])}
							label={entry.title}
							onseek={(to: number) =>
								(settings.cacheGb = Math.round(CACHE[0] + to * (CACHE[1] - CACHE[0])))}
						/>
					</div>
				{/if}
			{:else if entry.control === 'stepper'}
				{#if entry.key === 'buffer'}
					{@render stepper(
						String(settings.buffer),
						['Smaller buffer', 'Larger buffer'],
						() => stepBuffer(-1),
						() => stepBuffer(1),
						settings.buffer === BUFFERS[0],
						settings.buffer === BUFFERS[BUFFERS.length - 1],
						'4096'
					)}
				{:else}
					{@const key = entry.key as Scale}
					{@render stepper(
						`${Math.round(settings[key] * 100)}%`,
						key === 'interfaceScale'
							? ['Smaller interface', 'Larger interface']
							: ['Smaller text', 'Larger text'],
						() => stepScale(key, -SCALE_STEP),
						() => stepScale(key, SCALE_STEP),
						settings[key] <= SCALES[0],
						settings[key] >= SCALES[1],
						'200%'
					)}
				{/if}
			{:else if entry.control === 'font'}
				<div class="font">
					{@render stepper(
						`${settings.fontSize} px`,
						['Smaller text', 'Larger text'],
						() => (settings.fontSize = Math.max(settings.fontSize - 1, 10)),
						() => (settings.fontSize = Math.min(settings.fontSize + 1, 24)),
						settings.fontSize <= 10,
						settings.fontSize >= 24,
						'24 px'
					)}
					<span class="separator"></span>
					<Picker
						value={settings.typeface}
						options={['Default', 'Inter', 'IBM Plex Sans', 'Noto Sans', 'Ubuntu']}
						width={260}
						name="Font"
						onpick={(value) => (settings.typeface = value)}
					/>
				</div>
			{:else if entry.control === 'scripts'}
				{#if settings.romanized}
					<Picker
						value="Writing systems"
						options={writingSystems}
						sticky
						chosen={settings.scripts}
						name="Writing systems"
						onpick={(value) =>
							(settings.scripts = settings.scripts.includes(value)
								? settings.scripts.filter((one) => one !== value)
								: [...settings.scripts, value])}
					/>
				{/if}
				<Switch
					checked={settings.romanized}
					label={entry.title}
					onchange={() => flip('romanized')}
				/>
			{:else if entry.control === 'value'}
				<span class="reading plain">{settings.sampleRate} kHz</span>
			{:else if entry.control === 'version'}
				{@render button('Check for updates', false, 'refresh-cw')}
			{:else if entry.control === 'background'}
				<input
					bind:this={pictures}
					class="pictures"
					type="file"
					accept="image/*"
					aria-label={entry.title}
					tabindex="-1"
					onchange={(event) => {
						const file = event.currentTarget.files?.[0];
						if (file) setBackground(file);
						event.currentTarget.value = '';
					}}
				/>
				{#if settings.backgroundImage}
					<span class="picture">{settings.backgroundName}</span>
					<Control
						small
						icon="x"
						tint="muted"
						title="Remove the background image"
						onclick={() => setBackground(undefined)}
					/>
				{/if}
				{@render button(settings.backgroundImage ? 'Change' : (entry.label ?? ''), false, '', () =>
					pictures?.click()
				)}
			{:else if entry.control === 'field'}
				<form class="field" onsubmit={(event) => event.preventDefault()}>
					<input
						placeholder={entry.label}
						aria-label={entry.title}
						value={String(store[entry.key] ?? '')}
						oninput={(event) => (store[entry.key] = event.currentTarget.value)}
					/>
					{@render button('Save')}
				</form>
			{:else if entry.control === 'button'}
				{#if entry.key === 'keybindsReset'}
					{@render button(entry.label ?? '', !keybindsChanged, '', () => (settings.keybinds = {}))}
				{:else}
					{#if entry.value}<span class="reading">{entry.value}</span>{/if}
					{@render button(entry.label ?? '')}
				{/if}
			{/if}
		</SettingRow>
	{/if}
{/snippet}

{#snippet stepper(
	value: string,
	names: [string, string],
	lower: () => void,
	higher: () => void,
	lowest: boolean,
	highest: boolean,
	widest: string
)}
	<div class="stepper" role="group">
		<Control
			small
			variant="secondary"
			icon="minus"
			name={names[0]}
			disabled={lowest}
			onclick={lower}
		/>
		<span class="steady"><span class="ghost">{widest}</span><span>{value}</span></span>
		<Control
			small
			variant="secondary"
			icon="plus"
			name={names[1]}
			disabled={highest}
			onclick={higher}
		/>
	</div>
{/snippet}

{#snippet cards(kind: Block)}
	{#if kind === 'theme'}
		<div class="rail-wrap" style:--arrow-fade="{160 * pace()}ms">
			<div class="rail" bind:this={rail} onscroll={measureRail} use:watch={measureRail}>
				{#each [...families, ...installed.families] as family (family.id)}
					{@const picked = variantOf(family)}
					{@const chosen = family.variants.includes(String(settings.theme))}
					{@const locked = settings.adaptive && !builtIn(family.id)}
					{@const several = family.variants.length > 1}
					<OptionCard
						width={CARD}
						height={THUMB}
						label={several ? picked : family.label}
						selected={chosen}
						disabled={locked}
						tooltip={locked ? 'This theme can be applied only when adaptive theme is disabled' : ''}
						variants={several}
						onpick={() => (settings.theme = picked)}
						onvariants={(trigger) => variants(family, trigger)}
						ondelete={'installed' in family ? () => installed.confirmDelete(family.id) : undefined}
					>
						{#snippet thumb()}
							{#each slicesOf(family) as variant, at (variant)}
								{@const count = slicesOf(family).length}
								<span
									class="slice"
									style:clip-path="inset(0 {100 - ((at + 1) / count) * 100}% 0 {(at / count) *
										100}%)"
								>
									<ThemeMiniature colors={colorsOf(variant)} />
								</span>
							{/each}
						{/snippet}
					</OptionCard>
				{/each}
				<OptionCard width={CARD} height={THUMB} label="Open folder" dashed onpick={() => {}}>
					{#snippet thumb()}
						<span class="center muted"><Icon name="folder-plus" size={18} /></span>
					{/snippet}
				</OptionCard>
			</div>
			{#each [false, true] as forward (forward)}
				{#if edges.seen[Number(forward)]}
					{@const wanted = forward ? edges.on : edges.back}
					<button
						type="button"
						class="arrow"
						class:forward
						class:wanted
						aria-label={forward ? 'Scroll forward' : 'Scroll back'}
						tabindex={wanted ? 0 : -1}
						onclick={() => slide(forward)}
						><Icon name={forward ? 'chevron-right' : 'chevron-left'} size={14} /></button
					>
				{/if}
			{/each}
		</div>
	{:else if kind === 'icons'}
		<OptionCards
			options={PACKS.map((id) => ({ id, label: id }))}
			{columns}
			height={57}
			chosen={(option) => settings.icons === option.id}
			onpick={(option) => (settings.icons = option.id)}
		>
			{#snippet thumb(option)}
				<span class="center glyphs">
					{#each SAMPLE as name (name)}<Icon {name} pack={option.id} size={14} />{/each}
				</span>
			{/snippet}
		</OptionCards>
	{:else if kind === 'corners'}
		<OptionCards
			options={corners.map((id) => ({ id, label: id }))}
			{columns}
			chosen={(option) => settings.corners === option.id}
			onpick={(option) => (settings.corners = option.id)}
		>
			{#snippet thumb(option)}
				<span class="corner" style:--round="{RADII[option.id] ?? 10}px"></span>
			{/snippet}
		</OptionCards>
	{:else if kind === 'layout'}
		{@const island = settings.playerBarIsland !== 'Off'}
		<OptionCards
			options={layouts.map((id) => ({ id, label: id }))}
			{columns}
			height={83}
			chosen={(option) => settings.playerBar === option.id}
			disabled={(option) => island && option.id === 'Compact'}
			tooltip={(option) =>
				island && option.id === 'Compact'
					? 'The island is already as low as Compact. Turn off Island to use it'
					: ''}
			onpick={(option) => (settings.playerBar = option.id)}
		>
			{#snippet thumb(option)}
				{@const floating = island && option.id !== 'Compact'}
				<span class="sketch {option.id.toLowerCase()}" class:floating>
					<i class="tile" style="left:5%;top:10%;width:35%;height:5%"></i>
					{#each [0, 1, 2, 3] as at (at)}
						<i class="tile shelf" style="left:{5 + at * 24}%;top:28%;width:18%;height:72%"></i>
					{/each}
					{#if floating}<i class="fade"></i>{/if}
					<span class="panel" class:frosted={settings.playerBarTransparent}>
						{#if option.id === 'Classic'}
							<span class="side"><i class="art"></i>{@render lines(false)}</span>
							<span class="middle">{@render transport()}<i class="seek"><b></b></i></span>
							<span class="side end"><i class="sound"></i></span>
						{:else if option.id === 'Centered'}
							<span class="side"><i class="art"></i>{@render transport()}</span>
							<span class="middle">{@render lines(true)}<i class="seek"><b></b></i></span>
							<span class="side end"><i class="sound"></i></span>
						{:else if option.id === 'Compact'}
							<i class="art"></i>
							<span class="narrow">{@render lines(false)}</span>
							{@render transport()}
							<span class="grow"><i class="seek"><b></b></i></span>
							<span class="narrow end"><i class="sound full"></i></span>
						{:else}
							{@render transport()}
							<span class="grow stack">
								<span class="side"><i class="art small"></i>{@render lines(false)}</span>
								<i class="seek"><b></b></i>
							</span>
							{@render transport()}
						{/if}
					</span>
				</span>
			{/snippet}
		</OptionCards>
	{:else if kind === 'seek'}
		<OptionCards
			options={seekStyles.map((id) => ({ id, label: id }))}
			columns={2}
			height={57}
			chosen={(option) => settings.seekBarStyle === option.id}
			onpick={(option) => (settings.seekBarStyle = option.id)}
		>
			{#snippet thumb(option)}
				<span class="center seek-sketch">
					<i class="clock"></i>
					<span class="seek-line {option.id.toLowerCase()}"><b></b></span>
					<i class="clock"></i>
				</span>
			{/snippet}
		</OptionCards>
	{:else if kind === 'quality'}
		<OptionCards
			options={qualities.map((one) => ({ id: one.id, label: one.id, detail: one.detail }))}
			columns={Math.max(qualities.length, columns)}
			chosen={(option) => settings.streamQuality === option.id}
			onpick={(option) => (settings.streamQuality = option.id)}
		>
			{#snippet thumb(option)}
				{@const rank = qualities.findIndex((one) => one.id === option.id)}
				<span class="signal">
					{#each qualities as _, step (step)}
						<i
							class:lit={step <= rank}
							style:height="{(0.2 + (0.5 * (step + 1)) / qualities.length) * 100}%"
						></i>
					{/each}
				</span>
			{/snippet}
		</OptionCards>
	{:else if kind === 'accounts'}
		<div class="providers" class:single={!layout.snug}>
			{#each providers as one (one.glyph)}
				{@const active = accounts.active === one.glyph}
				{@const kept = accounts.stored(one.glyph)}
				{@const waiting = accounts.waiting === one.glyph}
				<ProviderCard
					glyph={one.glyph}
					brand={one.brand}
					name={one.name}
					{active}
					stored={kept || waiting}
					status={active ? 'In use' : kept ? 'Signed in' : ''}
					offer={one.guest && !kept ? 'Guest / Sign in' : 'Sign in'}
					onpress={active || waiting ? undefined : () => signIn(one.glyph)}
				>
					{#snippet trailing()}
						{#if waiting}
							{@render button('Cancel', false, '', () => accounts.cancel())}
						{:else if kept}
							<span class="leave" class:shown={active}>
								<Control
									small
									icon="log-out"
									title="Sign out"
									onclick={(event) => {
										event.stopPropagation();
										accounts.signOut(one.glyph);
									}}
								/>
							</span>
						{/if}
					{/snippet}
				</ProviderCard>
			{/each}
			<ProviderCard
				glyph="file-music"
				name="Offline"
				active={!accounts.active}
				stored
				onpress={undefined}
			/>
		</div>
	{:else if kind === 'scrobbles'}
		<div class="providers" class:single={!layout.snug}>
			{#each scrobblers as one (one.id)}
				{@const linked = settings.linked.includes(one.id)}
				{@const waiting = !linked && linking === one.id}
				{@const on = linked && (settings.scrobbles[one.id] ?? false)}
				<ProviderCard
					glyph={one.id}
					brand={one.brand}
					name={one.name}
					active={on}
					stored={linked || waiting}
					status={waiting ? 'Waiting for your browser…' : linked ? one.status : ''}
					offer="Connect"
					onpress={linked || waiting ? undefined : () => connect(one)}
				>
					{#snippet tools()}
						{#if one.keys}
							{@const form = one.keys}
							<Control
								small
								icon="key"
								tint="muted"
								title="Use your own API key"
								onclick={(event) => {
									event.stopPropagation();
									prompt = { service: one, form };
								}}
							/>
						{/if}
					{/snippet}
					{#snippet trailing()}
						{#if waiting}
							{@render button('Cancel', false, '', cancelLink)}
						{:else if linked}
							<Control
								small
								icon="log-out"
								tint="muted"
								title="Disconnect"
								onclick={() => (settings.linked = settings.linked.filter((id) => id !== one.id))}
							/>
							<Switch
								checked={on}
								label={one.name}
								onchange={(value) =>
									(settings.scrobbles = { ...settings.scrobbles, [one.id]: value })}
							/>
						{/if}
					{/snippet}
				</ProviderCard>
			{/each}
		</div>
	{:else if kind === 'priority'}
		<div
			class="sources"
			role="list"
			aria-label="Priority"
			ondragleave={(event) =>
				!event.currentTarget.contains(event.relatedTarget as Node) && (gap = null)}
		>
			{#each settings.lyricsOrder as source, at (source)}
				<div
					class="source"
					role="listitem"
					aria-label={source}
					draggable="true"
					class:above={gap === at}
					class:below={gap === settings.lyricsOrder.length &&
						at === settings.lyricsOrder.length - 1}
					ondragstart={() => (dragged = source)}
					ondragend={() => {
						dragged = null;
						gap = null;
					}}
					ondragover={(event) => {
						event.preventDefault();
						const box = event.currentTarget.getBoundingClientRect();
						const next = event.clientY > box.top + box.height / 2 ? at + 1 : at;
						const from = dragged ? settings.lyricsOrder.indexOf(dragged) : -1;
						gap = next === from || next === from + 1 ? null : next;
					}}
					ondrop={() => {
						if (dragged && gap !== null) {
							const from = settings.lyricsOrder.indexOf(dragged);
							move(dragged, gap > from ? gap - 1 : gap);
						}
						gap = null;
					}}
				>
					<span class="grip"><Icon name="grip-vertical" size={16} /></span>
					<span class="rank">{at + 1}</span>
					<span class="name">{source}</span>
					<Switch checked label={source} onchange={() => toggleSource(source)} />
				</div>
			{/each}
			{#each settings.lyricsOff as source (source)}
				<div class="source off" role="listitem" aria-label={source}>
					<span class="name">{source}</span>
					<Switch checked={false} label={source} onchange={() => toggleSource(source)} />
				</div>
			{/each}
		</div>
	{:else if kind === 'folders'}
		<div class="folder">
			<span class="path">/home/alex/Music</span>
			<Control small icon="folder" tint="muted" title="Open folder" />
			<span class="grow"></span>
			<Control small icon="trash-2" title="Remove folder" />
		</div>
		<div class="tools">
			<Control small variant="filled" icon="folder-plus" label="Add folder" />
			{@render button('Update metadata', false, 'file-music')}
			{@render button('Rescan', false, 'refresh-cw')}
		</div>
	{:else if kind === 'stations'}
		<p class="vacant">No stations yet</p>
		<div class="tools">
			<Control small variant="filled" icon="plus" label="New station" />
			{@render button('Import stations', false, 'file-music')}
		</div>
	{/if}
{/snippet}

{#snippet lines(centered: boolean)}
	<span class="lines" class:centered><i class="title"></i><i class="line"></i></span>
{/snippet}

{#snippet transport()}
	<span class="transport"><i></i><i></i><i></i></span>
{/snippet}

{#snippet group(entry: { title?: string; cards?: Block; rows: Row[] }, indent: boolean)}
	{@const rows = entry.rows.filter(shown)}
	<SettingGroup label={entry.title} {indent} centred={!entry.cards} roomy={layout.roomy}>
		<div class="body">
			{#if entry.cards}
				<div class="slot" data-slot={entry.cards} style:--lit={lit === entry.cards ? level : 0}>
					{@render cards(entry.cards)}
				</div>
			{/if}
			{#if rows.length}
				<div class="rows" class:carded={!!entry.cards}>
					{#each rows as one (one.key)}
						<div
							class="slot"
							data-slot={one.key}
							style:--lit={lit === one.key ? level : 0}
							transition:unfold
						>
							{@render row(one)}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</SettingGroup>
{/snippet}

{#snippet sectionBody(section: Section)}
	{@const { groups, indent } = groupsOf(section)}
	<div class="stack">
		{#if section.header === 'profile'}
			<div class="profile">
				{#if accounts.current}
					<span class="face">{initials(listener.name)}</span>
					<div class="who">
						<span class="display">{listener.name}</span>
						<span class="handle">{accounts.current.name} · {listener.id}</span>
					</div>
				{:else}
					<span class="face"><Icon name="file-music" size={24} /></span>
					<div class="who">
						<span class="display">Offline</span>
						<span class="handle">/home/alex/Music</span>
					</div>
				{/if}
			</div>
		{:else if section.header === 'mark'}
			<div class="mark-row">
				<span class="emblem"><Logo size={70} /></span>
				<h2 class="headline">Sonora</h2>
			</div>
		{/if}
		{#if section.preview === 'now-playing' && layout.roomy}
			<div class="beside">
				<div class="preview-side" style:width="{Math.round(layout.width * 0.38)}px">
					<SettingsPreview kind="now-playing" width={Math.round(layout.width * 0.38)} />
				</div>
				{@render groupList(groups, indent)}
			</div>
		{:else}
			{#if section.preview}<SettingsPreview kind={section.preview} width={layout.width} />{/if}
			{@render groupList(groups, indent, section.footer)}
		{/if}
	</div>
{/snippet}

{#snippet groupList(
	groups: Section['groups'],
	indent: boolean,
	footer: string | undefined = undefined
)}
	<div class="groups">
		{#each groups as one, at (one.title ?? `untitled-${at}`)}
			<div class="group" class:ruled={at > 0} transition:unfold>{@render group(one, indent)}</div>
		{/each}
		{#if footer === 'about'}
			<div class="group ruled">
				<SettingGroup label="Built with ♥ by" indent centred={false} roomy={layout.roomy}>
					<div class="team">
						<div class="members">
							{#each team as member (member.login)}
								<a
									class="member"
									href="https://github.com/{member.login}"
									target="_blank"
									rel="noreferrer"
									aria-label="{member.login}, {member.role}"
									use:tip={member.role}
								>
									<img
										class="avatar"
										src="https://github.com/{member.login}.png?size=96"
										width="41"
										height="41"
										alt=""
									/>
									<span class="login">{member.login}</span>
								</a>
							{/each}
						</div>
						<a
							class="others"
							href="https://github.com/sonorahq/sonora/graphs/contributors"
							target="_blank"
							rel="noreferrer"
						>
							<span class="faces">
								{#each [0, 1, 2, 3, 4, 5] as at (at)}<i style:--hue={at * 57}></i>{/each}
							</span>
							and 106 other contributors
						</a>
						<a class="button muted ai" href="/docs/ai">
							Learn how we use AI in development <Icon name="external-link" size={16} />
						</a>
					</div>
				</SettingGroup>
			</div>
			<div class="group ruled">
				<SettingGroup indent roomy={layout.roomy}><p class="notice">{notice}</p></SettingGroup>
			</div>
		{/if}
	</div>
{/snippet}

<div class="settings" style:--m-top="{top}px">
	<div class="screen" bind:this={scroller}>
		{#key `${shownTab}-${opened}-${searching}`}
			<div class="column" style:width="{layout.width}px" style:padding-top="{top}px" in:rise>
				<div class="head">
					{#if opened}
						<span class="back">
							<Control
								small
								icon="chevron-left"
								label={drills[opened].tab}
								tint="muted"
								onclick={() => go({ tab: drills[opened].tab })}
							/>
						</span>
					{/if}
					<div class="title-line">
						<h1 class="headline">{searching ? 'Search results' : pages[0]?.title}</h1>
						{#if !searching && !opened && pages[0]?.trailing === 'discord'}
							<Switch
								checked={settings.discord}
								label="Show on Discord"
								onchange={() => flip('discord')}
							/>
						{/if}
					</div>
				</div>
				{#if searching}
					{#if results.length}
						<div class="results">
							{#each results as hit (`${hit.tab}-${hit.drill}-${hit.row.key}`)}
								<button
									type="button"
									class="result"
									use:press
									onclick={() => {
										settingsSearch.reveal = hit.row.key;
										go({ tab: hit.tab, id: hit.drill ?? undefined });
									}}
								>
									<span class="tile" style:--tile="{coverRadius(36)}px"
										><Icon
											name={tabs.find((one) => one.id === hit.tab)?.icon ?? 'settings'}
										/></span
									>
									<span class="words">
										<span class="name">{hit.row.title}</span>
										<span class="place">{hit.place}</span>
									</span>
								</button>
							{/each}
						</div>
					{:else}
						<div class="vacancy"><Icon name="search" size={24} /><span>No matches</span></div>
					{/if}
				{:else}
					<div class="sections">
						{#each pages as section, at (section.id)}
							<section>
								{#if at > 0}
									<div class="title-line section-title" data-slot={section.id}>
										<h1 class="headline">{section.title}</h1>
										{#if section.trailing === 'discord'}
											<Switch
												checked={settings.discord}
												label="Show on Discord"
												onchange={() => flip('discord')}
											/>
										{/if}
									</div>
								{/if}
								{@render sectionBody(section)}
							</section>
						{/each}
					</div>
				{/if}
			</div>
		{/key}
	</div>
	<SettingsHeader {room} tab={shownTab} bind:height={top} />
	{#if prompt}
		{@const { service, form } = prompt}
		<Modal
			title="Connect {service.name}"
			detail={form.detail}
			width={LINK_DIALOG}
			ondismiss={() => (prompt = null)}
		>
			{#snippet body()}
				<form
					id="link-form"
					class="link-form"
					onsubmit={(event) => {
						event.preventDefault();
						submitLink();
					}}
				>
					{#each form.fields as field, at (field.label)}
						<!-- svelte-ignore a11y_autofocus -->
						<input
							class="input"
							class:secret={field.secret}
							placeholder={field.label}
							aria-label={field.label}
							autocomplete="off"
							autofocus={at === 0}
						/>
					{/each}
					<button type="submit" hidden aria-label="Connect"></button>
				</form>
			{/snippet}
			{#snippet actions()}
				{#if form.request}
					<Control
						label={form.request}
						onclick={() => window.open(form.href, '_blank', 'noopener')}
					/>
				{/if}
				<Control label="Cancel" onclick={() => (prompt = null)} />
				<Control variant="filled" label="Connect" onclick={submitLink} />
			{/snippet}
		</Modal>
	{/if}
</div>

<style>
	.settings {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
	}

	/* the rows dissolve into the header's blur and come out of the haze sharp past its tail,
	   easing in and out at both ends */
	.screen {
		--fade: calc(var(--m-top) + 48px);
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		overflow-y: auto;
		mask-image: linear-gradient(
			to bottom,
			transparent 0,
			rgb(0 0 0 / 0.04) calc(var(--fade) * 0.125),
			rgb(0 0 0 / 0.16) calc(var(--fade) * 0.25),
			rgb(0 0 0 / 0.32) calc(var(--fade) * 0.375),
			rgb(0 0 0 / 0.5) calc(var(--fade) * 0.5),
			rgb(0 0 0 / 0.68) calc(var(--fade) * 0.625),
			rgb(0 0 0 / 0.84) calc(var(--fade) * 0.75),
			rgb(0 0 0 / 0.96) calc(var(--fade) * 0.875),
			#000 var(--fade)
		);
	}

	.column {
		display: flex;
		flex: none;
		flex-direction: column;
		padding-bottom: calc(48px + var(--m-bottom, 0px));
	}

	.head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		margin-bottom: 24px;
	}

	.back {
		display: flex;
		margin-left: -8px;
	}

	.title-line {
		display: flex;
		width: 100%;
		height: 36px;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}

	.headline {
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		line-height: 1.2;
	}

	.sections,
	.stack {
		display: flex;
		flex-direction: column;
		gap: 40px;
	}

	.section-title {
		margin-bottom: 24px;
	}

	.groups {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
	}

	.group.ruled {
		margin-top: 8px;
		padding-top: 8px;
		border-top: 1px solid var(--m-border);
	}

	.body {
		display: flex;
		flex-direction: column;
	}

	.rows {
		display: flex;
		flex-direction: column;
	}

	.rows.carded {
		margin-top: 10.5px;
	}

	/* a search result's setting stays lit for a moment, the light reaching a little past the column */
	.slot {
		position: relative;
	}

	.slot::before {
		position: absolute;
		inset: 0 -10.5px;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: var(--m-table-active);
		opacity: var(--lit);
		content: '';
		pointer-events: none;
	}

	.beside {
		display: flex;
		align-items: flex-start;
		gap: 24px;
	}

	.preview-side {
		flex: none;
	}

	.title {
		display: flex;
		min-width: 0;
	}

	/* a row that is one button from edge to edge, its hover reaching a little past the column */
	.whole {
		position: relative;
		display: flex;
		width: calc(100% + 21px);
		height: 52px;
		align-items: center;
		gap: 10.5px;
		margin: 0 -10.5px;
		padding: 0 10.5px;
		border: 0;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: transparent;
		color: var(--m-foreground);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.whole:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.whole .title {
		flex: 1;
	}

	.whole > :global(svg) {
		color: var(--m-foreground);
	}

	div.whole > :global(svg) {
		color: var(--m-muted-foreground);
	}

	.aside {
		display: flex;
		flex: none;
		max-width: 50%;
		font-size: 13px;
		color: var(--m-muted-foreground);
	}

	.marks {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}

	.mark {
		display: flex;
	}

	/* a plain ghost button, for what a `Control` cannot hold */
	.button {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 4px;
		height: 26px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: transparent;
		color: var(--m-foreground);
		font: inherit;
		font-size: 13px;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.button:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.button.selected {
		background: var(--m-secondary-active);
	}

	.button.muted {
		color: var(--m-muted-foreground);
	}

	.chips {
		display: flex;
		align-items: center;
		gap: 7px;
	}

	.chips.wrap {
		flex-wrap: wrap;
		padding-top: 8px;
	}

	.pictures {
		display: none;
	}

	.picture {
		max-width: 140px;
		overflow: hidden;
		color: var(--m-muted-foreground);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.slider {
		width: 140px;
	}

	.reading {
		flex: none;
		font-size: 13px;
		color: var(--m-muted-foreground);
		white-space: nowrap;
	}

	.reading.plain {
		font-size: 14px;
		color: var(--m-foreground);
	}

	.reading.percent {
		width: 48px;
		font-size: 14px;
		color: var(--m-foreground);
		text-align: right;
	}

	.reading.sleep {
		width: 98px;
		margin-right: 3.5px;
		font-size: 14px;
		color: var(--m-foreground);
		text-align: right;
	}

	.reading.sleep.quiet {
		color: var(--m-muted-foreground);
	}

	.stepper {
		display: flex;
		align-items: center;
		gap: 7px;
	}

	/* the value keeps the width of its widest reading, so the buttons never shift */
	.steady {
		display: grid;
		justify-items: center;
		font-variant-numeric: tabular-nums;
	}

	.steady > span {
		grid-area: 1 / 1;
	}

	.steady .ghost {
		visibility: hidden;
	}

	.font {
		display: flex;
		align-items: center;
		gap: 10.5px;
	}

	.separator {
		width: 1px;
		height: 18px;
		background: var(--m-border);
	}

	.field {
		display: flex;
		flex: 1;
		min-width: 0;
		max-width: 260px;
		align-items: center;
		gap: 7px;
		margin: 0;
	}

	/* the desktop's text field, a quiet capsule that grows a ring while it has the focus */
	.field input,
	.input {
		flex: 1;
		min-width: 0;
		height: 26px;
		padding: 0 10.5px 0 14px;
		border: 1px solid transparent;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		color: var(--m-foreground);
		font: inherit;
		outline: none;
		transition:
			border-color var(--m-control) var(--m-ease-in-out),
			box-shadow var(--m-control) var(--m-ease-in-out);
	}

	.input {
		flex: none;
		height: 36px;
	}

	/* dots without a password field, which would have the browser offer to save what is typed */
	.input.secret:not(:placeholder-shown) {
		-webkit-text-security: disc;
	}

	.field input:focus,
	.input:focus {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	.field input::placeholder,
	.input::placeholder {
		color: var(--m-muted-foreground);
	}

	.link-form {
		display: flex;
		flex-direction: column;
		gap: 14px;
		margin: 0;
	}

	.keys {
		display: flex;
		align-items: center;
		gap: 2px;
	}

	/* a key cap: its face over a deeper side, which is what makes it read as a key */
	kbd {
		--cap: calc(max(var(--m-radius) - 4.5px, 0px));
		display: flex;
		min-width: 23px;
		height: 23.4px;
		padding: 1px 1px 3px;
		border-radius: calc(min(var(--cap), 11.7px) * var(--m-smooth));
		corner-shape: var(--m-corner);
		background: linear-gradient(var(--m-border), var(--m-border)) var(--m-background);
		font: inherit;
		font-size: 12px;
		font-weight: 500;
	}

	kbd span {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		padding: 0 4px;
		border-radius: calc(max(min(var(--cap), 11.7px) - 1px, 0px) * var(--m-smooth));
		corner-shape: var(--m-corner);
		background: var(--m-secondary);
	}

	.rail-wrap {
		position: relative;
	}

	/* the rail reaches past the column by its fade on both sides and pads its cards back in */
	.rail {
		display: flex;
		gap: 10.5px;
		margin: 0 -48px;
		padding: 8px 48px;
		overflow-x: auto;
		scrollbar-width: none;
		mask-image: linear-gradient(
			to right,
			transparent,
			#000 48px,
			#000 calc(100% - 48px),
			transparent
		);
	}

	.rail::-webkit-scrollbar {
		display: none;
	}

	.rail > :global(*) {
		flex: none;
	}

	.arrow {
		position: absolute;
		top: calc(8px + 48px - 14px);
		left: -14px;
		z-index: 2;
		display: flex;
		width: 28px;
		height: 28px;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--m-border);
		border-radius: 50%;
		background: var(--m-secondary);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
		color: var(--m-foreground);
		opacity: 0;
		pointer-events: none;
		cursor: pointer;
		transition:
			opacity var(--arrow-fade) var(--m-ease-out-cubic),
			background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.arrow.forward {
		right: -14px;
		left: auto;
	}

	.arrow.wanted {
		opacity: 1;
		pointer-events: auto;
	}

	.arrow:hover {
		background: color-mix(in srgb, var(--m-secondary-active) 100%, var(--m-secondary));
		transition-duration: 160ms, 0s;
	}

	.slice {
		position: absolute;
		inset: 0;
		display: flex;
	}

	.slice :global(svg) {
		width: 100%;
		height: 100%;
	}

	.center {
		display: flex;
		width: 100%;
		height: 100%;
		align-items: center;
		justify-content: center;
	}

	.center.muted {
		color: var(--m-muted-foreground);
	}

	.glyphs {
		gap: 8px;
		color: var(--m-foreground);
	}

	.corner {
		position: absolute;
		top: 30%;
		left: 25%;
		width: 100%;
		height: 100%;
		border: 2px solid var(--m-muted-foreground);
		border-radius: calc(var(--round) * var(--m-smooth));
		corner-shape: var(--m-corner);
		background: var(--m-secondary);
	}

	/* a still seek line between the marks that stand for its clock */
	.seek-sketch {
		gap: 8px;
	}

	.seek-sketch .clock {
		width: 16px;
		height: 4px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--m-muted-foreground) 40%, transparent);
	}

	.seek-line {
		position: relative;
		width: 55%;
		border-radius: 999px;
		background: color-mix(in srgb, var(--m-muted-foreground) 30%, transparent);
	}

	.seek-line b {
		display: block;
		width: 40%;
		height: 100%;
		background: var(--m-progress-bar);
	}

	.seek-line.fluid {
		height: 9px;
		overflow: hidden;
	}

	.seek-line.classic {
		height: 4px;
	}

	.seek-line.classic b {
		border-radius: 999px;
	}

	.seek-line.classic::after {
		position: absolute;
		top: -4px;
		left: 40%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: var(--m-foreground);
		content: '';
	}

	.signal {
		display: flex;
		width: 100%;
		height: 100%;
		align-items: flex-end;
		justify-content: center;
		gap: 4px;
		padding-bottom: 12px;
	}

	.signal i {
		width: 8px;
		border-radius: 2px;
		background: var(--m-muted);
	}

	.signal i.lit {
		background: var(--m-foreground);
	}

	/* a still miniature of a page and its player bar, the bar's parts sized from its height */
	.sketch {
		--h: 83px;
		--bar: calc(var(--h) * 0.34);
		--gap: calc(var(--h) * 0.06);
		--ink: color-mix(in srgb, var(--m-foreground) 60%, transparent);
		--faint: color-mix(in srgb, var(--m-muted-foreground) 40%, transparent);
		--corner: calc(var(--m-radius) * 0.25 * var(--m-smooth));
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		background: var(--m-background);
	}

	.sketch.compact {
		--bar: calc(var(--h) * 0.26);
	}

	.sketch.minimal,
	.sketch.floating {
		--bar: calc(var(--h) * 0.3);
	}

	.sketch i {
		display: block;
		corner-shape: var(--m-corner);
		font-style: normal;
	}

	.sketch .tile {
		position: absolute;
		border-radius: var(--corner);
		background: var(--faint);
	}

	.sketch .tile.shelf {
		background: color-mix(in srgb, var(--m-primary) 15%, transparent);
	}

	.sketch .fade {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		height: calc(var(--bar) + var(--gap) * 2);
		background: linear-gradient(to bottom, transparent, var(--m-background) 70%);
	}

	.sketch .panel {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		height: var(--bar);
		align-items: center;
		gap: var(--gap);
		padding: 0 var(--gap);
		border-top: 1px solid var(--m-border);
		background: var(--m-sidebar);
	}

	.sketch.floating .panel {
		right: calc(var(--gap) * 2);
		bottom: var(--gap);
		left: calc(var(--gap) * 2);
		padding: 0 calc(var(--bar) * 0.3);
		border: 1px solid var(--m-border);
		border-radius: calc(var(--bar) / 2);
		background: var(--m-popover);
	}

	.sketch .panel.frosted {
		background: color-mix(in srgb, var(--m-popover) 55%, transparent);
	}

	.sketch .side {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: var(--gap);
	}

	.sketch .side.end {
		justify-content: flex-end;
	}

	.sketch .middle {
		display: flex;
		width: 30%;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--gap) * 0.6);
	}

	.sketch .grow {
		flex: 1;
		min-width: 0;
	}

	.sketch .grow.stack {
		display: flex;
		flex-direction: column;
		gap: calc(var(--h) * 0.035);
	}

	.sketch .narrow {
		width: 14%;
	}

	.sketch .narrow.end {
		width: 12%;
		display: flex;
		justify-content: flex-end;
	}

	.sketch .art {
		width: calc(var(--bar) * 0.6);
		height: calc(var(--bar) * 0.6);
		flex: none;
		border-radius: var(--corner);
		background: color-mix(in srgb, var(--m-primary) 60%, transparent);
	}

	.sketch.compact .art,
	.sketch.minimal .art {
		width: calc(var(--bar) * 0.7);
		height: calc(var(--bar) * 0.7);
	}

	.sketch .art.small {
		width: calc(var(--bar) * 0.4);
		height: calc(var(--bar) * 0.4);
	}

	.sketch .lines {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: calc(var(--h) * 0.035);
	}

	.sketch .lines.centered {
		width: 100%;
		align-items: center;
	}

	.sketch .lines .title {
		width: 80%;
		height: calc(var(--h) * 0.035);
		border-radius: var(--corner);
		background: var(--ink);
	}

	.sketch .lines .line {
		width: 55%;
		height: calc(var(--h) * 0.025);
		border-radius: var(--corner);
		background: var(--faint);
	}

	.sketch .seek {
		position: relative;
		width: 100%;
		height: calc(var(--h) * 0.025);
		border-radius: var(--corner);
		background: var(--faint);
	}

	.sketch .seek b {
		position: absolute;
		inset: 0 60% 0 0;
		border-radius: var(--corner);
		background: var(--ink);
	}

	.sketch .sound {
		width: 50%;
		height: calc(var(--h) * 0.025);
		border-radius: var(--corner);
		background: var(--faint);
	}

	.sketch .sound.full {
		width: 100%;
	}

	.sketch .transport {
		display: flex;
		flex: none;
		align-items: center;
		gap: calc(var(--h) * 0.056);
	}

	.sketch .transport i {
		width: calc(var(--h) * 0.07);
		height: calc(var(--h) * 0.07);
		border-radius: calc(var(--m-radius) * 0.15);
		background: color-mix(in srgb, var(--m-muted-foreground) 45%, transparent);
	}

	.providers {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 7px;
	}

	.providers.single {
		grid-template-columns: 1fr;
	}

	.leave {
		color: var(--m-foreground);
		opacity: 0;
		transition: opacity 160ms ease;
	}

	.leave.shown,
	:global(.card:hover) > :global(.end) .leave {
		opacity: 1;
	}

	.sources {
		display: flex;
		flex-direction: column;
	}

	.source {
		position: relative;
		display: flex;
		height: 52px;
		align-items: center;
		gap: 10.5px;
		cursor: grab;
	}

	.source.off {
		cursor: default;
	}

	.source.off .name {
		color: var(--m-muted-foreground);
	}

	.source.above::before,
	.source.below::after {
		position: absolute;
		right: 0;
		left: 0;
		height: 2px;
		border-radius: 1px;
		background: var(--m-primary);
		content: '';
	}

	.source.above::before {
		top: -1px;
	}

	.source.below::after {
		bottom: -1px;
	}

	.grip {
		display: flex;
		color: var(--m-muted-foreground);
	}

	.rank {
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}

	.source .name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.folder {
		display: flex;
		height: 52px;
		align-items: center;
		gap: 7px;
	}

	.folder .grow {
		flex: 1;
	}

	.tools {
		display: flex;
		align-items: center;
		gap: 7px;
		padding-top: 4px;
	}

	.vacant {
		display: flex;
		height: 52px;
		align-items: center;
		margin: 0;
	}

	.profile {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.face {
		display: flex;
		width: 64px;
		height: 64px;
		flex: none;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: var(--m-secondary);
		color: var(--m-muted-foreground);
		font-size: 22px;
	}

	.who {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 3.5px;
	}

	.display {
		font-size: 19px;
		font-weight: 600;
	}

	.handle {
		overflow: hidden;
		font-size: 12px;
		color: var(--m-muted-foreground);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.mark-row {
		display: flex;
		align-items: center;
		gap: 17.5px;
	}

	.emblem {
		display: flex;
		flex: none;
		overflow: hidden;
		border-radius: 50%;
	}

	.team {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.members {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 3.5px;
	}

	.member {
		display: flex;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		padding: 7px 3.5px;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		color: inherit;
		text-decoration: none;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.member:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.avatar {
		outline: 1px solid var(--m-cover-outline);
		outline-offset: -1px;
		border-radius: 50%;
		object-fit: cover;
	}

	.login {
		max-width: 100%;
		overflow: hidden;
		font-size: 12px;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.others {
		display: flex;
		align-items: center;
		align-self: center;
		gap: 10.5px;
		padding: 5.25px 10.5px;
		border-radius: 999px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		text-decoration: none;
	}

	.faces {
		display: flex;
	}

	.faces i {
		width: 20px;
		height: 20px;
		border: 2px solid var(--m-background);
		border-radius: 50%;
		background: hsl(var(--hue) 35% 45%);
	}

	.faces i + i {
		margin-left: -6px;
	}

	.ai {
		align-self: center;
	}

	.notice {
		margin: 0;
		font-size: 12px;
		line-height: 1.6;
		color: var(--m-muted-foreground);
	}

	.results {
		display: flex;
		flex-direction: column;
		margin: 0 -8px;
	}

	.result {
		display: flex;
		height: 52px;
		align-items: center;
		gap: 10.5px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.result:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.result .tile {
		display: flex;
		width: 36px;
		height: 36px;
		flex: none;
		align-items: center;
		justify-content: center;
		border-radius: calc(var(--tile) * var(--m-smooth));
		corner-shape: var(--m-corner);
		box-shadow: inset 0 0 0 1px var(--m-cover-outline);
		background: var(--m-secondary);
		color: var(--m-muted-foreground);
	}

	.result .words {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 2px;
	}

	.result .place {
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.vacancy {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 24px 0;
		color: var(--m-muted-foreground);
	}
</style>
