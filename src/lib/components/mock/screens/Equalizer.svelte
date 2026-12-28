<script lang="ts">
	import {
		CUSTOM,
		devices,
		equalizer,
		hasGain,
		kinds,
		OTHER_DEVICE,
		FREQUENCY_RANGE,
		GAIN_RANGE,
		Q_RANGE,
		profiles,
		TONE_RANGE,
		withKind,
		type Filter,
		type Kind
	} from '$lib/mock/equalizer.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { press, rise } from '$lib/mock/motion';
	import { route } from '$lib/mock/route.svelte';
	import { settingsLayout } from '$lib/mock/settings.svelte';
	import Control from '../Control.svelte';
	import EqField from '../EqField.svelte';
	import EqGraph from '../EqGraph.svelte';
	import EqMeter from '../EqMeter.svelte';
	import Icon from '../Icon.svelte';
	import Modal from '../Modal.svelte';
	import Picker from '../Picker.svelte';
	import ResponseSketch, { sketchImage } from '../ResponseSketch.svelte';
	import Runout from '../Runout.svelte';
	import Segmented from '../Segmented.svelte';
	import SettingRow from '../SettingRow.svelte';
	import SettingsHeader from '../SettingsHeader.svelte';
	import Switch from '../Switch.svelte';

	/**
	 * The equalizer's own page, as the desktop's `EqualizerView` in its `SettingsFrame`: the sound
	 * group with its picker, the response graph, the level strip and either the bass and treble
	 * or the preamp, then in advanced mode the filters, the device rules and Equalizer APO text in
	 * and out. `room` is the content area's width, which the settings column is laid out in.
	 */
	let { room = 662 }: { room?: number } = $props();

	/** The desktop's cover size, which the page's widths are counted in. */
	const COVER = 140;
	/** The sound picker's menu width, and the trigger's width in a wide room. */
	const SOUND_WIDTH = COVER * 2.2;
	const GRAPH_TALL = COVER * 2.8;
	const GRAPH_SHORT = COVER * 2;
	/** A number field's width, the bass and treble slider's, and the gain beside it. */
	const FIELD = COVER * 0.6;
	const TONE_SLIDER = COVER * 1.6;
	const TONE_VALUE = COVER * 0.6;
	/** The widths of a filter row's parts, so they line up from row to row. */
	const KIND = COVER * 0.86;
	const FREQUENCY = COVER * 0.72;
	const GAIN = COVER * 0.62;
	const WIDTH = COVER * 0.62;
	/** How wide a rule's sound column is, so the sounds line up under each other. */
	const SOUND_COLUMN = COVER * 1.4;
	const NAME_DIALOG = COVER * 2.8;
	/** The step the bass and treble move in, and how near 0 dB a drag rests on it. */
	const TONE_STEP = 0.5;
	const TONE_REST = 0.75;
	const NARROW = 170;
	const REGULAR = 190;
	const WIDE_ROOM = 740;
	const ROOMY = 620;

	const layout = $derived(settingsLayout(room));
	const wide = $derived(layout.width >= WIDE_ROOM);
	const roomy = $derived(layout.width >= ROOMY);
	let top = $state(128);

	const figure = (value: number, decimals: number) => {
		const text = value.toFixed(decimals).replace(/\.0+$|(\.\d*?)0+$/, '$1');
		return text === '-0' ? '0' : text;
	};
	const signed = (db: number) => (db > 0 ? `+${figure(db, 1)}` : figure(db, 1));

	const soundOwner = `eq-sound-${Math.random().toString(36).slice(2)}`;
	const soundOpen = $derived(menu.owner === soundOwner);

	/** Opens the menu of every sound under the picker, each led by a sketch of its curve. */
	function openSounds(trigger: HTMLElement) {
		const ink = getComputedStyle(trigger).getPropertyValue('--m-muted-foreground').trim() || '#888';
		menu.from(
			trigger,
			soundOwner,
			() => {
				const all = equalizer.sounds();
				const named = new Set(profiles);
				const items = all.flatMap((sound, at) => {
					const filters = equalizer.curveOf(sound) ?? [];
					const item = {
						id: `sound-${sound}`,
						label: sound,
						cover: sketchImage(filters, ink),
						selected: sound === equalizer.sound,
						onclick: () => equalizer.choose(sound)
					};
					const divider = named.has(sound) && !named.has(all[at - 1]);
					return divider ? [{ id: 'sound-profiles', separator: true }, item] : [item];
				});
				return { width: SOUND_WIDTH, items };
			},
			{ align: 'start' }
		);
	}

	/** The gain a bass or treble slider at `fraction` stands for, resting at 0 dB near it. */
	function toneGain(fraction: number) {
		const [low, high] = TONE_RANGE;
		const gain = low + fraction * (high - low);
		return Math.abs(gain) < TONE_REST ? 0 : Math.round(gain / TONE_STEP) * TONE_STEP;
	}

	/** Drags a bass or treble slider, its thumb's centre following the pointer. */
	function slide(event: PointerEvent, which: 'bass' | 'treble') {
		const track = event.currentTarget as HTMLElement;
		const seek = (clientX: number) => {
			const rect = track.getBoundingClientRect();
			const scale = rect.width / (track.offsetWidth || 1);
			const travel = track.offsetWidth - 12;
			const fraction = Math.min(Math.max(((clientX - rect.left) / scale - 6) / travel, 0), 1);
			equalizer.tone(which, toneGain(fraction));
		};
		track.setPointerCapture(event.pointerId);
		seek(event.clientX);
		const moved = (next: PointerEvent) => seek(next.clientX);
		const done = () => {
			track.removeEventListener('pointermove', moved);
			track.removeEventListener('pointerup', done);
			track.removeEventListener('pointercancel', done);
		};
		track.addEventListener('pointermove', moved);
		track.addEventListener('pointerup', done);
		track.addEventListener('pointercancel', done);
	}

	/** Applies a typed value to filter `filter`, through the model's ranges. */
	function edit(filter: Filter, key: 'hz' | 'db' | 'q', number: number): boolean {
		const ranges = { hz: FREQUENCY_RANGE, db: GAIN_RANGE, q: Q_RANGE };
		const [low, high] = ranges[key];
		if (number < low || number > high) return false;
		equalizer.update(filter.id, { [key]: number });
		return true;
	}

	let naming = $state<'save' | 'rename' | null>(null);
	let name = $state('');
	let deleting = $state(false);
	let nameField = $state<HTMLInputElement | null>(null);

	function openNaming(kind: 'save' | 'rename') {
		name = kind === 'save' ? equalizer.suggestedName() : equalizer.profileName;
		naming = kind;
		queueMicrotask(() => {
			nameField?.focus();
			nameField?.select();
		});
	}

	function submitName() {
		const done = naming === 'save' ? equalizer.saveAs(name) : equalizer.rename(name);
		if (done) naming = null;
	}

	let ruleDevice = $state<string | null>(null);
	let ruleSound = $state<string | null>(null);
	/** The output the mock plays on now, which a rule for it marks. */
	const PLAYING_DEVICE = devices[0];
	const connected = (device: string) =>
		device === OTHER_DEVICE || device === PLAYING_DEVICE || device === 'Studio headphones';
	const governing = $derived(
		equalizer.rules.find((rule) => rule.device === PLAYING_DEVICE)?.device ??
			equalizer.rules.find((rule) => rule.device === OTHER_DEVICE)?.device
	);

	function addRule() {
		if (!ruleDevice || !ruleSound) return;
		equalizer.addRule({ device: ruleDevice, sound: ruleSound });
		ruleDevice = null;
		ruleSound = null;
	}
