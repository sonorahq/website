<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import Checkbox from '$lib/components/Checkbox.svelte';
	import ColorPicker from '$lib/components/ColorPicker.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import Specimens from '$lib/components/Specimens.svelte';
	import TokenMap from '$lib/components/TokenMap.svelte';
	import {
		adjust,
		dark as isDark,
		hex,
		normal,
		parse,
		toHsl,
		unadjust,
		valid,
		type Rgba,
		type Shift
	} from '$lib/color';
	import {
		archive,
		bring,
		DEFAULT_SOURCE,
		install,
		pack,
		payload,
		sources,
		type Imported,
		type Packed
	} from '$lib/creator';
	import { FIELDS } from '$lib/mock/theme';
	import { scheme } from '$lib/scheme.svelte';
	import { format, slug, VARIANT_LIMIT } from '$lib/theme-file';
	import { ratio, readings as readingsOf, refusal, type Reading } from '$lib/readability';
	import { groups } from '$lib/theme-tokens';

	/**
	 * One variant being made. Edits land in `base`, undone by the sliders' `shift`, so the
	 * sliders can keep moving everything without losing an edit. `original` is what each token's
	 * reset goes back to.
	 */
	type Variant = {
		label: string;
		source: string;
		base: Record<string, string>;
		original: Record<string, string>;
		shift: Shift;
	};

	/** What the page keeps in the visitor's browser between visits. */
	type Saved = { name: string; author: string; variants: Variant[]; active: number };

	const STORE = 'sonora-theme-creator';
	/** How tall the colour editor is before it has been measured. Its height never changes once open. */
	const EDITOR = 360;
	/** How long a located token keeps the focus while the page scrolls to it. */
	const HOLD = 1000;
	/** Where the submit page picks up the files the creator hands it. */
	const HANDOFF = 'sonora-theme-creator-handoff';
	const IMPORTED = 'imported';
	const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
	const NO_SHIFT: Shift = { hue: 0, saturation: 0, lightness: 0 };
	const SLIDERS: { key: keyof Shift; label: string; min: number; max: number; unit: string }[] = [
		{ key: 'hue', label: 'Hue', min: -180, max: 180, unit: '°' },
		{ key: 'saturation', label: 'Saturation', min: -100, max: 100, unit: '' },
		{ key: 'lightness', label: 'Lightness', min: -100, max: 100, unit: '' }
	];

	let name = $state('My theme');
	let author = $state('');
	let variants = $state<Variant[]>([start(DEFAULT_SOURCE, '')]);
	let active = $state(0);

	let labels = $state(false);
	let focus = $state<string | null>(null);
	/** The token whose editor is open beside the panel. Rows never grow, so opening one never moves the list. */
	let open = $state<string | null>(null);
	/** Where the editor floats, in the viewport. */
	let spot = $state({ top: 0, left: 0 });
	let editor = $state<HTMLElement | null>(null);
	/** Whether the readability list hangs open under its summary. */
	let checking = $state(false);
	/** Whether the canvas has settled and been labelled, before which a loading state stands in for it. */
	let loaded = $state(false);
	let importing = $state(false);
	let pasted = $state('');
	let problem = $state('');
	let notice = $state('');
	/** Why the last submit could not hand the theme over to the submit page. */
	let stuck = $state('');
	let restored = $state(false);
	let list = $state<HTMLElement | null>(null);
	/** The panel on the left, which scrolls on its own. */
	let side = $state<HTMLElement | null>(null);
	/** The canvas with the mock and the parts under it, which scrolls on its own. */
	let canvas = $state<HTMLElement | null>(null);

	const current = $derived(variants[Math.min(active, variants.length - 1)]);
	const colors = $derived(paint(current));
	const edited = $derived(
		new Set(FIELDS.filter((token) => current.base[token] !== current.original[token]))
	);
	const shifted = $derived(
		!!(current.shift.hue || current.shift.saturation || current.shift.lightness)
	);

	/** The theme checked and packed for saving, or why it cannot be yet. */
	const packed = $derived.by((): Packed | { problem: string } => {
		if (!name.trim() || !author.trim()) return { problem: '' };
		try {
			return pack(
				name,
				author,
				variants.map((variant) => ({ label: variant.label, colors: paint(variant) }))
			);
		} catch (error) {
			return { problem: (error as Error).message };
		}
	});
	/** The hue of a primary colour, or a blue when the primary is grey and has none. */
	const hueOf = (value: string) => {
		const { h, s } = toHsl(parse(value) ?? BLACK);
		return s < 0.1 ? 220 : Math.round(h);
	};
	/** The hue of the primary on show, which the saturation and lightness tracks are drawn in. */
	const hue = $derived(hueOf(colors.primary));
	/** The primary's hue before the shift, so the hue track under the thumb shows where it lands. */
	const from = $derived(hueOf(current.base.primary));
	/** What each slider's track shows: the wheel, grey to full colour, and black to white. */
	const tracks = $derived({
		hue: `linear-gradient(90deg in hsl longer hue, hsl(${from - 180} 85% 60%), hsl(${from + 180} 85% 60%))`,
		saturation: `linear-gradient(90deg, hsl(${hue} 0% 55%), hsl(${hue} 95% 55%))`,
		lightness: `linear-gradient(90deg, #000, hsl(${hue} 60% 50%), #fff)`
	});
	const ready = $derived('files' in packed ? packed : null);
	/** Why nothing can be saved yet, shown over the disabled buttons. */
	const blocked = $derived('problem' in packed && packed.problem ? packed.problem : undefined);
	const link = $derived(ready ? install(ready) : null);

	/** Every pairing with the colours on show, worst first. */
	const readings = $derived(readingsOf(colors));
	const failing = $derived(readings.filter((reading) => reading.level !== 'good'));
	const broken = $derived(failing.filter((reading) => reading.level === 'bad').length);
	/** Why the theme cannot go to the gallery: the first variant with a pair that does not read. */
	const refused = $derived(
		variants
			.map((variant, index) =>
				refusal(
					variants.length > 1
						? variant.label.trim() || `Variant ${index + 1}`
						: name.trim() || 'The theme',
					paint(variant)
				)
			)
			.find(Boolean) ?? null
	);

	/** Why an export is off, in words the toolbar shows, since disabled buttons take no focus. */
	const why = $derived(blocked || stuck || (refused ? `${refused}.` : ''));

	/** Keeps the editor beside its row as the panel scrolls or the window resizes, and closes it from outside. */
	$effect(() => {
		if (!open) return;
		void editor;
		settle();
		const follow = () => settle();
		const away = (event: PointerEvent) => {
			const target = event.target as Node;
			if (editor?.contains(target)) return;
			if (side?.querySelector(`[data-token="${open}"]`)?.contains(target)) return;
			if (focus === open) focus = null;
			open = null;
		};
		const escape = (event: KeyboardEvent) => event.key === 'Escape' && close();
		addEventListener('scroll', follow, true);
		addEventListener('resize', follow);
		addEventListener('pointerdown', away, true);
		addEventListener('keydown', escape);
		return () => {
			removeEventListener('scroll', follow, true);
			removeEventListener('resize', follow);
			removeEventListener('pointerdown', away, true);
			removeEventListener('keydown', escape);
		};
	});

	/** Keeps the open editor's token outlined whenever nothing else is, so the preview shows what is being edited. */
	$effect(() => {
		if (open && focus === null) focus = open;
	});

	/** Moves the keyboard into the editor whenever it opens or switches to another token. */
	$effect(() => {
		if (open) editor?.focus({ preventScroll: true });
	});

	/** The site wears plain Dark or Light here, so nothing around the theme competes with it. */
	onMount(() => {
		scheme.pin();
		return () => scheme.unpin();
	});

	/** A theme link pasted into a tab already on the creator changes only the fragment. */
	onMount(() => {
		const change = () => linked();
		addEventListener('hashchange', change);
		return () => removeEventListener('hashchange', change);
	});

	onMount(() => {
		if (linked()) {
			restored = true;
			return;
		}
		const from = new URLSearchParams(location.search).get('from');
		if (from && sources.some((item) => item.id === from)) {
			variants = [start(from, '')];
			name = sources.find((item) => item.id === from)?.title ?? name;
			active = 0;
			replaceState(location.pathname, {});
			restored = true;
			return;
		}
		try {
			const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Saved | null;
			const whole = (colors?: Record<string, string>) =>
				!!colors && FIELDS.every((token) => valid(colors[token] ?? ''));
			if (saved?.variants?.length && saved.variants.every((variant) => whole(variant.base))) {
				name = saved.name ?? name;
				author = saved.author ?? '';
				variants = saved.variants.slice(0, VARIANT_LIMIT).map((variant) => ({
					label: variant.label ?? '',
					source: variant.source,
					base: variant.base,
					original: whole(variant.original) ? variant.original : { ...variant.base },
					shift: { ...NO_SHIFT, ...variant.shift }
				}));
				active = Math.min(saved.active ?? 0, variants.length - 1);
			}
		} catch {}
		restored = true;
	});

	$effect(() => {
		const saved: Saved = { name, author, variants, active };
		const text = JSON.stringify(saved);
		if (!untrack(() => restored)) return;
		try {
			localStorage.setItem(STORE, text);
		} catch {}
	});

	/**
	 * Imports the theme a `#theme=` link carries and drops the fragment once it is in. On the first
	 * load the router starts only after the page mounts, so the fragment goes a task later.
	 */
	function linked(): boolean {
		const hash = new URLSearchParams(location.hash.slice(1)).get('theme');
		if (!hash) return false;
		let theme: Imported;
		try {
			theme = bring(hash);
		} catch {
			return false;
		}
		take(theme);
		const drop = () => replaceState(location.pathname, {});
		try {
			drop();
		} catch {
			setTimeout(drop);
		}
		return true;
	}

	/** A variant that starts from the palette with id `id`. */
	function start(id: string, label: string): Variant {
		const picked = sources.find((item) => item.id === id) ?? sources[0];
		return {
			label,
			source: picked.id,
			base: { ...picked.colors },
			original: { ...picked.colors },
			shift: { ...NO_SHIFT }
		};
	}

	/** Every colour of a variant as it shows, the sliders applied. */
	function paint(variant: Variant): Record<string, string> {
		return Object.fromEntries(
			FIELDS.map((token) => [token, adjust(variant.base[token], variant.shift)])
		);
	}

	/** Starts the open variant again from the palette with id `id`, keeping its label. */
	function choose(id: string) {
		variants[active] = start(id, current.label);
	}

	/** Replaces the whole theme with one the visitor brought. */
	function take(theme: Imported) {
		name = theme.name;
		author = theme.author;
		variants = theme.variants.slice(0, VARIANT_LIMIT).map((variant) => ({
			label: variant.label,
			source: IMPORTED,
			base: { ...variant.colors },
			original: { ...variant.colors },
			shift: { ...NO_SHIFT }
		}));
		active = 0;
	}

	function addPasted() {
		try {
			take(bring(pasted));
			pasted = '';
			problem = '';
			importing = false;
		} catch (error) {
			problem = (error as Error).message;
		}
	}

	/** Adds a variant that starts as a copy of the open one. */
	function addVariant() {
		if (variants.length >= VARIANT_LIMIT) return;
		const copy = $state.snapshot(current);
		if (variants.length === 1 && !variants[0].label.trim()) {
			variants[0].label = isDark(colors.background) ? 'Dark' : 'Light';
		}
		const taken = new Set(
			variants.map((variant, index) => slug(variant.label) || `variant-${index + 1}`)
		);
		let number = 2;
		while (taken.has(slug(`Variant ${number}`))) number++;
		variants.push({ ...copy, label: `Variant ${number}` });
		active = variants.length - 1;
	}

	function removeVariant(index: number) {
		if (variants.length < 2) return;
		variants.splice(index, 1);
		if (index < active) active--;
		active = Math.min(active, variants.length - 1);
		if (variants.length === 1) variants[0].label = '';
	}

	/**
	 * Sets token `token` to the colour `value` as shown, under whatever the sliders do. A colour
	 * the sliders cannot give back, such as black under raised lightness or a hue lost to 8-bit
	 * rounding, folds them in first so the colour lands as typed.
	 */
	function set(token: string, value: string) {
		if (!parse(value)) return;
		const wanted = normal(value);
		if (wanted === colors[token]) return;
		const base = normal(unadjust(wanted, current.shift));
		if (!near(adjust(base, current.shift), wanted)) {
			bake();
			current.base[token] = wanted;
			return;
		}
		current.base[token] = base;
	}

	/** Folds the sliders into every colour of the open variant, so they start from zero again. */
	function bake() {
		current.base = { ...colors };
		current.shift = { ...NO_SHIFT };
	}

	function reset(token: string) {
		current.base[token] = current.original[token];
	}

	/** Until when the focus stays on a located token while the page scrolls rows past the pointer. */
	let held = 0;

	/** Focuses the row under the pointer, unless a token was just located and the page is still moving. */
	function hover(token: string | null) {
		if (performance.now() > held) focus = token;
	}

	/** Opens `token`'s editor beside its row, or closes it when it is the one open. */
	function toggle(token: string, from: HTMLElement) {
		if (open === token) {
			open = null;
			return;
		}
		open = token;
		settle(from.closest('.token'));
		locate(token);
	}

	/** Closes the editor and gives the keyboard back to the row that opened it. */
	function close() {
		const row = side?.querySelector<HTMLElement>(`[data-token="${open}"] .token-name`);
		open = null;
		row?.focus();
	}

	/**
	 * Floats the editor beside `row`: right of the panel on a wide screen, under the row on a
	 * narrow one, kept inside the viewport. It closes once its row scrolls out of the panel, or out
	 * of the window on a narrow screen, where the page scrolls instead of the panel.
	 */
	function settle(row = open ? side?.querySelector(`[data-token="${open}"]`) : null) {
		if (!row || !side) return;
		const box = row.getBoundingClientRect();
		const panel = side.getBoundingClientRect();
		const wide = matchMedia('(min-width: 1101px)').matches;
		const bounds = wide ? panel : { top: 0, bottom: innerHeight };
		if (box.bottom < bounds.top || box.top > bounds.bottom) {
			if (focus === open) focus = null;
			open = null;
			return;
		}
		const height = editor?.offsetHeight ?? EDITOR;
		const top = wide ? box.top - 8 : box.bottom + 6;
		spot = {
			top: Math.max(8, Math.min(top, innerHeight - height - 8)),
			left: wide ? panel.right + 10 : box.left
		};
	}

	/** Scrolls the canvas to the first place `token` shows, in the mock or among the parts under it. */
	function locate(token: string) {
		focus = token;
		held = performance.now() + HOLD;
		setTimeout(() => {
			const spot = document.querySelector('.marks .ring');
			if (!spot || !canvas) return;
			const view = canvas.getBoundingClientRect();
			const box = spot.getBoundingClientRect();
			if (box.top >= view.top && box.bottom <= view.bottom) return;
			canvas.scrollBy({
				top: box.top + box.height / 2 - (view.top + view.height / 2),
				behavior: 'smooth'
			});
		}, 60);
	}

	/** Shows `token`'s row open in the list, scrolled into view. */
	function reveal(token: string) {
		checking = false;
		const row = list?.querySelector(`[data-token="${token}"]`);
		row?.scrollIntoView({ block: 'nearest' });
		open = token;
		settle(row);
	}

	function say(text: string) {
		notice = text;
		setTimeout(() => notice === text && (notice = ''), 2400);
	}

	function download() {
		if (!ready) return;
		const saved = archive(ready);
		const anchor = document.createElement('a');
		anchor.href = URL.createObjectURL(saved.blob);
		anchor.download = saved.name;
		anchor.click();
		URL.revokeObjectURL(anchor.href);
	}

	async function share() {
		if (!ready) return;
		const url = `${location.origin}${location.pathname}#theme=${payload(ready)}`;
		say((await copyText(url)) ? 'Copied' : 'Copying is blocked');
	}

	/**
	 * Puts `text` on the clipboard. The clipboard API exists only on https and localhost, so a page
	 * opened over plain http falls back to copying from a hidden field.
	 */
	async function copyText(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			const field = document.createElement('textarea');
			field.value = text;
			field.style.position = 'fixed';
			field.style.opacity = '0';
			document.body.append(field);
			field.select();
			const copied = document.execCommand('copy');
			field.remove();
			return copied;
		}
	}

	function submit() {
		if (!ready || refused) return;
		try {
			sessionStorage.setItem(
				HANDOFF,
				JSON.stringify(
					ready.files.map(([stem, file]) => ({ stem: stem ?? ready.id, text: format(file) }))
				)
			);
		} catch {
			stuck = 'Your browser blocked handing the theme to the submit page';
			return;
		}
		stuck = '';
		goto('/themes/submit?from=creator');
	}

	/** Whether two colours differ by no more than one step of 8-bit rounding in any channel. */
	function near(a: string, b: string): boolean {
		const [x, y] = [parse(a), parse(b)];
		if (!x || !y) return false;
		return (
			Math.abs(x.r - y.r) <= 1 &&
			Math.abs(x.g - y.g) <= 1 &&
			Math.abs(x.b - y.b) <= 1 &&
			Math.abs(x.a - y.a) <= 1 / 255
		);
	}

	/** The worst reading this token takes part in. */
	function worst(token: string): Reading | undefined {
		return readings.find((reading) => reading.front === token || reading.on === token);
	}
