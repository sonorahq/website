<script lang="ts">
	import { shelf } from '$lib/mock/album';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { equalizer } from '$lib/mock/equalizer.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { palette } from '$lib/mock/theme';
	import { tip } from '$lib/mock/tip';
	import Logo from '../Logo.svelte';
	import Ambient from './Ambient.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';
	import Visualizer from './Visualizer.svelte';

	/**
	 * The previews of the settings pages where seeing a setting beats reading it, as the
	 * desktop's `preview` module: a miniature of Now playing, the lyrics sheet, the signal path
	 * of the sound and the status Discord shows in a profile and in its member list. Each follows
	 * the settings it pictures, and the Discord cards are also where their names, the badge and the
	 * buttons change.
	 */
	let {
		kind,
		width = 640
	}: {
		kind: 'now-playing' | 'lyrics' | 'sound' | 'discord';
		/** How wide the preview stands, which sets its height by its aspect. */
		width?: number;
	} = $props();

	/** How tall each preview stands for its width: Now playing over the settings or beside
	 *  them, and the lyrics sheet, as the desktop's `ASPECT` and `SIDE_ASPECT`. */
	const NOW_PLAYING = 0.5;
	const BESIDE = 1.35;
	const LYRICS = 0.4;
	/** How much of a preview shows while the feature it pictures is off. */
	const DIMMED = 0.4;
	/** Where the sung line stands down the lyrics sheet, and how far through it the sweep is. */
	const ANCHOR = 0.36;
	const SUNG = 0.55;
	/** The desktop's sample verses, the Japanese one sung with its romanization under it. */
	const SAMPLE = [
		'Arbitrary data',
		'Insert funny text right here',
		'ここに面白い文章を入れてください',
		'I hope this Japanese checks out',
		'The fifth line'
	];
	const ROMANIZED = 'koko ni omoshiroi bunshou o irete kudasai';

	/** The sung line's two texts, the main one and the smaller one under it, if any. */
	const sung = $derived.by(() => {
		const [original, reading] = [SAMPLE[2], ROMANIZED];
		if (!settings.romanized || !settings.scripts.includes('Japanese')) return [original];
		return settings.romanizedFirst ? [reading, original] : [original, reading];
	});

	const tint = $derived(shelf.get(player.track.album)?.tint);
	/** The visualizer's colour, the accent Now playing takes from the cover. */
	const accent = $derived(palette(tint, true, 'Dark')['--m-primary']);
	const beside = $derived(kind === 'now-playing' && width < 400);
	const height = $derived(
		Math.round(
			width * (kind === 'lyrics' ? LYRICS : kind === 'now-playing' && beside ? BESIDE : NOW_PLAYING)
		)
	);

	/** The peaks stop short of the artist line, as in fullscreen, by a pad. */
	const PAD = 8;
	let stage = $state<HTMLElement | null>(null);
	let meta = $state<HTMLElement | null>(null);
	let reach = $state(60);

	$effect(() => {
		if (!stage || !meta) return;
		const measure = () => {
			if (!stage || !meta) return;
			const frame = stage.getBoundingClientRect();
			const words = meta.getBoundingClientRect();
			const scale = frame.height / stage.offsetHeight || 1;
			reach = Math.max((frame.bottom - words.bottom) / scale - PAD, 0);
		};
		const watch = new ResizeObserver(measure);
		watch.observe(stage);
		measure();
		return () => watch.disconnect();
	});

	/** The verse size the lyrics sheet sets the sample in, fullscreen's title size and a little
	 *  more, scaled by the Now playing lyrics size, with the romanization's lane under it. */
	const verse = $derived(27 * settings.fullscreenLyrics);
	const lane = $derived(14 * settings.fullscreenLyrics);
	const haze = (distance: number) =>
		settings.blurLyrics ? Math.pow(Math.min(distance / 2, 1), 0.45) : 0;

	const album = $derived(shelf.get(player.track.album)?.title ?? '');
	const provider = $derived(accounts.current);
	const NAMES = [
		'Sonora',
		'Provider',
		'Music',
		'Title',
		'Artist',
		'Album artist',
		'Artist - Title'
	];
	const BADGES = ['Provider', 'Artist picture', 'Sonora', 'None'];

	/** What the member list can show under a name, and the setting each one stands for. */
	const DISPLAYS: Record<string, string> = {
		'Status name': 'Name',
		Artist: 'Artist',
		Title: 'Title'
	};
	const display = $derived(
		Object.keys(DISPLAYS).find((name) => DISPLAYS[name] === settings.discordDisplay) ??
			'Status name'
	);

	/** The status name that goes out. One that would name the song gives way while details are hidden. */
	const status = $derived.by(() => {
		const name = settings.discordName;
		if (settings.discordAnonymous && !['Provider', 'Music'].includes(name)) return 'Sonora';
		if (name === 'Title') return player.track.title;
		if (name === 'Artist' || name === 'Album artist') return player.track.artist;
		if (name === 'Artist - Title') return `${player.track.artist} - ${player.track.title}`;
		if (name === 'Provider') return provider?.name ?? 'Sonora';
		if (name === 'Music') return 'Music';
		return 'Sonora';
	});

	const listed = $derived.by(() => {
		if (settings.discordAnonymous) return status;
		if (settings.discordDisplay === 'Artist') return player.track.artist;
		if (settings.discordDisplay === 'Title') return player.track.title;
		return status;
	});

	/** Whether the service's songs have a page friends can open, which one's own server lacks. */
	const linked = $derived(!['jellyfin', 'plex', 'subsonic'].includes(provider?.glyph ?? ''));

	/** The buttons under the status: the track on its service, and Sonora's own. A status that is off shows only what would go out. */
	const buttons = $derived(
		[
			{
				id: 'Provider',
				label: `Listen on ${provider?.name}`,
				shown: !!provider && !settings.discordAnonymous && (linked || settings.discord),
				note: linked
					? ''
					: 'Only appears for songs with a public page, not local files or songs from your own server'
			},
			{ id: 'Sonora', label: 'Get Sonora', shown: true, note: '' }
		].filter((one) => one.shown && (settings.discord || settings.discordShown.includes(one.id)))
	);

	/** Time the way Discord counts it, minutes and seconds both padded. */
	function discordClock(seconds: number) {
		const whole = Math.floor(seconds);
		const pad = (value: number) => String(value).padStart(2, '0');
		const hours = Math.floor(whole / 3600);
		return hours
			? `${pad(hours)}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`
			: `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
	}

	function choose(
		trigger: HTMLElement,
		owner: string,
		options: string[],
		current: string,
		pick: (value: string) => void
	) {
		menu.from(
			trigger,
			owner,
			() => ({
				width: 170,
				items: options.map((option) => ({
					id: option,
					label: option,
					selected: option === current,
					onclick: () => pick(option)
				}))
			}),
			{ align: 'start' }
		);
	}

	function flipButton(id: string) {
		settings.discordShown = settings.discordShown.includes(id)
			? settings.discordShown.filter((one) => one !== id)
			: [...settings.discordShown, id];
	}

	/** The sound path from the service to the device, one tile a stage. */
	const steps = $derived([
		{
			icon: provider?.glyph ?? 'music',
			tint: provider?.brand || '',
			label: provider?.name ?? 'Source',
			detail: player.playing ? 'Vorbis · 44.1 kHz · 320 kbps' : 'Not playing'
		},
		...(settings.normalisation
			? [{ icon: 'gauge', tint: '', label: 'Loudness', detail: '−3.2 dB' }]
			: []),
		...(equalizer.enabled
			? [{ icon: 'sliders-horizontal', tint: '', label: 'Equalizer', detail: equalizer.sound }]
			: []),
		...(player.playing && settings.sampleRate !== 44.1
			? [
					{
						icon: 'arrow-right-left',
						tint: '',
						label: 'Resampling',
						detail: `44.1 → ${settings.sampleRate} kHz`
					}
				]
			: []),
		{
			icon: 'speaker',
			tint: '',
			label:
				settings.outputDevice === 'System default' ? 'Default Audio Device' : settings.outputDevice,
			detail: `${settings.sampleRate} kHz`
		}
	]);
</script>

{#if kind === 'sound'}
	<div class="path" role="list" aria-label="Signal path">
		{#each steps as step, at (step.label)}
			{#if at > 0}<span class="link"><Icon name="chevron-right" size={14} /></span>{/if}
			<div class="node" role="listitem" aria-label={step.label}>
				<span class="glyph" style:color={step.tint || undefined}
					><Icon name={step.icon} size={16} /></span
				>
				<span class="label"><Runout text={step.label} /></span>
				{#if step.detail}<span class="detail"><Runout text={step.detail} /></span>{/if}
			</div>
		{/each}
	</div>
{:else if kind === 'discord'}
	<div class="frame surface" class:off={!settings.discord}>
		<div class="discord" role="group" aria-label="Discord status preview">
			<button
				type="button"
				class="header"
				disabled={!settings.discord}
				onclick={(event) =>
					choose(
						event.currentTarget,
						'discord-name',
						NAMES,
						settings.discordName,
						(value) => (settings.discordName = value)
					)}
			>
				<span>Listening to {status}</span>
				{#if settings.discord}<Icon name="chevron-down" size={14} />{/if}
			</button>
			<div class="activity">
				<span class="art">
					{#if settings.discordAnonymous}
						<span class="emblem"><Logo size={68} /></span>
					{:else}
						<img src={player.track.cover} alt="" />
					{/if}
					<button
						type="button"
						class="badge"
						class:ghost={settings.discordBadge === 'None'}
						aria-label="Badge"
						disabled={!settings.discord}
						onclick={(event) =>
							choose(
								event.currentTarget,
								'discord-badge',
								BADGES,
								settings.discordBadge === 'Artist' ? 'Artist picture' : settings.discordBadge,
								(value) => (settings.discordBadge = value === 'Artist picture' ? 'Artist' : value)
							)}
					>
						{#if settings.discordBadge === 'None'}
							<span class="disc"><Icon name="plus" size={14} /></span>
						{:else if settings.discordBadge === 'Sonora'}
							<span class="disc sonora"><Logo size={20} /></span>
						{:else if settings.discordBadge === 'Artist'}
							<span class="disc"><img src={player.track.cover} alt="" /></span>
						{:else}
							<span class="disc" style:--brand={provider?.brand || '#5865f2'}
								><Icon name={provider?.glyph ?? 'music'} size={16} /></span
							>
						{/if}
						<span class="pencil"><Icon name="pencil" size={14} /></span>
					</button>
				</span>
				<span class="lines">
					<span class="title"
						>{settings.discordAnonymous ? 'Listening to music' : player.track.title}</span
					>
					{#if !settings.discordAnonymous}
						<span class="text">{player.track.artist}</span>
						{#if album && settings.discordAlbum}<span class="text">{album}</span>{/if}
					{/if}
					{#if player.playing && settings.discordAnonymous}
						<span class="time lone">{discordClock(player.elapsed)} elapsed</span>
					{:else if player.playing}
						<span class="timing">
							<span class="time">{discordClock(player.elapsed)}</span>
							<span class="bar"><span style:width="{player.progress * 100}%"></span></span>
							<span class="time">{discordClock(player.track.length)}</span>
						</span>
					{/if}
				</span>
			</div>
			<div class="buttons">
				{#each buttons as one (one.id)}
					{@const on = settings.discordShown.includes(one.id)}
					<button
						type="button"
						class="button"
						class:ghost={!on}
						class:noted={!!one.note}
						aria-pressed={on}
						aria-label={one.note ? `${one.label}. ${one.note}` : undefined}
						disabled={!settings.discord}
						use:tip={one.note ? { text: one.note, delay: 0 } : undefined}
						onclick={() => flipButton(one.id)}
					>
						{#if !on}<Icon name="plus" size={14} />{/if}
						{one.label}
						{#if on && settings.discord}<span class="cross"><Icon name="x" size={12} /></span>{/if}
					</button>
				{/each}
			</div>
		</div>
		<div class="discord member" role="group" aria-label="Discord member list preview">
			<span class="disc sonora avatar"><Logo size={20} /></span>
			<button
				type="button"
				class="header"
				aria-label="Member list"
				disabled={!settings.discord}
				onclick={(event) =>
					choose(
						event.currentTarget,
						'discord-display',
						Object.keys(DISPLAYS),
						display,
						(value) => (settings.discordDisplay = DISPLAYS[value])
					)}
			>
				<Icon name="music-filled" size={14} />
				<span class="listed">{listed}</span>
				{#if settings.discord}<Icon name="chevron-down" size={14} />{/if}
			</button>
		</div>
		{#if settings.discord}
			<p class="hint">Click a name, the badge or a button to change it</p>
		{/if}
	</div>
{:else}
	<div class="frame" aria-hidden="true">
		{#if kind === 'now-playing'}
			<!-- a miniature of Now playing: the ambient field, random levels standing in for the
			     spectrum so it moves whether or not anything plays, and the cover over its name -->
			<div
				class="stage"
				class:plain={!settings.ambient}
				style:height="{height}px"
				bind:this={stage}
			>
				{#if settings.ambient}<Ambient
						{tint}
						moving={settings.ambientMotion}
						paused={!sight.seen}
					/>{/if}
				{#if settings.visualizer !== 'Off'}
					<Visualizer color={accent} style={String(settings.visualizer)} wander max={reach} />
				{/if}
				<div class="center">
					<span class="cover">
						<Cover src={player.track.cover} size={Math.round(height * 0.46)} />
					</span>
					<div class="words" bind:this={meta} style:max-width="{width * 0.6}px">
						<span class="title"><Runout text={player.track.title} /></span>
						<span class="artist"><Runout text={player.track.artist} /></span>
					</div>
				</div>
			</div>
		{:else}
			<div
				class="sheet"
				class:plain={!settings.ambient}
				class:off={!settings.lyrics}
				style:height="{height}px"
				style:--verse="{verse}px"
				style:--sung={SUNG}
				style:--lane="{lane}px"
				style:--gap="{verse * 0.6}px"
			>
				{#if settings.ambient}<Ambient
						{tint}
						moving={settings.ambientMotion}
						paused={!sight.seen}
					/>{/if}
				<div class="verses before" style:bottom="{height * (1 - ANCHOR)}px">
					{#each [0, 1] as at (at)}
						<p
							class="verse"
							style:filter="blur({haze(2 - at) * 4}px)"
							style:opacity={1 - haze(2 - at) * 0.4}
						>
							{SAMPLE[at]}
						</p>
					{/each}
				</div>
				<div class="verses after" style:top="{height * ANCHOR}px">
					<div class="sung">
						{#each sung as text, at (text)}
							<p class={at ? 'lane' : 'verse now'} class:swept={settings.karaoke}>
								<span class="words">
									{text}{#if settings.karaoke}<span class="lit">{text}</span>{/if}
								</span>
							</p>
						{/each}
					</div>
					{#each [3, 4] as at (at)}
						<p
							class="verse"
							style:filter="blur({haze(at - 2) * 4}px)"
							style:opacity={1 - haze(at - 2) * 0.4}
						>
							{SAMPLE[at]}
						</p>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	/* a preview framed in the theme's radius with the border around it */
	.frame {
		position: relative;
		width: 100%;
		overflow: hidden;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: var(--m-background);
	}

	.stage,
	.sheet {
		position: relative;
		overflow: hidden;
		background: #0b0b0b;
		color: #fafafa;
	}

	.stage.plain,
	.sheet.plain {
		background: var(--m-background);
		color: var(--m-foreground);
	}

	.center {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3.5px;
	}

	.cover {
		position: relative;
		display: flex;
	}

	.center .words {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3.5px;
		margin-top: 7px;
	}

	.center .words > span {
		display: flex;
		max-width: 100%;
	}

	.center .words .title {
		font-size: 14px;
		font-weight: 600;
	}

	.artist {
		font-size: 12px;
		color: rgb(255 255 255 / 0.62);
	}

	.stage.plain .artist {
		color: var(--m-muted-foreground);
	}

	.sheet.plain {
		--lit: var(--m-foreground);
		--quiet: var(--m-muted-foreground);
	}

	.sheet.off {
		opacity: 0.4;
	}

	/* the verses fade out at the sheet's top and bottom edges, as the lyrics panel does */
	.verses {
		position: absolute;
		right: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		padding: 0 24px;
	}

	.before {
		padding-bottom: var(--gap);
	}

	.sheet {
		--lit: #fafafa;
		--quiet: rgb(250 250 250 / 0.55);
		mask-image: linear-gradient(
			to bottom,
			transparent,
			#000 calc(var(--verse) * 1.25),
			#000 calc(100% - var(--verse) * 1.25),
			transparent
		);
	}

	.verse,
	.lane {
		margin: 0;
		overflow: hidden;
		font-size: var(--verse);
		font-weight: 600;
		line-height: calc((var(--verse) + 2px) * 1.25);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.verses > .verse,
	.sung {
		padding: calc(var(--verse) * 0.15) calc(var(--verse) * 0.45);
	}

	.verse {
		color: color-mix(in srgb, var(--quiet) 60%, transparent);
	}

	.before .verse {
		color: color-mix(in srgb, var(--quiet) 40%, transparent);
	}

	.sung {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
	}

	.sung .now {
		font-size: calc(var(--verse) + 2px);
		color: inherit;
	}

	.lane {
		font-size: var(--lane);
		line-height: 1.25;
	}

	.lane,
	.sung .swept {
		color: var(--quiet);
	}

	.sung .words {
		position: relative;
	}

	.lit {
		position: absolute;
		inset: 0;
		color: var(--lit);
		clip-path: inset(-20% calc((1 - var(--sung)) * 100%) -20% 0);
	}

	.path {
		display: flex;
		width: 100%;
		align-items: stretch;
		gap: 7px;
	}

	.link {
		display: flex;
		flex: none;
		align-items: center;
		color: color-mix(in srgb, var(--m-muted-foreground) 60%, transparent);
	}

	.node {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3.5px;
		padding: 10.5px 7px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: var(--m-background);
	}

	.glyph {
		display: flex;
		color: var(--m-muted-foreground);
	}

	.node .label,
	.node .detail {
		display: flex;
		max-width: 100%;
	}

	.node .label {
		font-size: 12px;
		font-weight: 500;
	}

	.node .detail {
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}

	/* the card Discord shows for the status, in Discord's own colours and sizes */
	.surface {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 20px;
	}

	.surface.off .discord {
		opacity: 0.4;
	}

	.discord {
		display: flex;
		width: 372px;
		max-width: 100%;
		flex-direction: column;
		gap: 12px;
		padding: 12px;
		border-radius: 8px;
		background: #2b2d31;
		font-family: 'Inter', sans-serif;
		line-height: 1.618;
	}

	.discord button {
		font-family: inherit;
		line-height: inherit;
	}

	.header {
		display: flex;
		max-width: 100%;
		align-items: center;
		align-self: flex-start;
		gap: 4px;
		margin: -2px -4px;
		padding: 2px 4px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: #dbdee1;
		font-size: 14px;
		cursor: pointer;
	}

	.header span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.header:disabled,
	.badge:disabled,
	.button:disabled {
		cursor: default;
	}

	/* the line Discord's member list draws under a name, beside its green note */
	.member {
		flex-direction: row;
		align-items: center;
	}

	.member .header {
		align-self: center;
		min-width: 0;
		font-size: 13px;
	}

	.member .header > :global(svg:first-child) {
		flex: none;
		color: #23a55a;
	}

	.avatar {
		flex: none;
	}

	.header:hover:not(:disabled) {
		background: #ffffff14;
	}

	.activity {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.art {
		position: relative;
		flex: none;
		width: 120px;
		height: 120px;
	}

	.art img {
		width: 100%;
		height: 100%;
		border-radius: 8px;
		object-fit: cover;
	}

	/* Sonora's icon as the Discord app wears it, without the mark's own frame */
	.emblem {
		display: flex;
		width: 100%;
		height: 100%;
		align-items: center;
		justify-content: center;
		border-radius: 8px;
		background: #fff;
	}

	.emblem :global(svg),
	.disc.sonora :global(svg) {
		border-radius: 0;
		box-shadow: none;
	}

	.badge {
		position: absolute;
		right: -4px;
		bottom: -4px;
		display: flex;
		padding: 4px;
		border: 0;
		border-radius: 50%;
		background: #2b2d31;
		cursor: pointer;
	}

	.disc {
		display: flex;
		width: 32px;
		height: 32px;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-radius: 50%;
		background: var(--brand);
		color: #fff;
	}

	.disc img {
		border-radius: 0;
	}

	.disc.sonora {
		background: #fff;
	}

	.badge.ghost .disc {
		background: transparent;
		color: #ffffff8c;
		outline: 1px dashed #ffffff4d;
		outline-offset: -1px;
	}

	.pencil {
		position: absolute;
		inset: 4px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: #000000a6;
		color: #fff;
		opacity: 0;
		transition: opacity 140ms ease;
	}

	.badge:hover:not(:disabled) .pencil {
		opacity: 1;
	}

	.lines {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
	}

	.lines .title,
	.lines .text {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.lines .title {
		font-size: 16px;
		font-weight: 600;
		color: #f2f3f5;
	}

	.lines .text {
		font-size: 14px;
		color: #dbdee1;
	}

	.timing {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 8px;
	}

	.time {
		flex: none;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		color: #949ba4;
	}

	.time.lone {
		margin-top: 8px;
	}

	.bar {
		flex: 1;
		height: 4px;
		overflow: hidden;
		border-radius: 2px;
		background: #4e5058;
	}

	.bar span {
		display: block;
		height: 100%;
		border-radius: 2px;
		background: #dbdee1;
	}

	.buttons {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.button {
		position: relative;
		display: flex;
		height: 32px;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border: 0;
		border-radius: 8px;
		background: #4e5058;
		font-size: 14px;
		font-weight: 500;
		color: #fff;
		cursor: pointer;
	}

	.button:hover:not(:disabled) {
		background: #6d6f78;
	}

	.button.ghost {
		background: transparent;
		color: #ffffff8c;
		outline: 1px dashed #ffffff4d;
		outline-offset: -1px;
	}

	.button.ghost:hover:not(:disabled) {
		background: #4e5058;
	}

	.button.noted {
		outline: 1px solid var(--m-status-warning);
		outline-offset: -1px;
	}

	.button.ghost.noted {
		outline-style: dashed;
		color: var(--m-status-warning);
	}

	.cross {
		position: absolute;
		right: 10px;
		display: flex;
		color: #ffffff8c;
	}

	.hint {
		margin: 0;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}
</style>
