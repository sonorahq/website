<script lang="ts">
	import { equalizer, hasGain } from '$lib/mock/equalizer.svelte';
	import { player } from '$lib/mock/player.svelte';
	import Control from './Control.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { tip } from '$lib/mock/tip';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	/**
	 * The strip under the equalizer's graph, as the desktop's `OutputMeter`: the output's level
	 * meter, the clip warning and its fix while the output overloads, and at the far end, while
	 * something plays, whether what leaves Sonora is bit-perfect. The mock reads a made-up level off the playing curve ten
	 * times a second and keeps the desktop's ballistics.
	 */

	/** The levels the meter spans, in dBFS, its left edge first. */
	const RANGE: [number, number] = [-48, 6];
	/** The lowest level the meter reads, where silence rests. */
	const FLOOR = -60;
	/** How fast the level and its peak fall, in decibels a second. */
	const FALL = 24;
	const PEAK_HOLD = 1500;
	/** The step the readings are rounded to, in decibels. */
	const STEP = 0.5;
	/** How long the clip warning stays up after the last read that went over. */
	const HOLD = 2000;
	/** How long the warning's figure holds still before it may show a newer worst over. */
	const REFRESH = 1000;
	/** How often the meter is read, as the desktop's signal tick. */
	const TICK = 100;
	/** The rate of the mock's tracks, in kHz. */
	const SOURCE = 44.1;
	/** How many changes the status names before it only counts them. */
	const INLINE = 2;
	/** Below this an overload rounds to no tenth of a decibel at all. */
	const SLIGHT = 0.05;

	let level = $state(FLOOR);
	let peak = $state(FLOOR);
	let peaked = 0;
	let overs: [number, number][] = [];
	let shown = $state<[number, number] | null>(null);

	const share = (db: number) => Math.min(Math.max((db - RANGE[0]) / (RANGE[1] - RANGE[0]), 0), 1);
	const stepped = (db: number) => Math.max(Math.round(db / STEP) * STEP, FLOOR);
	const tenth = (db: number) => Math.round(db * 10) / 10;

	/** How loud the playing music peaks before the equalizer, in dBFS, with a little life in it. */
	function program(now: number): number {
		const swing = 2.2 * Math.sin(now / 410) + 1.4 * Math.sin(now / 157 + 1.3);
		return -6 + swing + 20 * Math.log10(Math.max(player.volume, 0.001));
	}

	/** How much the equalizer raises the loudest peak, its highest boost met by its preamp. */
	const lift = $derived.by(() => {
		if (!equalizer.enabled) return 0;
		let top = 0;
		const filters = equalizer.played.filters;
		const shaped = filters.filter((filter) => filter.on && hasGain(filter.kind) && filter.db > 0);
		for (const filter of shaped) top = Math.max(top, filter.db * 0.8);
		return top + equalizer.preamp;
	});

	$effect(() => {
		if (!sight.seen) return;
		let last = performance.now();
		const timer = setInterval(() => {
			const now = performance.now();
			const fallen = ((now - last) / 1000) * FALL;
			last = now;
			const loud = program(now) + lift;
			const held = equalizer.enabled && equalizer.limiter ? Math.min(loud, 0) : loud;
			const heard = player.playing ? stepped(held) : FLOOR;
			level = Math.max(heard, stepped(level - fallen));
			if (heard >= peak) {
				peak = heard;
				peaked = now;
			} else if (now - peaked >= PEAK_HOLD) {
				peak = Math.max(level, stepped(peak - fallen));
			}
			overs = overs.filter(([seen]) => now - seen < HOLD);
			if (heard > 0) overs.push([now, heard]);
			const worst = overs.length ? tenth(Math.max(...overs.map(([, db]) => db))) : null;
			if (worst === null) shown = null;
			else if (!shown) shown = [worst, now];
			else if (worst !== shown[0] && now - shown[1] >= REFRESH) shown = [worst, now];
		}, TICK);
		return () => clearInterval(timer);
	});

	const full = share(0);
	const filled = $derived(share(level));
	const held = $derived(peak > RANGE[0] ? share(peak) : null);

	/** What changes the sound on its way out, as the desktop's signal path names it. */
	const changes = $derived.by(() => {
		const altered: string[] = [];
		if (settings.normalisation) altered.push('Normalized');
		if (settings.sampleRate !== SOURCE) altered.push(`${SOURCE} → ${settings.sampleRate} kHz`);
		const filters = equalizer.played.filters.filter((filter) => filter.on);
		const shaping = filters.some((filter) => !hasGain(filter.kind) || filter.db !== 0);
		if (equalizer.enabled && (shaping || equalizer.preamp !== 0)) altered.push('EQ');
		if (player.volume < 1) altered.push('Volume');
		return altered;
	});
	const status = $derived(
		changes.length
			? {
					icon: 'info',
					text:
						changes.slice(0, INLINE).join(', ') +
						(changes.length > INLINE ? ` +${changes.length - INLINE}` : ''),
					tip: ['Not bit-perfect due to:', ...changes].join('\n')
				}
			: { icon: 'circle-check', text: 'Bit-perfect', tip: 'Bit-perfect from Sonora' }
	);
