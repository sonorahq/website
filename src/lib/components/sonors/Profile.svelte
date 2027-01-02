<script lang="ts">
	import { catalogue, shelf } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { artists } from '$lib/mock/screens';
	import Icon from '../mock/Icon.svelte';
	import Cactus from './Cactus.svelte';

	/**
	 * An example profile on sono.rs. The song playing in the mock is the current one, and the songs
	 * played before it are the latest plays.
	 */
	const numbers = [
		['Plays', '4,186'],
		['Time', '264 h'],
		['Artists', '318'],
		['Songs', '1,207']
	];
	const tabs = ['Overview', 'Plays', 'Artists', 'Albums', 'Songs', 'Loved', 'Reports'];
	const week = [
		['Sun', 46],
		['Mon', 58],
		['Tue', 100],
		['Wed', 37],
		['Thu', 64],
		['Fri', 82],
		['Sat', 51]
	] as const;
	const counts = [612, 418, 365, 241, 198, 126];
	const pictured = artists.filter((artist) => artist.image);
	/** What was played before the songs the mock itself has in its history. */
	const earlier = ['n2', 'b3', 't5', 's10', 'o1'];

	const track = $derived(player.track);
	const plays = $derived(
		[...[...player.past].reverse(), ...earlier].slice(0, 5).flatMap((id) => catalogue.get(id) ?? [])
	);

	/** Minutes since each play began, counted back over the songs after it. */
	const ago = $derived(
		plays.map((_, at) =>
			Math.max(
				Math.round(plays.slice(0, at + 1).reduce((sum, song) => sum + song.length, 0) / 60),
				1
			)
		)
	);
</script>