</script>

<svelte:head>
	<title>Theme creator · Sonora</title>
	<meta
		name="description"
		content="Make a Sonora theme in the browser on a live copy of the app."
	/>
</svelte:head>

<section class="creator">
	<aside class="panel" aria-label="Theme" bind:this={side}>
		<header class="title">
			<h1>Theme creator</h1>
		</header>
		<section class="check" class:fine={!failing.length}>
			<button
				type="button"
				class="summary"
				aria-expanded={checking}
				disabled={!failing.length}
				onclick={() => (checking = !checking)}
			>
				{failing.length ? 'Unreadable tokens' : 'Everything is readable'}
				{#if failing.length}
					<span class="count">{failing.length}</span>
					<span class="chevron" class:up={checking}><Glyph name="chevron-down" size={14} /></span>
				{/if}
			</button>
			{#if checking && failing.length}
				<ul class="readings hang">
					{#each failing as reading (reading.front + reading.on + reading.over)}
						<li>
							<button
								type="button"
								class="reading"
								onpointerenter={() => (focus = reading.on)}
								onpointerleave={() => (focus = null)}
								onclick={() => reveal(reading.on)}
							>
								<span
									class="sample"
									style:--front={colors[reading.front]}
									style:--on={colors[reading.on]}
									style:--under={colors[reading.over ?? 'background']}>Aa</span
								>
								<span class="pair">
									<code>{reading.front}</code> on
									<code>{reading.on}</code>{#if reading.over && reading.over !== 'background'}
										{' '}over <code>{reading.over}</code>{/if}
								</span>
								<span
									class="ratio {reading.level}"
									title="Contrast ratio of {reading.front} on {reading.on}{reading.over &&
									reading.over !== 'background'
										? ` over ${reading.over}`
										: ''}">{ratio(reading.ratio)}</span
								>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
		<section class="block">
			<div class="fields">
				<label class="field">
					<span>Name</span>
					<input type="text" bind:value={name} maxlength="64" placeholder="My theme" />
				</label>
				<label class="field">
					<span>Author</span>
					<input type="text" bind:value={author} maxlength="64" placeholder="Your name" />
				</label>
			</div>

			<div class="variants" role="tablist" aria-label="Variants">
				{#each variants as variant, index (index)}
					<span class="variant" class:on={index === active}>
						<button
							type="button"
							role="tab"
							aria-selected={index === active}
							onclick={() => (active = index)}
						>
							{variant.label.trim() || (variants.length > 1 ? `Variant ${index + 1}` : name)}
						</button>
						{#if variants.length > 1}
							<button
								type="button"
								class="drop"
								aria-label="Remove {variant.label || `variant ${index + 1}`}"
								onclick={() => removeVariant(index)}><Glyph name="x" size={12} /></button
							>
						{/if}
					</span>
				{/each}
				{#if variants.length < VARIANT_LIMIT}
					<button type="button" class="variant add" onclick={addVariant}>
						<Glyph name="plus" size={12} /> Variant
					</button>
				{/if}
			</div>

			{#if variants.length > 1}
				<label class="field">
					<span>Variant name</span>
					<input
						type="text"
						bind:value={current.label}
						maxlength="32"
						placeholder="Dark, Light, Night…"
					/>
				</label>
			{/if}

			<label class="field">
				<span>Start from</span>
				<select value={current.source} onchange={(event) => choose(event.currentTarget.value)}>
					{#if current.source === IMPORTED}
						<option value={IMPORTED}>Imported</option>
					{/if}
					{#each ['Built in', 'Community'] as group (group)}
						<optgroup label={group}>
							{#each sources.filter((item) => item.group === group) as item (item.id)}
								<option value={item.id}>{item.title}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</label>

			{#if importing}
				<label class="field">
					<span>Theme file or sonora:// link</span>
					<textarea bind:value={pasted} rows="4" spellcheck="false"></textarea>
				</label>
				{#if problem}<p class="problem">{problem}</p>{/if}
				<div class="row-actions">
					<button
						type="button"
						class="btn btn-secondary small"
						onclick={() => ((importing = false), (problem = ''))}>Cancel</button
					>
					<button
						type="button"
						class="btn btn-primary small"
						disabled={!pasted.trim()}
						onclick={addPasted}>Import</button
					>
				</div>
			{:else}
				<button type="button" class="link" onclick={() => (importing = true)}>Import</button>
			{/if}
		</section>

		<section class="block">
			<div class="head">
				<h2>Shift every colour</h2>
				{#if shifted}
					<span class="head-actions">
						<button type="button" class="link" onclick={bake}>Apply</button>
						<button type="button" class="link" onclick={() => (current.shift = { ...NO_SHIFT })}>
							Reset
						</button>
					</span>
				{/if}
			</div>
			{#each SLIDERS as slider (slider.key)}
				<label class="slider">
					<span>{slider.label}</span>
					<input
						type="range"
						min={slider.min}
						max={slider.max}
						bind:value={current.shift[slider.key]}
						style:--track={tracks[slider.key]}
					/>
					<output>
						{current.shift[slider.key] > 0 ? '+' : ''}{current.shift[slider.key]}{slider.unit}
					</output>
				</label>
			{/each}
		</section>

		<section class="block colours" bind:this={list}>
			<h2>Colours</h2>
			{#each groups as group (group.area)}
				<h3>{group.area}</h3>
				<ul>
					{#each group.tokens as token (token)}
						{@const reading = worst(token)}
						<li
							class="token"
							class:open={open === token}
							class:lit={focus === token}
							data-token={token}
							onpointerenter={() => hover(token)}
							onpointerleave={() => hover(null)}
						>
							<button
								type="button"
								class="swatch"
								style:--swatch={colors[token]}
								aria-label="Edit {token}"
								onclick={(event) => toggle(token, event.currentTarget)}
							></button>
							<button
								type="button"
								class="token-name"
								aria-expanded={open === token}
								onclick={(event) => toggle(token, event.currentTarget)}
								onfocus={() => (focus = token)}
								onblur={() => (focus = null)}
							>
								<span class="text">{token}</span>
								{#if edited.has(token)}<span class="dot" title="Edited"></span>{/if}
								{#if reading && reading.level !== 'good'}
									<span
										class="flag {reading.level}"
										title="Lowest contrast ratio this colour is part of"
										>{ratio(reading.ratio)}</span
									>
								{/if}
							</button>
							<input
								class="hex"
								type="text"
								spellcheck="false"
								value={colors[token]}
								aria-label="{token} as hex"
								onchange={(event) => {
									const value = event.currentTarget.value;
									if (valid(value)) set(token, value);
									event.currentTarget.value = colors[token];
								}}
							/>
						</li>
					{/each}
				</ul>
			{/each}
		</section>
	</aside>

	<div class="view">
		<div class="canvas" class:still={!loaded} bind:this={canvas}>
			<div class="toolbar">
				<Checkbox bind:checked={labels}>Labels</Checkbox>
				<div class="actions">
					<span class="tip" data-tip={blocked}>
						{#if link}
							<a class="btn btn-primary" href={link}>Open in Sonora <Glyph name="arrow-right" /></a>
						{:else}
							<button type="button" class="btn btn-primary" disabled>Open in Sonora</button>
						{/if}
					</span>
					<span class="tip" data-tip={blocked}>
						<button type="button" class="btn btn-secondary" disabled={!ready} onclick={download}>
							<Glyph name="arrow-down" /> Download
						</button>
					</span>
					<span class="tip" data-tip={blocked}>
						<button type="button" class="btn btn-secondary" disabled={!ready} onclick={share}>
							{notice || 'Copy link'}
						</button>
					</span>
					<span class="tip" data-tip={blocked ?? (refused ? `${refused}.` : undefined)}>
						<button
							type="button"
							class="btn btn-secondary"
							disabled={!ready || !!refused}
							onclick={submit}
						>
							Submit
						</button>
					</span>
				</div>
				{#if why}<p class="why" role="status">{why}</p>{/if}
			</div>
			<TokenMap {colors} {labels} bind:focus bind:loaded onpick={reveal}>
				<Specimens {colors} />
			</TokenMap>
		</div>
		{#if !loaded}
			<div class="cover" out:fade={{ duration: 200 }} role="status" aria-label="Loading">
				<span class="spinner"></span>
			</div>
		{/if}
	</div>
	{#if open}
		{@const token = open}
		<div
			class="editor"
			bind:this={editor}
			style:top="{spot.top}px"
			style:left="{spot.left}px"
			role="dialog"
			aria-label="Edit {token}"
			tabindex="-1"
		>
			<div class="editor-head">
				<code>{token}</code>
				<button type="button" class="close" aria-label="Close" onclick={close}
					><Glyph name="x" size={14} /></button
				>
			</div>
			<ColorPicker value={colors[token]} onchange={(value) => set(token, value)} />
			<div class="editor-list">
				{#each readings.filter((item) => (item.front === token || item.on === token) && item.level !== 'good') as item (item.front + item.on + item.over)}
					<div class="pairing">
						<span
							class="sample"
							style:--front={colors[item.front]}
							style:--on={colors[item.on]}
							style:--under={colors[item.over ?? 'background']}>Aa</span
						>
						<span class="pair">
							<code>{item.front}</code> on
							<code>{item.on}</code>{#if item.over && item.over !== 'background'}
								{' '}over <code>{item.over}</code>{/if}
						</span>
						<span
							class="ratio {item.level}"
							title="Contrast ratio of {item.front} on {item.on}{item.over &&
							item.over !== 'background'
								? ` over ${item.over}`
								: ''}">{ratio(item.ratio)}</span
						>
					</div>
				{:else}
					<p class="clear">Readable everywhere it shows</p>
				{/each}
			</div>
			<button type="button" class="link" disabled={!edited.has(token)} onclick={() => reset(token)}
				>Reset</button
			>
		</div>
	{/if}
</section>

<style>
	/* a full-width workspace under the site header: the panel on the left and the canvas each scroll on their own, so the page itself never moves */
	.creator {
		width: 100vw;
		margin-inline: calc((100% - 100vw) / 2);
		height: calc(100dvh - var(--header));
		display: grid;
		grid-template-columns: 380px minmax(0, 1fr);
		border-top: 1px solid var(--border);
	}

	.title {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 18px 18px 4px;
	}

	h1 {
		font-size: 22px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	/* a reason why the button inside is off, shown the moment the pointer is over it */
	.tip {
		position: relative;
		display: inline-flex;
	}

	.tip[data-tip]:hover::after {
		content: attr(data-tip);
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 20;
		width: max-content;
		max-width: 320px;
		padding: 8px 10px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--popover);
		color: var(--fg);
		font-size: 12px;
		line-height: 1.45;
		box-shadow: var(--shadow);
		pointer-events: none;
	}

	.btn:disabled {
		pointer-events: none;
		opacity: 0.45;
		cursor: default;
	}

	.btn.small {
		height: 32px;
		padding: 0 14px;
		font-size: 13px;
	}

	.view {
		position: relative;
		min-width: 0;
		min-height: 0;
	}

	.canvas {
		position: absolute;
		inset: 0;
		overflow-y: auto;
		padding: 0 28px 40px;
		scrollbar-width: thin;
	}

	.canvas.still {
		overflow: hidden;
	}

	/* stands in for the canvas while the mock settles and is labelled, letting hit tests through to it */
	.cover {
		position: absolute;
		inset: 0;
		z-index: 10;
		display: grid;
		place-items: center;
		background: var(--bg);
		pointer-events: none;
	}

	.spinner {
		width: 22px;
		height: 22px;
		border: 2px solid var(--border);
		border-top-color: var(--fg);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	/* stays at the top of the canvas, so the labels switch and the exports are always in reach */
	.toolbar {
		position: sticky;
		top: 0;
		z-index: 6;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 8px;
		padding: 14px 0;
		background: var(--bg);
	}

	/* why an export is off, in words a keyboard reaches too, since the disabled buttons take no focus */
	.why {
		flex-basis: 100%;
		margin: 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--muted-fg);
		text-align: right;
	}

	.toolbar .btn {
		height: 34px;
		padding: 0 14px;
		font-size: 13px;
	}

	/* scrolls only when told: the browser's own scroll anchoring would pull an opened row away */
	.panel {
		overflow-y: auto;
		overflow-anchor: none;
		border-right: 1px solid var(--border);
		background: var(--card);
		scrollbar-width: thin;
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 18px;
		border-bottom: 1px solid var(--border);
	}

	.block:last-child {
		border-bottom: 0;
	}

	h2 {
		font-size: 14px;
		letter-spacing: -0.01em;
	}

	h3 {
		margin-top: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted-fg);
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.head-actions {
		display: flex;
		gap: 12px;
	}

	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 12px;
		color: var(--muted-fg);
	}

	.field input,
	.field select,
	.field textarea,
	.hex {
		width: 100%;
		min-width: 0;
		height: 34px;
		padding: 0 10px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--bg);
		color: var(--fg);
		font: inherit;
		font-size: 13px;
	}

	.field textarea {
		height: auto;
		padding: 8px 10px;
		font-family: var(--mono);
		font-size: 12px;
		resize: vertical;
	}

	.field input:focus,
	.field select:focus,
	.field textarea:focus,
	.hex:focus {
		outline: 0;
		border-color: var(--muted-fg);
	}

	.variants {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	.variant {
		display: inline-flex;
		align-items: center;
		height: 30px;
		border: 1px solid var(--border);
		border-radius: 999px;
		font-size: 13px;
		color: var(--muted-fg);
	}

	.variant > button:first-child {
		height: 100%;
		padding: 0 12px;
	}

	.variant.on {
		color: var(--fg);
		background: var(--secondary);
		border-color: var(--muted-fg);
	}

	.variant.add {
		gap: 6px;
		padding: 0 12px;
		border-style: dashed;
	}

	.variant.add:hover {
		color: var(--fg);
	}

	.drop {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		margin-right: 4px;
		margin-left: -6px;
		border-radius: 50%;
		color: var(--muted-fg);
	}

	.drop:hover {
		color: var(--fg);
		background: var(--secondary-hover);
	}

	.row-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}

	.link {
		align-self: flex-start;
		padding: 0;
		font-size: 13px;
		color: var(--fg);
		text-decoration: underline;
		text-decoration-color: var(--faint);
		text-underline-offset: 3px;
	}

	.problem {
		font-size: 13px;
		color: #f87171;
	}

	.slider {
		display: grid;
		grid-template-columns: 76px 1fr 44px;
		align-items: center;
		gap: 10px;
		font-size: 13px;
	}

	.slider input {
		appearance: none;
		width: 100%;
		height: 8px;
		margin: 0;
		border-radius: 4px;
		background: var(--track);
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.25);
		cursor: pointer;
	}

	.slider input::-webkit-slider-thumb {
		appearance: none;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.2),
			0 1px 4px rgb(0 0 0 / 0.45);
	}

	.slider input::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border: 0;
		border-radius: 50%;
		background: #fff;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.2),
			0 1px 4px rgb(0 0 0 / 0.45);
	}

	.slider input:focus-visible {
		outline: 2px solid var(--fg);
		outline-offset: 4px;
	}

	.slider output {
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
		color: var(--muted-fg);
	}

	/* stays at the top of the panel; its list hangs over the colours rather than pushing them down */
	.check {
		position: sticky;
		top: 0;
		z-index: 4;
		background: var(--card);
		border-bottom: 1px solid var(--border);
	}

	.summary {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		padding: 12px 18px;
		font-size: 13px;
		font-weight: 600;
		text-align: left;
		color: #f87171;
	}

	.check.fine .summary {
		color: #4ade80;
		cursor: default;
	}

	.count {
		padding: 1px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, currentColor 16%, transparent);
		font-size: 11px;
	}

	.chevron {
		display: inline-flex;
		margin-left: auto;
		color: var(--muted-fg);
		transition: transform 0.15s ease;
	}

	.chevron.up {
		transform: rotate(180deg);
	}

	.readings.hang {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		max-height: 50vh;
		margin: 0;
		padding: 4px 10px 10px;
		overflow-y: auto;
		border-bottom: 1px solid var(--border);
		background: var(--card);
		box-shadow: var(--shadow);
	}

	.readings,
	.colours ul {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0 -8px;
		padding: 0;
		list-style: none;
	}

	.reading,
	.pairing {
		display: grid;
		grid-template-columns: 34px 1fr auto;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 5px 8px;
		border-radius: 8px;
		font-size: 12px;
		text-align: left;
		color: var(--muted-fg);
	}

	.reading:hover {
		background: var(--secondary);
	}

	.pair code {
		font-family: var(--mono);
		font-size: 11px;
		color: var(--fg);
	}

	.sample {
		display: grid;
		place-items: center;
		height: 24px;
		border-radius: 6px;
		font-weight: 600;
		font-size: 12px;
		color: var(--front);
		background: linear-gradient(var(--on), var(--on)), linear-gradient(var(--under), var(--under));
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.3);
	}

	.ratio,
	.flag {
		font-size: 11px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.ratio.good {
		color: var(--muted-fg);
	}

	.low {
		color: #f59e0b;
	}

	.bad {
		color: #f87171;
	}

	.token {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr) 100px;
		align-items: center;
		gap: 10px;
		padding: 5px 8px;
		border-radius: 10px;
		scroll-margin: 12px;
	}

	.token.lit {
		background: var(--secondary);
	}

	/* an open row reads as picked, not just pointed at */
	.token.open {
		background: color-mix(in srgb, var(--fg) 7%, var(--card));
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fg) 28%, transparent);
	}

	.swatch {
		position: relative;
		width: 28px;
		height: 28px;
		border-radius: 8px;
		background:
			linear-gradient(var(--swatch), var(--swatch)),
			repeating-conic-gradient(#bbb 0% 25%, #fff 0% 50%) 0 0 / 8px 8px;
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.4);
		cursor: pointer;
	}

	.token-name {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
		height: 28px;
		padding: 0;
		font-family: var(--mono);
		font-size: 12px;
		text-align: left;
		color: var(--fg);
	}

	.token-name .text {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.dot {
		flex: none;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--primary);
	}

	.hex {
		height: 28px;
		padding: 0 8px;
		font-family: var(--mono);
		font-size: 12px;
	}

	/* floats beside the panel over the canvas, so opening it never moves the colour list */
	.editor {
		position: fixed;
		z-index: 50;
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 260px;
		padding: 12px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--popover);
		box-shadow: var(--shadow);
	}

	.editor-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-family: var(--mono);
		font-size: 12px;
	}

	.close {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 6px;
		color: var(--muted-fg);
	}

	.close:hover {
		color: var(--fg);
		background: var(--secondary-hover);
	}

	/* a fixed height, so pairs crossing a threshold never resize the editor under the pointer */
	.editor-list {
		height: 74px;
		overflow-y: auto;
		scrollbar-width: thin;
	}

	.editor-list .pairing {
		padding: 2px 0;
	}

	.clear {
		padding-top: 4px;
		font-size: 12px;
		color: #4ade80;
	}

	.link:disabled {
		opacity: 0.4;
		cursor: default;
	}

	@media (max-width: 1100px) {
		.creator {
			display: flex;
			flex-direction: column-reverse;
			height: auto;
		}

		.panel,
		.canvas {
			overflow: visible;
		}

		.canvas {
			position: static;
		}

		.panel {
			border-right: 0;
			border-top: 1px solid var(--border);
		}
	}

	@media (max-width: 640px) {
		.canvas {
			padding-inline: 16px;
		}

		.fields {
			grid-template-columns: 1fr;
		}
	}
</style>