</script>

<div class="strip">
	<span class="caption">Level</span>
	<span
		class="meter"
		role="meter"
		aria-label="Level"
		aria-valuenow={level}
		aria-valuemin={-48}
		aria-valuemax={6}
	>
		<span class="clip" style:left="{full * 100}%"></span>
		<span class="fill" style:width="{Math.min(filled, full) * 100}%"></span>
		{#if filled > full}
			<span class="over" style:left="{full * 100}%" style:width="{(filled - full) * 100}%"></span>
		{/if}
		{#if held !== null}
			<span class="tick" class:hot={held > full} style:left="{held * 100}%"></span>
		{/if}
	</span>
	{#if shown}
		<span class="alert"><Icon name="triangle-alert" size={12} /></span>
		<span class="warning">
			<Runout
				text={shown[0] < SLIGHT ? 'Clipping by under 0.1 dB' : `Clipping by ${shown[0]} dB`}
			/>
		</span>
		{#if equalizer.enabled}
			<Control
				variant="outline"
				small
				label="Lower preamp"
				title="Lower preamp"
				onclick={() => shown && equalizer.lowerPreamp(shown[0])}
			/>
		{/if}
	{/if}
	{#if player.playing}
		<span class="status" class:perfect={!changes.length} use:tip={status.tip}>
			<Icon name={status.icon} size={12} />
			<span class="verdict"><Runout text={status.text} /></span>
		</span>
	{/if}
</div>

<style>
	.strip {
		display: flex;
		width: 100%;
		height: 26px;
		align-items: center;
		gap: 10.5px;
		margin-top: 10.5px;
		overflow: hidden;
		font-size: 12px;
	}

	.caption {
		flex: none;
		color: var(--m-muted-foreground);
	}

	.meter {
		position: relative;
		width: 168px;
		height: 4px;
		flex: none;
		border-radius: 999px;
		background: var(--m-muted);
	}

	.meter > span {
		position: absolute;
		top: 0;
		bottom: 0;
	}

	.clip {
		right: 0;
		border-radius: 0 999px 999px 0;
		background: color-mix(in srgb, var(--m-danger) 25%, transparent);
	}

	.fill {
		left: 0;
		border-radius: 999px 0 0 999px;
		background: var(--m-primary);
	}

	.over {
		border-radius: 0 999px 999px 0;
		background: var(--m-danger);
	}

	.tick {
		width: 2px;
		margin-left: -1px;
		background: var(--m-foreground);
	}

	.tick.hot {
		background: var(--m-danger);
	}

	.alert {
		display: flex;
		flex: none;
		color: var(--m-danger);
	}

	.warning {
		display: flex;
		min-width: 0;
		color: var(--m-danger);
		font-weight: 500;
	}

	.status {
		display: flex;
		min-width: 0;
		flex-shrink: 1000;
		align-items: center;
		gap: 5.25px;
		margin-left: auto;
		color: var(--m-muted-foreground);
	}

	.status.perfect {
		color: var(--m-primary);
	}

	.verdict {
		display: flex;
		min-width: 0;
	}
</style>
