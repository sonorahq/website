<script lang="ts">
	import Lyrics from './Lyrics.svelte';
	import Queue from './Queue.svelte';

	/** The panel beside the page or in the fullscreen player, showing the song's lyrics or the queue. */
	let {
		tab,
		stripped = false,
		foot = 0,
		perch = 12,
		fade = 0
	}: {
		tab: string;
		/** Whether the panel stands in the fullscreen player, with no title and larger verses. */
		stripped?: boolean;
		/** How far the player bar reaches over the panel's foot. */
		foot?: number;
		/** How far above the panel's foot its floating button stands. */
		perch?: number;
		/** How far up from the foot the queue's rows fade out. */
		fade?: number;
	} = $props();
</script>

<aside class="aside" class:stripped aria-label={tab === 'lyrics' ? 'Lyrics' : 'Queue'}>
	{#if tab === 'queue'}
		<Queue {stripped} {foot} {perch} {fade} />
	{:else}
		{#if !stripped}<header class="head">Lyrics</header>{/if}
		<Lyrics {stripped} {foot} {perch} />
	{/if}
</aside>

<style>
	.aside {
		position: relative;
		display: flex;
		flex: none;
		flex-direction: column;
		width: var(--m-right, 254px);
		overflow: hidden;
		background: var(--m-sidebar);
	}

	.aside.stripped {
		flex: 1;
		width: auto;
		min-width: 0;
		min-height: 0;
		height: 100%;
		background: none;
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		height: 32px;
		padding: 0 14px;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}
</style>
