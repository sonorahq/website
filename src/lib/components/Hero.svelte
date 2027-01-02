<script lang="ts">
	import { platforms, type Versions } from '$lib/data/platforms';
	import { discord, repo } from '$lib/data/links';
	import { install } from '$lib/install.svelte';
	import Mark from './Mark.svelte';

	let { versions, stars = null }: { versions: Versions; stars?: number | null } = $props();

	const all = $derived(platforms(versions));
</script>

<section id="top" class="hero">
	<div class="inner page">
		<h1 data-enter>Your music<br />on every device</h1>

		<p class="sub" data-enter style="--enter: 0.06s">
			Sonora plays Spotify, Apple Music, YouTube Music, Tidal, Deezer, SoundCloud, Jellyfin, Plex,
			Subsonic and your own files.
		</p>

		<div class="cta" data-enter style="--enter: 0.12s">
			<a class="btn btn-solid" href="#steps">Download</a>
			<a class="btn btn-secondary" href={repo}>
				<Mark name="github" size={16} />
				GitHub
				{#if stars}<span class="count">{(stars / 1000).toFixed(1).replace(/\.0$/, '')}k</span>{/if}
			</a>
			<a class="btn btn-secondary" href={discord}>
				<Mark name="discord" size={16} />
				Discord
			</a>
		</div>

		<ul class="systems" data-enter style="--enter: 0.18s">
			{#each all as entry (entry.id)}
				<li>
					<a href="#steps" onclick={() => install.choose(entry.id)}>
						<Mark name={entry.mark} size={15} />
						{entry.label}
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.hero {
		position: relative;
		margin-top: calc(var(--header) * -1);
		padding-top: var(--header);
	}

	.inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: clamp(64px, 11vh, 120px);
		padding-bottom: clamp(56px, 8vh, 84px);
		text-align: center;
	}

	h1 {
		font-size: clamp(44px, 7vw, 92px);
		line-height: 1;
		letter-spacing: -0.05em;
	}

	.sub {
		max-width: 560px;
		margin-top: 26px;
		font-size: 17px;
		line-height: 1.55;
		color: var(--fg);
		text-wrap: balance;
	}

	.cta {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
		margin-top: 32px;
	}

	.cta .btn-secondary {
		border-color: color-mix(in srgb, var(--fg) 12%, transparent);
		background: color-mix(in srgb, var(--fg) 10%, transparent);
		backdrop-filter: blur(24px) saturate(1.5);
	}

	.cta .btn-secondary:hover {
		background: color-mix(in srgb, var(--fg) 17%, transparent);
	}

	.count {
		padding-left: 9px;
		border-left: 1px solid color-mix(in srgb, var(--fg) 16%, transparent);
		color: color-mix(in srgb, var(--fg) 90%, transparent);
	}

	.systems {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px 26px;
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
		font-size: 13px;
		color: var(--fg);
	}

	.systems a {
		display: inline-flex;
		align-items: center;
		gap: 7px;
	}

	.systems a:hover {
		color: var(--fg);
	}

	@media (max-width: 900px) {
		.inner {
			padding-top: 56px;
			padding-bottom: 48px;
		}

		.sub {
			font-size: 15px;
		}
	}

	/* keeps the three buttons on one line */
	@media (max-width: 480px) {
		.cta {
			gap: 8px;
		}

		.cta .btn {
			padding: 0 16px;
		}

		.count {
			display: none;
		}

		.systems {
			max-width: 290px;
			gap: 12px 22px;
		}
	}
</style>
