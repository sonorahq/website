<script lang="ts">
	import { fading } from '$lib/mock/motion';
	import { together } from '$lib/mock/together.svelte';
	import Control from './Control.svelte';
	import Face from './Face.svelte';

	/** How many faces the summary shows before it counts the rest. */
	const FACES = 6;
	/** The faces in the summary: their size, the ring that keeps one apart from the one it covers, and how far each overlaps the last. */
	const FACE = 32;
	const RING = 1;
	const OVERLAP = 0.5;

	const people = $derived(together.people);
	const session = $derived(together.kind === 'session');
	const summary = $derived(
		`${people.length} ${people.length === 1 ? 'person' : 'people'} in this ${session ? 'Session' : 'Jam'}`
	);
	const pitch = FACE + RING * 2 - FACE * OVERLAP;
	const more = $derived(Math.max(people.length - FACES, 0));
</script>

<aside class="members" aria-label="Members" in:fading>
	<header class="head"><span class="eyebrow">Members</span></header>

	{#if !together.kind}
		<div class="vacancy">Start or join a Session to see who is listening with you</div>
	{:else}
		<div class="gathered">
			<div class="summary">
				<span class="strip">
					<span
						class="faces"
						style:width="{FACE + RING * 2 + pitch * (Math.min(people.length, FACES) - 1)}px"
						style:height="{FACE + RING * 2}px"
					>
						{#each people.slice(0, FACES) as person, at (person.id)}
							<span class="ringed" style:left="{pitch * at}px"><Face {person} size={FACE} /></span>
						{/each}
					</span>
					{#if more}<span class="more">+{more}</span>{/if}
				</span>
				<span class="count">{summary}</span>
			</div>
			<div class="actions">
				<Control
					icon="copy"
					label={session ? 'Copy code' : 'Copy Jam link'}
					title={session ? 'Copy code' : 'Copy Jam link'}
					small
				/>
				<Control
					icon="log-out"
					label={together.hosting
						? session
							? 'End Session'
							: 'End Jam'
						: session
							? 'Leave Session'
							: 'Leave Jam'}
					title="Leave"
					small
					onclick={() => together.leave()}
				/>
			</div>
		</div>

		<div class="rows" role="list" aria-label="Members">
			{#each people as person (person.id)}
				<div class="row" role="listitem" in:fading>
					<span class="pick"><Face {person} size={26} /></span>
					<span class="name">{person.you ? 'You' : person.name}</span>
					{#if person.host}<span class="badge">Host</span>{/if}
					{#if together.hosting && !person.host && !person.you}
						<Control
							label="Remove"
							title="Remove {person.name}"
							small
							onclick={() => together.remove(person.id)}
						/>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</aside>

<style>
	.members {
		display: flex;
		flex: none;
		flex-direction: column;
		width: var(--m-right, 254px);
		overflow: hidden;
		background: var(--m-sidebar);
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		height: 32px;
		padding: 0 7px 0 14px;
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 600;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}

	.vacancy {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		padding: 0 24px;
		text-align: center;
		color: var(--m-muted-foreground);
	}

	.gathered {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		padding: 10.5px;
		border-bottom: 1px solid var(--m-border);
	}

	.summary {
		display: flex;
		max-width: 100%;
		flex-direction: column;
		align-items: center;
		gap: 3.5px;
	}

	.strip {
		display: flex;
		flex: none;
		align-items: center;
		gap: 4.8px;
	}

	.faces {
		position: relative;
		display: block;
		flex: none;
	}

	.ringed {
		position: absolute;
		top: 0;
		display: flex;
		border: 1px solid var(--m-popover);
		border-radius: 50%;
	}

	.more {
		display: flex;
		height: 32px;
		min-width: 32px;
		align-items: center;
		justify-content: center;
		padding: 0 3.5px;
		border-radius: 999px;
		background: var(--m-secondary);
		font-size: 11px;
		color: var(--m-muted-foreground);
	}

	.count {
		max-width: 100%;
		overflow: hidden;
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--m-muted-foreground);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 3.5px;
	}

	.rows {
		display: flex;
		flex: 1;
		min-height: 0;
		flex-direction: column;
		padding: 7px;
		overflow-y: auto;
	}

	.row {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
		height: 42px;
		padding: 0 7px;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.row:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.pick {
		display: flex;
		flex: none;
		padding: 1.5px;
		border: 1.5px solid transparent;
		border-radius: 50%;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.badge {
		flex: none;
		padding: 1.75px 7px;
		border-radius: 999px;
		background: var(--m-muted);
		font-size: 11px;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}
</style>
