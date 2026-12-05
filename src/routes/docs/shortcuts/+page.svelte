<script lang="ts">
	import MenuPath from '$lib/components/docs/MenuPath.svelte';

	/** One row of a shortcut table. `keys` are shown as separate key caps and read left to right. */
	type Shortcut = { keys: string[]; action: string };

	const playback: Shortcut[] = [
		{ keys: ['Space'], action: 'Play or pause' },
		{ keys: ['Ctrl', '←'], action: 'Previous song' },
		{ keys: ['Ctrl', '→'], action: 'Next song' },
		{ keys: ['↑'], action: 'Volume up' },
		{ keys: ['↓'], action: 'Volume down' },
		{ keys: ['←'], action: 'Skip back 5 seconds' },
		{ keys: ['→'], action: 'Skip forward 5 seconds' }
	];

	const navigation: Shortcut[] = [
		{ keys: ['Ctrl', 'K'], action: 'Quick search' },
		{ keys: ['Ctrl', 'F'], action: 'Open search' },
		{
			keys: ['/'],
			action: 'Filter the current page. The arrow and page keys walk what it finds.'
		},
		{ keys: ['Ctrl', ','], action: 'Open settings' },
		{ keys: ['Ctrl', 'R'], action: 'Reload the current page' },
		{ keys: ['Alt', '←'], action: 'Go back' },
		{ keys: ['Alt', '→'], action: 'Go forward' },
		{ keys: ['Esc'], action: 'Close the open dialog or menu, or leave the fullscreen player' },
		{ keys: ['Ctrl', 'Q'], action: 'Quit' }
	];

	const display: Shortcut[] = [
		{ keys: ['F'], action: 'Open or close the fullscreen player' },
		{ keys: ['Q'], action: 'Show or hide the queue' },
		{ keys: ['L'], action: 'Show or hide the lyrics' },
		{ keys: ['F11'], action: 'Make the window fill the screen, or go back' },
		{ keys: ['Ctrl', '+'], action: 'Make the text bigger' },
		{ keys: ['Ctrl', '-'], action: 'Make the text smaller' },
		{ keys: ['Ctrl', '0'], action: 'Put the text back to its default size' }
	];

	const quickSearch: Shortcut[] = [
		{ keys: ['↑'], action: 'Previous result' },
		{ keys: ['↓'], action: 'Next result' },
		{ keys: ['Enter'], action: 'Play the song, or open anything else' },
		{ keys: ['Shift', 'Enter'], action: 'Add the song to the queue. This works in search too.' },
		{ keys: ['Ctrl', 'Enter'], action: "Open the song's page" },
		{ keys: ['Esc'], action: 'Close quick search' }
	];

	const lists: Shortcut[] = [
		{ keys: ['↑'], action: 'Select the previous row' },
		{ keys: ['↓'], action: 'Select the next row' },
		{ keys: ['Shift', '↑'], action: 'Extend the selection up' },
		{ keys: ['Shift', '↓'], action: 'Extend the selection down' },
		{
			keys: ['Page Up'],
			action: 'Select the row a screen up. Hold Shift to extend the selection.'
		},
		{
			keys: ['Page Down'],
			action: 'Select the row a screen down. Hold Shift to extend the selection.'
		},
		{
			keys: ['Home'],
			action: 'Select the first row, also ⌘↑ on macOS. Hold Shift to extend the selection.'
		},
		{
			keys: ['End'],
			action: 'Select the last row, also ⌘↓ on macOS. Hold Shift to extend the selection.'
		},
		{ keys: ['Ctrl', 'A'], action: 'Select every row' },
		{ keys: ['Alt', '↑'], action: 'Move the selected song up in a playlist you own' },
		{ keys: ['Alt', '↓'], action: 'Move the selected song down in a playlist you own' },
		{ keys: ['Enter'], action: 'Play or open the selected row' },
		{ keys: ['Delete'], action: 'Remove the selected rows. Undo on the toast puts them back.' },
		{ keys: ['Esc'], action: 'Clear the selection' }
	];

	const dialogs: Shortcut[] = [
		{ keys: ['Tab'], action: 'Next field' },
		{ keys: ['Shift', 'Tab'], action: 'Previous field' },
		{ keys: ['Enter'], action: 'Confirm' },
		{ keys: ['Esc'], action: 'Close the dialog' }
	];

	const cover: Shortcut[] = [
		{ keys: ['+'], action: 'Zoom in' },
		{ keys: ['-'], action: 'Zoom out' },
		{ keys: ['0'], action: 'Reset the zoom' },
		{ keys: ['Esc'], action: 'Close the viewer' }
	];

	const equalizer: Shortcut[] = [
		{ keys: ['Ctrl', 'Z'], action: 'Undo' },
		{ keys: ['Ctrl', 'Shift', 'Z'], action: 'Redo' },
		{ keys: ['Ctrl', 'Y'], action: 'Redo' }
	];

	const macos: Shortcut[] = [
		{ keys: ['⌘', 'W'], action: 'Close the window' },
		{ keys: ['⌘', 'M'], action: 'Minimize' },
		{ keys: ['⌘', 'H'], action: 'Hide Sonora' },
		{ keys: ['⌥', '⌘', 'H'], action: 'Hide other apps' },
		{ keys: ['⌃', '⌘', 'F'], action: 'Enter or leave full screen' },
		{ keys: ['⌘', '['], action: 'Go back' },
		{ keys: ['⌘', ']'], action: 'Go forward' }
	];

	const sections = [
		{ id: 'playback', title: 'Playback', rows: playback },
		{ id: 'navigation', title: 'Navigation', rows: navigation },
		{ id: 'window', title: 'View and text size', rows: display },
		{ id: 'quick-search', title: 'Quick search', rows: quickSearch },
		{ id: 'lists', title: 'Lists and tables', rows: lists },
		{ id: 'dialogs', title: 'Dialogs', rows: dialogs },
		{ id: 'cover', title: 'Cover viewer', rows: cover },
		{ id: 'equalizer', title: 'Equalizer', rows: equalizer },
		{ id: 'macos', title: 'macOS window', rows: macos }
	];
</script>

<svelte:head>
	<title>Shortcuts · Sonora docs</title>
</svelte:head>

<h1>Shortcuts</h1>
<p>
	On macOS, use <kbd>⌘</kbd> for <kbd>Ctrl</kbd>, except for Previous and Next song, and
	<kbd>⌥</kbd>
	for <kbd>Alt</kbd>. Change any shortcut in <MenuPath steps={['Settings', 'Keybinds']} />. Shuffle
	and Repeat have no key until you set one there.
</p>

<p class="note">
	Shortcuts work only while Sonora has focus. For global keys, bind
	<a href="/docs/command-line">command line</a> commands in your desktop's settings.
</p>

{#each sections as section (section.id)}
	<h2 id={section.id}>{section.title}</h2>
	<table>
		<tbody>
			{#each section.rows as row (row.keys.join('+'))}
				<tr>
					<td>
						<span class="keys">
							{#each row.keys as key (key)}<kbd>{key}</kbd>{/each}
						</span>
					</td>
					<td>{row.action}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/each}
