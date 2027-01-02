<script lang="ts">
	import { catalogue } from '$lib/mock/album';
	import { reveal } from '$lib/reveal';
	import { sonors } from '$lib/data/links';
	import Glyph from './Glyph.svelte';
	import Reeded from './Reeded.svelte';
	import Cactus from './sonors/Cactus.svelte';
	import Profile from './sonors/Profile.svelte';

	const services = [
		['spotify', 'Spotify'],
		['applemusic', 'Apple Music'],
		['youtubemusic', 'YouTube Music'],
		['tidal', 'Tidal'],
		['deezer', 'Deezer'],
		['soundcloud', 'SoundCloud']
	];

	/** Where sono.rs imports plays from, as its import page lists them. */
	const sources = [
		['lastfm', 'Last.fm'],
		['listenbrainz', 'ListenBrainz'],
		['spotify', 'Spotify'],
		['applemusic', 'Apple Music'],
		['youtubemusic', 'YouTube Music'],
		['deezer', 'Deezer'],
		['tidal', 'Tidal'],
		['soundcloud', 'SoundCloud'],
		['jellyfin', 'Jellyfin'],
		['maloja', 'Maloja']
	];

	const friends = [
		{ name: 'Ava', hue: 35, song: 'b3' },
		{ name: 'Jonas', hue: 150, song: 's6' },
		{ name: 'Lena', hue: 215, song: 'p1' }
	].map((friend) => ({ ...friend, track: catalogue.get(friend.song)! }));

	const devices = [
		{ id: 'desktop', name: 'Desktop', icon: 'monitor' },
		{ id: 'iphone', name: 'iPhone', icon: 'smartphone' },
		{ id: 'pixel', name: 'Pixel', icon: 'smartphone' }
	];
	let device = $state('desktop');
</script>

