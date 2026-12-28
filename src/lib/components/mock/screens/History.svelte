<script lang="ts">
	import { runtime } from '$lib/mock/album';
	import { library } from '$lib/mock/library.svelte';
	import { historyColumns } from '$lib/mock/screens';
	import Control from '../Control.svelte';
	import Modal from '../Modal.svelte';
	import PageHero from '../PageHero.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Table from '../Table.svelte';

	let clearing = $state(false);

	const rows = $derived(library.heard);
	const total = $derived(rows.reduce((sum, track) => sum + track.length, 0));
	const count = $derived(`${rows.length} ${rows.length === 1 ? 'song' : 'songs'}`);
</script>

<div class="frame">
	<PageScroll side={0}>
		<PageHero
			title="Recents"
			eyebrow="Playlist"
			fallback="rotate-ccw-clock"
			accent
			band="accent"
			meta={total ? [count, runtime(total)] : [count]}
		>
			{#snippet actions()}
				<Control
					variant="secondary"
					icon="trash-2"
					label="Clear history"
					disabled={!rows.length}
					onclick={() => (clearing = true)}
				/>
			{/snippet}
		</PageHero>
		{#if rows.length}
			<Table
				columns={historyColumns}
				{rows}
				history
				origin={{ name: 'Recents', kind: 'Playlist' }}
			/>
		{:else}
			<p>Tracks you play will appear here.</p>
		{/if}
	</PageScroll>

	{#if clearing}
		<Modal
			title="Clear listening history"
			detail="Every play is removed from this device. This cannot be undone."
			ondismiss={() => (clearing = false)}
		>
			{#snippet actions()}
				<Control label="Cancel" onclick={() => (clearing = false)} />
				<Control
					variant="destructive"
					label="Delete"
					onclick={() => {
						library.forget();
						clearing = false;
					}}
				/>
			{/snippet}
		</Modal>
	{/if}
</div>

<style>
	.frame {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	p {
		margin: 0;
		padding: 7px 24px;
		color: var(--m-muted-foreground);
	}
</style>
