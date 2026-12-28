<script lang="ts">
	import { catalogue } from '$lib/mock/album';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { menu, type Item } from '$lib/mock/menu.svelte';
	import { route } from '$lib/mock/route.svelte';
	import Control from './Control.svelte';
	import Ring from './Ring.svelte';
	import { press } from '$lib/mock/motion';

	const remaining = $derived(downloads.remaining);

	function sheet() {
		const items: Item[] = [];
		for (const job of downloads.jobs) {
			if (job.subject !== 'Song') {
				items.push({
					id: `heading-${job.key}`,
					label: job.name,
					cover: job.cover,
					heading: true,
					action: { icon: 'x', title: 'Cancel download', onclick: () => downloads.cancel(job.key) }
				});
			}
			for (const id of job.left) {
				const track = catalogue.get(id);
				if (!track) continue;
				items.push({
					id: `song-${job.key}-${id}`,
					label: job.subject === 'Album' ? track.title : `${track.title} · ${track.artist}`,
					ring: downloads.of(id) ?? 0,
					onclick: () => route.go({ screen: 'song', id }),
					// a song of an album or playlist is cancelled with the rest of it
					action:
						job.subject === 'Song'
							? {
									icon: 'x',
									title: 'Cancel download',
									onclick: () => downloads.cancelSong(id)
								}
							: undefined
				});
			}
		}
		const left = downloads.remaining;
		return {
			items,
			width: 340,
			footer: left
				? [`${Math.floor(left.share * 100)}%`, `About ${left.minutes} min left`]
				: undefined
		};
	}
</script>

{#if remaining}
	<div class="downloads">
		<button
			type="button"
			class="face"
			use:press
			class:open={menu.owner === 'downloads'}
			aria-label="Downloading"
			aria-haspopup="menu"
			aria-expanded={menu.owner === 'downloads'}
			onclick={(event) => menu.from(event.currentTarget, 'downloads', sheet, { align: 'end' })}
		>
			<Ring done={remaining.share} size={14} />
			<span>{remaining.songs} {remaining.songs === 1 ? 'song' : 'songs'} left</span>
		</button>
		<Control
			icon="x"
			title="Cancel all downloads"
			small
			tint="muted"
			onclick={() => {
				downloads.cancelAll();
				menu.close();
			}}
		/>
	</div>
{/if}

<style>
	.downloads {
		display: flex;
		flex: none;
		align-items: center;
	}

	.face {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		height: 26px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: none;
		color: var(--m-foreground);
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.face:hover,
	.face.open {
		background: var(--m-control-hover);
		transition-duration: 0s;
	}
</style>
