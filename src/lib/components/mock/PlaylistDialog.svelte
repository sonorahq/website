<script lang="ts">
	import { accounts } from '$lib/mock/accounts.svelte';
	import { library } from '$lib/mock/library.svelte';
	import Control from './Control.svelte';
	import Modal from './Modal.svelte';
	import TabBar from './TabBar.svelte';

	/** The dialog that names a new playlist or folder, up while `library.naming` says so. */

	let name = $state('');
	/** Where the playlist is saved, the streaming service unless the visitor picks the local files. */
	let shelf = $state('service');

	const folder = $derived(library.naming === 'folder');

	function close() {
		library.name(null);
		name = '';
	}

	function save() {
		const wanted = name.trim();
		if (!wanted) return;
		library.make(wanted);
		name = '';
	}

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });
</script>

{#if library.naming}
	<Modal title={folder ? 'Create folder' : 'Create playlist'} ondismiss={close}>
		{#snippet body()}
			<form
				onsubmit={(event) => {
					event.preventDefault();
					save();
				}}
			>
				{#if !folder}
					<TabBar
						label="Save to"
						options={[
							{ id: 'service', label: accounts.current?.name ?? 'Spotify' },
							{ id: 'local', label: 'Local files' }
						]}
						chosen={shelf}
						onpick={(id) => (shelf = id)}
					/>
				{/if}
				<input
					bind:value={name}
					placeholder={folder ? 'Folder name' : 'Playlist name'}
					aria-label={folder ? 'Folder name' : 'Playlist name'}
					autocomplete="off"
					use:focus
				/>
				{#if !folder}
					<Control
						small
						variant="secondary"
						icon="folder-plus"
						label="New folder"
						onclick={() => library.name('folder')}
					/>
				{/if}
			</form>
		{/snippet}
		{#snippet actions()}
			<Control label="Cancel" onclick={close} />
			<Control variant="filled" label="Save" disabled={!name.trim()} onclick={save} />
		{/snippet}
	</Modal>
{/if}

<style>
	form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14px;
		padding: 3px;
		margin: -3px;
	}

	input {
		width: 100%;
		height: 36px;
		padding: 0 14px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-rest);
		color: var(--m-foreground);
		font: inherit;
		outline: none;
	}

	input:focus {
		border-color: color-mix(in srgb, var(--m-primary) 60%, var(--m-border));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	input::placeholder {
		color: var(--m-muted-foreground);
	}
</style>
