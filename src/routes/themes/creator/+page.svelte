<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import Checkbox from '$lib/components/Checkbox.svelte';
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
	import { format, VARIANT_LIMIT } from '$lib/theme-file';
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
	/** How long a located token keeps the focus while the page scrolls to it. */
	const HOLD = 1000;
	/** Where the submit page picks up the files the creator hands it. */
	const HANDOFF = 'sonora-theme-creator-handoff';
	const IMPORTED = 'imported';
	const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
	/** A checkerboard under a translucent track, so its alpha shows. */
	const CHECKS = 'repeating-conic-gradient(#999 0% 25%, #ddd 0% 50%) 0 0 / 8px 8px';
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

	let labels = $state(true);
	let focus = $state<string | null>(null);
	let open = $state<string | null>(null);
	let importing = $state(false);
	let pasted = $state('');
	let problem = $state('');
	let notice = $state('');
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

	/** The site wears plain Dark or Light here, so nothing around the theme competes with it. */
	onMount(() => {
		scheme.pin();
		return () => scheme.unpin();
	});

	onMount(() => {
		const hash = new URLSearchParams(location.hash.slice(1)).get('theme');
		if (hash) {
			try {
				take(bring(hash));
				replaceState(location.pathname, {});
				restored = true;
				return;
			} catch {}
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
		variants.push({ ...copy, label: `Variant ${variants.length + 1}` });
		active = variants.length - 1;
	}

	function removeVariant(index: number) {
		if (variants.length < 2) return;
		variants.splice(index, 1);
		active = Math.min(active, variants.length - 1);
		if (variants.length === 1) variants[0].label = '';
	}

	/** Sets token `token` to the colour `value` as shown, under whatever the sliders do. */
	function set(token: string, value: string) {
		if (!parse(value)) return;
		current.base[token] = normal(unadjust(normal(value), current.shift));
	}

	/** Takes a colour from the system picker, which has no alpha, and keeps the token's own. */
	function pick(token: string, value: string) {
		const alpha = parse(colors[token])?.a ?? 1;
		const picked = parse(value);
		if (picked) set(token, hex({ ...picked, a: alpha }));
	}

	function opacity(token: string, percent: number) {
		const color = parse(colors[token]);
		if (color) set(token, hex({ ...color, a: percent / 100 }));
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

	/**
	 * Opens or closes `token`'s row. Closing the row open above it would pull this one up, so the
	 * panel scrolls by the same amount and the row stays under the pointer.
	 */
	function toggle(token: string, from: HTMLElement) {
		const row = from.closest('.token');
		const before = row?.getBoundingClientRect().top ?? 0;
		open = open === token ? null : token;
		requestAnimationFrame(() => {
			if (row && side) side.scrollTop += row.getBoundingClientRect().top - before;
		});
		if (open) locate(token);
	}

	/** Scrolls the canvas to the first place `token` shows, in the mock or among the parts under it. */
	function locate(token: string) {
		focus = token;
		held = performance.now() + HOLD;
		setTimeout(() => {
			const spot =
				document.querySelector('.marks .ring') ?? document.querySelector('.specimens .lit');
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
		open = token;
		requestAnimationFrame(() =>
			list
				?.querySelector(`[data-token="${token}"]`)
				?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
		);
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
		} catch {}
		goto('/themes/submit?from=creator');
	}

	/** The worst reading this token takes part in. */
	function worst(token: string): Reading | undefined {
		return readings.find((reading) => reading.front === token || reading.on === token);
	}

	function alpha(token: string) {
		return Math.round((parse(colors[token])?.a ?? 1) * 100);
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
			<a class="kicker" href="/themes">Themes</a>
			<h1>Theme creator</h1>
		</header>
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
							<label class="swatch" style:--swatch={colors[token]}>
								{#if restored}
									<input
										type="color"
										value={colors[token].slice(0, 7)}
										oninput={(event) => pick(token, event.currentTarget.value)}
										aria-label="Pick {token}"
									/>
								{/if}
							</label>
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
									else event.currentTarget.value = colors[token];
								}}
							/>
							{#if open === token}
								<div class="more">
									<label class="slider">
										<span>Opacity</span>
										<input
											type="range"
											min="0"
											max="100"
											value={alpha(token)}
											style:--track="linear-gradient(90deg, transparent, {colors[token].slice(
												0,
												7
											)}), {CHECKS}"
											oninput={(event) => opacity(token, +event.currentTarget.value)}
										/>
										<output>{alpha(token)}%</output>
									</label>
									{#each readings.filter((item) => (item.front === token || item.on === token) && item.level !== 'good') as item (item.front + item.on + item.over)}
										<div class="pairing">
											<span
												class="sample"
												style:--front={colors[item.front]}
												style:--on={colors[item.on]}
												style:--under={colors[item.over ?? 'background']}>Aa</span
											>
											<span class="pair">
												<code>{item.front}</code> on <code>{item.on}</code>
											</span>
											<span
												class="ratio {item.level}"
												title="Contrast ratio of {item.front} on {item.on}"
												>{ratio(item.ratio)}</span
											>
										</div>
									{/each}
									{#if edited.has(token)}
										<button type="button" class="link" onclick={() => reset(token)}>Reset</button>
									{/if}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/each}
		</section>
		<section class="block">
			<div class="head">
				<h2>Readability</h2>
				<span class="verdict" class:fine={!failing.length} class:broken>
					{broken
						? `${broken} unreadable`
						: failing.length
							? `${failing.length} to fix`
							: 'All readable'}
				</span>
			</div>
			{#if failing.length}
				<ul class="readings">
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
									<code>{reading.front}</code> on <code>{reading.on}</code>
								</span>
								<span
									class="ratio {reading.level}"
									title="Contrast ratio of {reading.front} on {reading.on}"
									>{ratio(reading.ratio)}</span
								>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</aside>

	<div class="canvas" bind:this={canvas}>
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
		</div>
		<TokenMap {colors} {labels} bind:focus onpick={reveal} />
		<Specimens {colors} bind:focus onpick={reveal} />
	</div>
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

	.canvas {
		min-width: 0;
		overflow-y: auto;
		padding: 0 28px 40px;
		scrollbar-width: thin;
	}

	/* stays at the top of the canvas, so the labels switch and the exports are always in reach */
	.toolbar {
		position: sticky;
		top: 0;
		z-index: 6;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 8px;
		padding: 14px 0;
		background: var(--bg);
	}

	.toolbar .btn {
		height: 34px;
		padding: 0 14px;
		font-size: 13px;
	}

	.panel {
		overflow-y: auto;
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

	.verdict {
		font-size: 12px;
		font-weight: 600;
		color: #f59e0b;
	}

	.verdict.fine {
		color: var(--muted-fg);
	}

	.verdict.broken {
		color: #f87171;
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

	.token.lit,
	.token.open {
		background: var(--secondary);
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

	.swatch input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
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

	.more {
		grid-column: 2 / -1;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding-bottom: 4px;
	}

	.more .slider {
		grid-template-columns: 60px 1fr 40px;
	}

	.more .pairing {
		padding: 2px 0;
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

		.panel {
			border-right: 0;
			border-top: 1px solid var(--border);
		}

		.toolbar {
			flex-wrap: wrap;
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
