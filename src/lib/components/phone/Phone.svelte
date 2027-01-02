<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import { motionVars } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { sight } from '$lib/mock/sight.svelte';
	import { palette } from '$lib/mock/theme';
	import { site } from '$lib/tint.svelte';

	/**
	 * A phone that runs Sonora on the mock's player, so it shows the song the desktop window plays.
	 * The screen is laid out 390 pixels wide and scaled by the `--phone` property of an ancestor.
	 */
	let { kind, children }: { kind: 'ios' | 'android'; children: Snippet } = $props();

	let frame = $state<HTMLElement | null>(null);

	$effect(() => (frame ? sight.watch(frame) : undefined));

	onMount(() => player.join());

	// a small window has no desktop mock to start the song
	$effect(() => {
		void sight.seen;
		untrack(() => player.wake());
	});

	const style = $derived(
		Object.entries(palette(site.cover, true, 'Dark'))
			.map(([name, value]) => `${name}:${value}`)
			.join(';')
	);
</script>

<div class="phone {kind}" bind:this={frame}>
	<div class="screen" style="{style};{motionVars()}" style:--m-radius="10px">
		{@render children()}
		<div class="status" aria-hidden="true">
			<span>{kind === 'ios' ? '09:41' : '9:41'}</span>
			<span class="signs">
				{#if kind === 'ios'}
					<svg width="19" height="12" viewBox="0 0 19 12">
						<rect y="7.6" width="3.2" height="4.4" rx="0.9" />
						<rect x="5" y="5.2" width="3.2" height="6.8" rx="0.9" />
						<rect x="10" y="2.7" width="3.2" height="9.3" rx="0.9" />
						<rect x="15" width="3.2" height="12" rx="0.9" />
					</svg>
				{/if}
				<svg width="17" height="12" viewBox="0 0 17 12">
					<path
						d="M8.5 2.4c2.4 0 4.6.9 6.2 2.5l1.3-1.3A10.7 10.7 0 0 0 8.5.5C5.6.5 3 1.7 1 3.6l1.3 1.3A8.9 8.9 0 0 1 8.5 2.4Zm0 3.9c1.3 0 2.5.5 3.4 1.4l1.3-1.4a6.9 6.9 0 0 0-9.4 0l1.3 1.4c.9-.9 2.1-1.4 3.4-1.4Zm0 3.7 2-2a2.9 2.9 0 0 0-4 0Z"
					/>
				</svg>
				{#if kind === 'ios'}
					<svg width="27" height="13" viewBox="0 0 27 13">
						<rect width="24" height="13" rx="4" />
						<path d="M25 4.3v4.4c.9-.4 1.5-1.2 1.5-2.2S25.9 4.7 25 4.3Z" opacity="0.5" />
					</svg>
				{:else}
					<svg width="9" height="15" viewBox="0 0 9 15">
						<path
							d="M3 0h3v1.6h1.5A1.5 1.5 0 0 1 9 3.1v10.4A1.5 1.5 0 0 1 7.5 15h-6A1.5 1.5 0 0 1 0 13.5V3.1a1.5 1.5 0 0 1 1.5-1.5H3Z"
						/>
					</svg>
				{/if}
			</span>
		</div>
		<span class="camera" aria-hidden="true"></span>
	</div>
</div>

<style>
	.phone {
		--tall: 846px;
		--round: 56px;
		--rim: 9px;
		position: relative;
		flex: none;
		width: calc((390px + var(--rim) * 2) * var(--phone, 1));
		height: calc((var(--tall) + var(--rim) * 2) * var(--phone, 1));
		border-radius: calc((var(--round) + var(--rim)) * var(--phone, 1));
		background: #050505;
		box-shadow:
			inset 0 0 0 1.5px rgb(255 255 255 / 0.17),
			0 40px 90px -20px rgb(0 0 0 / 0.65);
	}

	.android {
		--round: 40px;
	}

	.screen {
		position: absolute;
		top: 0;
		left: 0;
		width: 390px;
		height: var(--tall);
		transform: scale(var(--phone, 1)) translate(var(--rim), var(--rim));
		transform-origin: 0 0;
		overflow: hidden;
		isolation: isolate;
		border-radius: var(--round);
		background: var(--m-background);
		color: var(--m-foreground);
		color-scheme: dark;
		font-size: 15px;
		line-height: 1.3;
		user-select: none;
	}

	.status {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		z-index: 4;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 60px;
		padding: 6px 30px 0 50px;
		font-size: 17px;
		font-weight: 600;
		color: #fff;
		pointer-events: none;
	}

	.android .status {
		height: 48px;
		padding: 2px 26px 0;
		font-size: 15px;
		font-weight: 500;
	}

	.signs {
		display: flex;
		align-items: center;
		gap: 6px;
		fill: currentColor;
	}

	.camera {
		position: absolute;
		top: 13px;
		left: 50%;
		z-index: 5;
		width: 116px;
		height: 34px;
		margin-left: -58px;
		border-radius: 17px;
		background: #000;
	}

	.android .camera {
		top: 15px;
		width: 20px;
		height: 20px;
		margin-left: -10px;
	}
</style>