<section id="sonors" class="section">
	<div class="page">
		<div class="head" use:reveal>
			<div>
				<a class="brand" href={sonors}><Cactus size={30} /> sono.rs</a>
				<h2>One history<br />for all your music</h2>
			</div>
			<a class="btn btn-primary" href={sonors}>Open sono.rs</a>
		</div>

		<div class="plate">
			<Reeded />
			<div class="window"><Profile /></div>
		</div>

		<div class="cells">
			<article class="wide">
				<h3>Share a song as one link for every service</h3>
				<!-- sono.rs reads the link from the query, so the form needs no script -->
				<form action="{sonors}/t" method="get" target="_blank" rel="noopener">
					<Glyph name="link" size={17} />
					<input
						type="url"
						name="url"
						required
						placeholder="Paste a song link"
						aria-label="Song link"
						autocomplete="off"
					/>
					<button type="submit" class="btn btn-primary">Open</button>
				</form>
				<ul class="marks">
					{#each services as [glyph, name] (name)}
						<li title={name}><Glyph name={glyph} size={24} /><span class="hidden">{name}</span></li>
					{/each}
				</ul>
			</article>

			<article>
				<h3>See what your friends listen to</h3>
				<ul class="friends">
					{#each friends as friend (friend.name)}
						<li>
							<span class="face" style:--hue={friend.hue}>{friend.name[0]}</span>
							<span class="names">
								<b>{friend.name}</b>
								<span>{friend.track.title}</span>
							</span>
							<img src={friend.track.cover} width="38" height="38" alt="" loading="lazy" />
						</li>
					{/each}
				</ul>
			</article>

			<article>
				<h3>Control Sonora on your other devices</h3>
				<div class="devices" role="radiogroup" aria-label="Example devices">
					{#each devices as entry (entry.id)}
						<button
							type="button"
							role="radio"
							aria-checked={device === entry.id}
							class:on={device === entry.id}
							onclick={() => (device = entry.id)}
						>
							<Glyph name={entry.icon} size={18} />
							<span class="names">
								<b>{entry.name}</b>
								{#if device === entry.id}<span>Playing from this device</span>{/if}
							</span>
						</button>
					{/each}
				</div>
			</article>

			<article class="wide">
				<h3>Import your plays</h3>
				<ul class="sources">
					{#each sources as [glyph, name] (name)}
						<li><Glyph name={glyph} size={17} />{name}</li>
					{/each}
				</ul>
			</article>
		</div>
	</div>
</section>

<style>
	.page {
		padding-top: 96px;
		padding-bottom: 110px;
	}

	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 13px;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.03em;
	}

	h2 {
		margin-top: 26px;
		font-size: clamp(36px, 5vw, 64px);
		line-height: 1.04;
		letter-spacing: -0.045em;
	}

	.plate {
		position: relative;
		margin-top: 48px;
		height: 800px;
		padding: clamp(28px, 6vw, 72px) clamp(16px, 7vw, 92px) 0;
		overflow: hidden;
		border-radius: 28px;
		background: #08254a;
	}

	.window {
		position: relative;
		height: 100%;
		overflow: hidden;
		border-radius: 18px 18px 0 0;
		background: #0b0b0b;
		box-shadow:
			0 0 0 1px rgb(255 255 255 / 0.1),
			0 30px 90px rgb(0 0 0 / 0.5);
	}

	/* two rows of two, divided by hairlines and with the wide cells across from each other */
	.cells {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		margin-top: 20px;
	}

	article {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 32px;
		grid-column: span 5;
		min-height: 300px;
		padding: 40px 0 40px 40px;
	}

	.wide {
		grid-column: span 7;
	}

	article:nth-child(odd) {
		padding-left: 0;
		padding-right: 40px;
		border-right: 1px solid var(--border);
	}

	article:nth-child(n + 3) {
		border-top: 1px solid var(--border);
	}

	h3 {
		max-width: 22ch;
		font-size: 22px;
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: -0.025em;
		text-wrap: balance;
	}

	form {
		display: flex;
		align-items: center;
		gap: 12px;
		max-width: 560px;
		padding: 6px 6px 6px 20px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--card);
		color: var(--muted-fg);
	}

	form:focus-within {
		border-color: var(--muted-fg);
	}

	input {
		flex: 1;
		min-width: 0;
		border: none;
		outline: none;
		background: none;
		color: var(--fg);
		font: inherit;
		font-size: 15px;
	}

	input::placeholder {
		color: var(--muted-fg);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.marks {
		display: flex;
		flex-wrap: wrap;
		gap: 22px;
		color: var(--muted-fg);
	}

	.hidden {
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.friends li,
	.devices button {
		display: flex;
		align-items: center;
		gap: 13px;
		width: 100%;
		height: 56px;
	}

	.friends li + li {
		border-top: 1px solid var(--line);
	}

	.friends img {
		border-radius: 9px;
		object-fit: cover;
	}

	.face {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: hsl(var(--hue) 45% 42%);
		color: #fff;
		font-weight: 600;
	}

	.names {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		font-size: 13px;
		color: var(--muted-fg);
		text-align: left;
	}

	.names b {
		font-size: 14px;
		font-weight: 500;
		color: var(--fg);
	}

	.names span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.devices button {
		padding: 0 16px;
		border-radius: 16px;
		color: var(--muted-fg);
	}

	.devices button:hover {
		background: var(--card);
	}

	.devices .on {
		background: var(--secondary);
		color: var(--primary);
	}

	.sources {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.sources li {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		height: 42px;
		padding: 0 18px 0 15px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--card);
	}

	@media (max-width: 900px) {
		.page {
			padding-top: 56px;
			padding-bottom: 64px;
		}

		.head {
			flex-direction: column;
			align-items: flex-start;
		}

		.plate {
			height: 560px;
			margin-top: 32px;
			border-radius: 22px;
		}

		.cells {
			grid-template-columns: minmax(0, 1fr);
		}

		article,
		.wide {
			grid-column: auto;
			min-height: 0;
			gap: 24px;
			padding: 30px 0;
		}

		article:nth-child(odd) {
			padding-right: 0;
			border-right: none;
		}

		article + article {
			border-top: 1px solid var(--border);
		}
	}
</style>