</script>

{#snippet heading(label: string, icon: string, action?: import('svelte').Snippet)}
	<div class="heading" role="heading" aria-level={2}>
		<span class="eyebrow"><Icon name={icon} size={12} />{label}</span>
		{#if action}{@render action()}{/if}
	</div>
{/snippet}

{#snippet modes()}
	<Segmented
		name="Mode"
		options={[
			{ id: 'simple', label: 'Simple' },
			{ id: 'advanced', label: 'Advanced' }
		]}
		value={equalizer.advanced ? 'advanced' : 'simple'}
		onpick={(id) => equalizer.mode(id === 'advanced')}
	/>
{/snippet}

{#snippet addFilter()}
	<Control
		variant="outline"
		small
		icon="plus"
		label="Add filter"
		title="Add filter"
		disabled={equalizer.full}
		onclick={() => equalizer.add()}
	/>
{/snippet}

{#snippet toneRow(which: 'bass' | 'treble', title: string)}
	{@const gain = equalizer[which]}
	{@const [low, high] = TONE_RANGE}
	{@const fraction = (gain - low) / (high - low)}
	<div class="row">
		<span class="title">{title}</span>
		<div class="controls tone">
			<div
				class="slider"
				style:width="{TONE_SLIDER}px"
				role="slider"
				tabindex="0"
				aria-label={title}
				aria-valuenow={gain}
				aria-valuetext="{signed(gain)} dB"
				onpointerdown={(event) => slide(event, which)}
				onkeydown={(event) => {
					if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
						equalizer.tone(which, toneGain(Math.min(fraction + 0.05, 1)));
					else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
						equalizer.tone(which, toneGain(Math.max(fraction - 0.05, 0)));
				}}
			>
				<span class="track"></span>
				<span class="thumb" style:left="calc((100% - 12px) * {fraction})"></span>
			</div>
			<span class="reset" style:width="{TONE_VALUE}px">
				<Control
					small
					label="{signed(gain)} dB"
					title="Reset to 0 dB"
					disabled={gain === 0}
					onclick={() => equalizer.tone(which, 0)}
				/>
			</span>
		</div>
	</div>
{/snippet}

{#snippet filterRow(filter: Filter, at: number, count: number)}
	{@const selected = equalizer.selected === filter.id}
	{@const number = at + 1}
	{#snippet toggle()}
		<Switch
			checked={filter.on}
			label="Filter {number}"
			onchange={(on) => equalizer.update(filter.id, { on })}
		/>
	{/snippet}
	{#snippet kind(grow: boolean)}
		<span class="kind" style:width={grow ? undefined : `${KIND}px`} class:grow>
			<Picker
				value={filter.kind}
				options={kinds}
				width={NARROW}
				start
				wide
				name="Filter {number} type"
				onpick={(next) => equalizer.update(filter.id, withKind(filter, next as Kind))}
			/>
		</span>
	{/snippet}
	{#snippet remove()}
		<Control
			small
			icon="x"
			title="Remove filter"
			onclick={() => {
				equalizer.remove(filter.id);
				if (equalizer.lit === filter.id) equalizer.light(null);
			}}
		/>
	{/snippet}
	{#snippet values()}
		<span class="cell" style:width={wide || roomy ? `${FREQUENCY}px` : undefined}>
			<EqField
				value={figure(filter.hz, 2)}
				suffix="Hz"
				label="Filter {number} frequency"
				oncommit={(value) => edit(filter, 'hz', value)}
			/>
		</span>
		<span class="cell" style:width={wide || roomy ? `${GAIN}px` : undefined}>
			{#if hasGain(filter.kind)}
				<EqField
					value={figure(filter.db, 2)}
					suffix="dB"
					label="Filter {number} gain"
					oncommit={(value) => edit(filter, 'db', value)}
				/>
			{:else}
				<span class="figure" aria-label="No gain">—</span>
			{/if}
		</span>
		<span class="cell" style:width={wide || roomy ? `${WIDTH}px` : undefined}>
			<EqField
				value={figure(filter.q, 3)}
				suffix="Q"
				label="Filter {number} width"
				oncommit={(value) => edit(filter, 'q', value)}
			/>
		</span>
	{/snippet}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="filter"
		class:selected
		class:wide={roomy}
		role="listitem"
		aria-label="Filter {number}"
		aria-posinset={number}
		aria-setsize={count}
		onclick={() => equalizer.select(filter.id)}
		onkeydown={(event) => event.key === 'Enter' && equalizer.select(filter.id)}
		onpointerenter={() => equalizer.light(filter.id)}
		onpointerleave={() => equalizer.lit === filter.id && equalizer.light(null)}
	>
		{#if roomy}
			{@render toggle()}
			{@render kind(false)}
			<span class="spring"></span>
			{@render values()}
			{@render remove()}
		{:else}
			<div class="lines">
				<div class="line">
					{@render toggle()}
					{@render kind(true)}
					{@render remove()}
				</div>
				<div class="line">{@render values()}</div>
			</div>
		{/if}
	</div>
{/snippet}

<div class="equalizer" style:--m-top="{top}px">
	<div class="screen">
		<div class="column" style:width="{layout.width}px" style:padding-top="{top}px" in:rise>
			<div class="head">
				<span class="back">
					<Control
						small
						icon="chevron-left"
						label="Playback"
						title="Playback"
						tint="muted"
						onclick={() => route.go({ screen: 'settings', tab: 'Playback' })}
					/>
				</span>
				<h1 class="headline">Equalizer</h1>
			</div>

			<div class="body">
				<section class="sound">
					{@render heading('Sound', 'sliders-horizontal', modes)}
					<div class="controls-row">
						<button
							type="button"
							class="sound-picker"
							class:open={soundOpen}
							class:fixed={wide}
							class:full={!wide && !roomy && equalizer.advanced}
							style:width={wide ? `${SOUND_WIDTH}px` : undefined}
							aria-haspopup="menu"
							aria-expanded={soundOpen}
							aria-label="Sound"
							use:press
							onclick={(event) => {
								event.stopPropagation();
								openSounds(event.currentTarget);
							}}
						>
							<ResponseSketch />
							<span class="sound-name"><Runout text={equalizer.sound} /></span>
							<Icon name="chevron-down" />
						</button>
						<Switch
							checked={equalizer.enabled}
							label="Equalizer"
							onchange={() => equalizer.toggle()}
						/>
						<span class="group">
							<Control
								icon="undo-2"
								title="Undo"
								disabled={!equalizer.undoable}
								onclick={() => equalizer.undo()}
							/>
							<Control
								icon="redo-2"
								title="Redo"
								disabled={!equalizer.redoable}
								onclick={() => equalizer.redo()}
							/>
						</span>
						{#if equalizer.advanced}
							<span class="group manage">
								<Control icon="plus" title="Save as profile" onclick={() => openNaming('save')} />
								<Control
									icon="pencil"
									title="Rename profile"
									disabled={equalizer.builtIn}
									onclick={() => openNaming('rename')}
								/>
								<Control
									icon="trash-2"
									title="Delete profile"
									disabled={equalizer.only || equalizer.builtIn}
									onclick={() => (deleting = true)}
								/>
							</span>
						{/if}
					</div>

					<div class="plot">
						<EqGraph
							height={layout.width >= WIDE_ROOM ? GRAPH_TALL : GRAPH_SHORT}
							reshape={equalizer.advanced}
						/>
					</div>
					<EqMeter />

					{#if equalizer.advanced}
						<div class="row">
							<span class="title">Preamp</span>
							<div class="controls preamp">
								<Picker
									value={equalizer.manual ? 'Manual' : 'Automatic'}
									options={['Automatic', 'Manual']}
									width={NARROW}
									name="Preamp"
									onpick={(choice) => equalizer.preampMode(choice === 'Automatic')}
								/>
								<span class="cell" style:width="{FIELD}px">
									{#if equalizer.manual}
										<EqField
											value={figure(equalizer.curve.preamp ?? 0, 2)}
											suffix="dB"
											label="Preamp level"
											oncommit={(db) => equalizer.setPreamp(db)}
										/>
									{:else}
										<span class="figure">{figure(equalizer.ownPreamp, 1)} dB</span>
									{/if}
								</span>
							</div>
						</div>
						<SettingRow
							title="Limiter"
							detail="Turns peaks over full scale down instead of letting them clip, so a boost plays without lowering the preamp. Works while the equalizer is on."
						>
							<Switch
								checked={equalizer.limiter}
								label="Limiter"
								onchange={(on) => equalizer.setLimiter(on)}
							/>
						</SettingRow>
					{:else}
						<div class="tones">
							{@render toneRow('bass', 'Bass')}
							{@render toneRow('treble', 'Treble')}
						</div>
					{/if}
				</section>

				{#if equalizer.advanced}
					<section>
						{@render heading('Filters', 'funnel', addFilter)}
						{#if equalizer.filters.length}
							<div class="filters" class:wide={roomy} role="list" aria-label="Filters">
								{#each equalizer.filters as filter, at (filter.id)}
									{@render filterRow(filter, at, equalizer.filters.length)}
								{/each}
							</div>
						{:else}
							<p class="vacant">
								No filters yet. Add one, pick a preset above, or import a profile.
							</p>
						{/if}
					</section>

					<section>
						{@render heading('Device rules', 'headphones')}
						{#if equalizer.rules.length}
							<div role="list" aria-label="Device rules">
								{#each equalizer.rules as rule, at (rule.device)}
									{@const playing = governing === rule.device}
									{@const live = connected(rule.device)}
									<div
										class="rule"
										class:absent={!live}
										role="listitem"
										aria-label={rule.device}
										aria-posinset={at + 1}
										aria-setsize={equalizer.rules.length}
									>
										<span class="device">
											<span class="device-name">{rule.device}</span>
											{#if playing || !live}
												<span class="marker" class:playing
													>{playing ? 'Playing now' : 'Not connected'}</span
												>
											{/if}
										</span>
										<span class="rule-sound" style:width="{SOUND_COLUMN}px">
											{#if equalizer.curveOf(rule.sound)}<ResponseSketch sound={rule.sound} />{/if}
											<span class="device-name">{rule.sound}</span>
										</span>
										<Control
											small
											icon="x"
											title="Remove rule"
											onclick={() => equalizer.removeRule(rule.device)}
										/>
									</div>
								{/each}
							</div>
						{/if}
						<div class="add-rule">
							<span class="cell" style:width="{REGULAR}px">
								<Picker
									value={ruleDevice ?? 'Choose a device'}
									options={[...devices, OTHER_DEVICE]}
									width={REGULAR}
									start
									wide
									name="Device"
									onpick={(device) => (ruleDevice = device)}
								/>
							</span>
							<span class="cell" style:width="{NARROW}px">
								<Picker
									value={ruleSound ?? 'Choose a sound'}
									options={equalizer.sounds().filter((sound) => sound !== CUSTOM)}
									width={REGULAR}
									start
									wide
									name="Sound"
									onpick={(sound) => (ruleSound = sound)}
								>
									{#snippet leading()}
										{#if ruleSound}<ResponseSketch sound={ruleSound} />{/if}
									{/snippet}
								</Picker>
							</span>
							<span class="spring"></span>
							<Control
								variant="outline"
								small
								icon="plus"
								label="Add rule"
								title="Add rule"
								disabled={!ruleDevice || !ruleSound}
								onclick={addRule}
							/>
						</div>
					</section>

					<section>
						{@render heading('Import and export', 'arrow-up-down')}
						<div class="row">
							<span class="title">Import</span>
							<div class="controls">
								<Control variant="outline" small label="Paste" title="Paste" />
								<Control variant="outline" small label="Import file…" title="Import file…" />
							</div>
						</div>
						<div class="row">
							<span class="title">Export</span>
							<div class="controls">
								<Control
									variant="outline"
									small
									label="Copy"
									title="Copy"
									onclick={() => navigator.clipboard?.writeText(equalizer.export()).catch(() => {})}
								/>
								<Control variant="outline" small label="Export file…" title="Export file…" />
							</div>
						</div>
					</section>
				{/if}
			</div>
		</div>
	</div>

	<SettingsHeader {room} tab="Playback" bind:height={top} />

	{#if naming}
		<Modal
			title={naming === 'save' ? 'Save as profile' : 'Rename profile'}
			width={NAME_DIALOG}
			ondismiss={() => (naming = null)}
		>
			{#snippet body()}
				<input
					class="name"
					bind:this={nameField}
					bind:value={name}
					placeholder="Profile name"
					aria-label="Profile name"
					onkeydown={(event) => {
						if (event.key === 'Enter') submitName();
						else if (event.key === 'Escape') naming = null;
					}}
				/>
			{/snippet}
			{#snippet actions()}
				<Control label="Cancel" title="Cancel" onclick={() => (naming = null)} />
				<Control variant="filled" label="Save" title="Save" onclick={submitName} />
			{/snippet}
		</Modal>
	{/if}

	{#if deleting}
		<Modal
			title="Delete profile"
			detail="Delete “{equalizer.profileName}”? This cannot be undone."
			ondismiss={() => (deleting = false)}
		>
			{#snippet actions()}
				<Control label="Cancel" title="Cancel" onclick={() => (deleting = false)} />
				<Control
					variant="destructive"
					label="Delete"
					title="Delete"
					onclick={() => {
						equalizer.removeProfile();
						deleting = false;
					}}
				/>
			{/snippet}
		</Modal>
	{/if}
</div>

<style>
	.equalizer {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
	}

	/* the rows dissolve into the header's blur and come out of the haze sharp past its tail */
	.screen {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		overflow-y: auto;
		--fade: calc(var(--m-top) + 48px);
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

	.headline {
		display: flex;
		height: 36px;
		align-items: center;
		margin: 0;
		font-size: 24px;
		font-weight: 600;
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 40px;
	}

	section {
		display: flex;
		flex-direction: column;
	}

	.heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		margin-bottom: 8px;
	}

	.eyebrow {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	.controls-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10.5px 7px;
	}

	.sound-picker {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 6px;
		height: 32px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		color: var(--m-foreground);
		font: inherit;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.sound-picker:hover {
		background: var(--m-control-rest);
		transition-duration: 0s;
	}

	.sound-picker.open {
		background: var(--m-control-active);
	}

	.sound-picker.fixed {
		flex: none;
	}

	.sound-picker.full {
		flex: none;
		width: 100%;
	}

	.sound-name {
		display: flex;
		flex: 1;
		min-width: 0;
	}

	.group {
		display: flex;
		align-items: center;
		gap: 3.5px;
	}

	.manage {
		margin-left: auto;
	}

	.plot {
		margin-top: 10.5px;
	}

	.row {
		display: flex;
		min-height: 52px;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
	}

	.title {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.controls {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}

	.controls.tone {
		gap: 10.5px;
	}

	.tones {
		margin-top: 7px;
	}

	.slider {
		position: relative;
		display: flex;
		height: 24px;
		flex: none;
		align-items: center;
		cursor: pointer;
		touch-action: none;
		outline: none;
	}

	.track {
		width: 100%;
		height: 4px;
		border-radius: 999px;
		background: var(--m-muted);
	}

	.thumb {
		position: absolute;
		top: 6px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--m-foreground);
	}

	.reset {
		display: flex;
		flex: none;
	}

	.reset :global(button) {
		width: 100%;
	}

	.cell {
		display: flex;
		flex: none;
		min-width: 0;
	}

	.cell :global(.picker) {
		width: 100%;
	}

	.figure {
		display: flex;
		width: 100%;
		height: 26px;
		align-items: center;
		justify-content: flex-end;
		padding: 0 10.5px;
		font-size: 13px;
		color: var(--m-muted-foreground);
		white-space: nowrap;
	}

	.filters {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
	}

	.filters.wide {
		gap: 0;
	}

	.filter {
		display: flex;
		align-items: center;
		gap: 7px;
		margin: 0 -10.5px;
		padding: 7px 10.5px;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.filter.wide {
		height: 52px;
		padding-top: 0;
		padding-bottom: 0;
	}

	.filter:hover:not(.selected) {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.filter.selected {
		background: var(--m-secondary-active);
		transition-duration: 0s;
	}

	.kind {
		display: flex;
		flex: none;
		min-width: 0;
	}

	.kind.grow {
		flex: 1;
	}

	.spring {
		flex: 1;
	}

	.lines {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 7px;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 7px;
	}

	.line .cell {
		flex: 1;
	}

	.vacant {
		display: flex;
		justify-content: center;
		margin: 0;
		padding: 16px;
		border: 1px dashed var(--m-border);
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		font-size: 13px;
		text-align: center;
		color: var(--m-muted-foreground);
	}

	.rule {
		display: flex;
		height: 52px;
		align-items: center;
		gap: 10.5px;
	}

	.rule.absent {
		color: var(--m-muted-foreground);
	}

	.device {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 7px;
	}

	.device-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.marker {
		flex: none;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.marker.playing {
		color: var(--m-primary);
	}

	.rule-sound {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}

	.add-rule {
		display: flex;
		min-height: 52px;
		flex-wrap: wrap;
		align-items: center;
		gap: 7px;
	}

	.name {
		height: 36px;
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

	.name:focus {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}
</style>