<div class="profile" aria-label="Example profile on sono.rs" role="img">
	<div class="banner" style:background-image="url('{track.cover}')"></div>

	<div class="bar">
		<span class="brand"><Cactus size={22} /> sono.rs</span>
		<Icon name="search" size={17} />
	</div>

	<div class="head">
		<span class="face">M</span>
		<div class="who">
			<strong>mira</strong>
			<span>sono.rs/mira</span>
		</div>
		<dl>
			{#each numbers as [name, value] (name)}
				<div>
					<dt>{name}</dt>
					<dd>{value}</dd>
				</div>
			{/each}
		</dl>
	</div>

	<div class="tabs">
		{#each tabs as tab, index (tab)}<span class:on={index === 0}>{tab}</span>{/each}
	</div>

	<div class="columns">
		<div class="plays">
			<div class="now">
				<img src={track.cover} width="56" height="56" alt="" />
				<span class="names"><b>{track.title}</b><span>{track.artist}</span></span>
				<span class="live"><Icon name="audio-lines" size={16} /> Listening now</span>
			</div>
			<h4>Recent plays</h4>
			{#each plays as song, index (`${song.id}-${index}`)}
				<div class="play">
					<img src={song.cover} width="42" height="42" alt="" />
					<span class="names"><b>{song.title}</b><span>{song.artist}</span></span>
					<span class="album">{shelf.get(song.album)?.title}</span>
					<span class="when">{ago[index]} min ago</span>
				</div>
			{/each}
		</div>
		<div class="stats">
			<h4>Last 7 days</h4>
			<div class="bars">
				{#each week as [day, share] (day)}
					<span><i style:height="{share}%"></i>{day}</span>
				{/each}
			</div>
			<h4>Top artists</h4>
			<div class="artists">
				{#each pictured.slice(0, 6) as artist, index (artist.id)}
					<span>
						<img src={artist.image} width="72" height="72" alt="" />
						<b>{artist.name.split(' ').at(-1)}</b>
						{counts[index]} plays
					</span>
				{/each}
			</div>
		</div>
	</div>
</div>

<style>
	.profile {
		--ink: #fafafa;
		--quiet: #9a9a9a;
		--hair: rgb(250 250 250 / 0.08);
		position: relative;
		overflow: hidden;
		padding: 0 clamp(18px, 3vw, 34px);
		background: #0b0b0b;
		color: var(--ink);
		user-select: none;
	}

	.banner {
		position: absolute;
		top: -60px;
		left: -60px;
		right: -60px;
		height: 300px;
		background-position: center;
		background-size: cover;
		opacity: 0.75;
		filter: blur(34px) saturate(1.35) brightness(0.72);
		mask-image: linear-gradient(#000 30%, transparent);
		transition: background-image 0.8s ease;
	}

	.bar {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 62px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 9px;
		font-size: 14px;
		font-weight: 600;
	}

	.head {
		position: relative;
		display: flex;
		align-items: flex-end;
		gap: 22px;
		margin-top: 48px;
	}

	.face {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 104px;
		height: 104px;
		border-radius: 50%;
		background: linear-gradient(140deg, #d76a93, #8b3a70);
		font-size: 44px;
		font-weight: 600;
		box-shadow:
			0 0 0 1px var(--hair),
			0 8px 24px rgb(0 0 0 / 0.25);
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4px;
		padding-bottom: 10px;
		color: var(--quiet);
	}

	.who strong {
		font-size: 34px;
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.035em;
		color: var(--ink);
	}

	dl {
		display: flex;
		gap: 38px;
		margin: 0;
		padding-bottom: 10px;
	}

	dt {
		font-size: 12px;
		color: var(--quiet);
	}

	dd {
		margin: 3px 0 0;
		font-size: 17px;
		font-weight: 600;
	}

	.tabs {
		position: relative;
		display: flex;
		width: fit-content;
		margin-top: 26px;
		padding: 3px;
		border-radius: 999px;
		background: rgb(250 250 250 / 0.06);
		font-size: 13px;
		color: var(--quiet);
	}

	.tabs span {
		padding: 7px 13px;
		border-radius: 999px;
	}

	.tabs .on {
		background: rgb(250 250 250 / 0.1);
		color: var(--ink);
	}

	.columns {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 340px;
		gap: 56px;
		margin-top: 34px;
	}

	h4 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.015em;
	}

	img {
		flex: none;
		object-fit: cover;
	}

	.now {
		display: flex;
		align-items: center;
		gap: 14px;
		margin-bottom: 28px;
		padding: 12px;
		border-radius: 20px;
		background: rgb(250 250 250 / 0.06);
	}

	.now img {
		border-radius: 12px;
	}

	.live {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
		padding-right: 8px;
		font-size: 13px;
		color: var(--quiet);
	}

	.plays h4 {
		margin-bottom: 8px;
	}

	.play {
		display: flex;
		align-items: center;
		gap: 13px;
		height: 59px;
	}

	.play + .play {
		border-top: 1px solid var(--hair);
	}

	.play img {
		border-radius: 8px;
	}

	.names {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		font-size: 13px;
		color: var(--quiet);
	}

	.names b,
	.names span,
	.album {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.names b {
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
	}

	.album {
		flex: 0 1 32%;
		font-size: 13px;
		color: var(--quiet);
	}

	.when {
		flex: none;
		width: 76px;
		font-size: 13px;
		text-align: right;
		color: var(--quiet);
	}

	.bars {
		display: flex;
		gap: 8px;
		height: 136px;
		margin: 18px 0 34px;
	}

	.bars span {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
		font-size: 12px;
		color: var(--quiet);
	}

	.bars i {
		width: 100%;
		border-radius: 7px;
		background: linear-gradient(to right, #333, #262626 45%, #212121);
	}

	.artists {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 20px 8px;
		margin-top: 18px;
		padding-bottom: 34px;
	}

	.artists span {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		font-size: 12px;
		color: var(--quiet);
	}

	.artists img {
		margin-bottom: 6px;
		border-radius: 50%;
	}

	.artists b {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
	}

	@media (max-width: 1080px) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}

		.stats,
		.album {
			display: none;
		}
	}

	@media (max-width: 760px) {
		.head {
			flex-wrap: wrap;
			gap: 14px;
			margin-top: 20px;
		}

		.face {
			width: 72px;
			height: 72px;
			font-size: 30px;
		}

		.who strong {
			font-size: 26px;
		}

		dl {
			flex-basis: 100%;
			justify-content: space-between;
			gap: 12px;
		}

		.tabs {
			width: auto;
			margin-right: -40px;
		}

		.live {
			font-size: 0;
		}
	}
</style>
