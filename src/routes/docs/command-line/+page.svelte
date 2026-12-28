<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';

	/** One row of the command table, the command as typed and what it does. */
	type Command = { command: string; action: string };

	const playback: Command[] = [
		{ command: 'sonora play / pause / toggle', action: 'Resume, pause, or switch between the two' },
		{ command: 'sonora next / prev', action: 'Skip to the next song, or go back' },
		{
			command: 'sonora seek 50 | 1:30 | +10',
			action: 'Jump to a percent, to a time, or by a number of seconds'
		},
		{
			command: 'sonora volume [N | +N | -N]',
			action: 'Print the volume, set it from 0 to 100, or step it'
		},
		{ command: 'sonora mute [on | off | toggle]', action: 'Print or switch mute' },
		{ command: 'sonora shuffle [on | off | toggle]', action: 'Print or switch shuffle' },
		{ command: 'sonora repeat [off | all | one]', action: 'Print or set repeat' },
		{
			command: 'sonora like [on | off | toggle]',
			action: 'Print whether the current song is liked, or change it'
		}
	];

	const queue: Command[] = [
		{ command: 'sonora play <file or link>...', action: 'Play now, then carry on with the queue' },
		{ command: 'sonora play -s <query>', action: 'Play the best search hit now' },
		{ command: 'sonora add <file or link>...', action: 'Queue after the songs you queued by hand' },
		{ command: 'sonora play-next <file or link>...', action: 'Queue right after the current song' },
		{ command: 'sonora add -s <query>', action: 'Queue the best search hit' },
		{ command: 'sonora add --at N ...', action: 'Queue at position N, where 1 plays next' },
		{ command: 'sonora search <query> [-n N]', action: 'Search the current provider' },
		{
			command: 'sonora queue',
			action: 'Print what played, what plays and what follows, without changing it'
		},
		{ command: 'sonora queue remove <uid>', action: 'Take an upcoming song out of the queue' },
		{ command: 'sonora queue move <uid> <gap>', action: 'Move an upcoming song, 0 being next' },
		{ command: 'sonora queue clear', action: 'Drop everything after the current song' }
	];

	const playlists: Command[] = [
		{ command: 'sonora playlist list', action: 'List your playlists with their ids' },
		{
			command: 'sonora playlist create <name> [--tracks ID...] [--local]',
			action: 'Create a playlist, optionally with songs in it'
		},
		{ command: 'sonora playlist rename <id> <name>', action: 'Rename a playlist' },
		{ command: 'sonora playlist public <id> on | off', action: 'Make a playlist public or not' },
		{ command: 'sonora playlist add <id> <track>...', action: 'Add songs to a playlist' },
		{ command: 'sonora playlist remove <id> <track>...', action: 'Take songs out of a playlist' },
		{ command: 'sonora playlist delete <id>', action: 'Delete a playlist' }
	];

	const status: Command[] = [
		{ command: 'sonora current', action: 'Print what plays now as JSON' },
		{ command: 'sonora watch [--position]', action: 'Print a line of JSON on every change' },
		{ command: 'sonora lyrics', action: 'Print the lyrics of the current song with their times' },
		{ command: 'sonora providers', action: 'List the providers and which one is current' },
		{ command: 'sonora provider [slug]', action: 'Print the current provider, or switch' },
		{
			command: 'sonora session [start | join CODE | leave]',
			action: 'Print, start, join or leave a Session'
		},
		{ command: 'sonora completions <shell>', action: 'Print a completion script' },
		{ command: 'sonora --version', action: 'Print the version' }
	];

	const sections = [
		{ id: 'playback', title: 'Playback', rows: playback },
		{ id: 'queue', title: 'Queue and search', rows: queue },
		{ id: 'playlists', title: 'Playlists', rows: playlists },
		{ id: 'status', title: 'Status and the rest', rows: status }
	];

	const examples = `sonora toggle
sonora current | jq -r .track.title
sonora play -s "What's Up?"
sonora search daft punk --json | jq -r '.[0].link'`;

	const watch = `sonora watch | jq --unbuffered -r '.track.title // ""'`;

	const completions = `sonora completions bash > ~/.local/share/bash-completion/completions/sonora
sonora completions zsh > "\${fpath[1]}/_sonora"
sonora completions fish > ~/.config/fish/completions/sonora.fish`;
</script>

<svelte:head>
	<title>Command line · Sonora docs</title>
</svelte:head>

<h1>Command line</h1>
<p>
	Control a running Sonora from a terminal, a script or a key binding with the <code>sonora</code>
	command. Run <code>sonora --help</code> for everything it can do.
</p>

<Code text={examples} />
<p class="note">
	With Flatpak, run commands through the sandbox: <code
		>flatpak run io.github.nolight132.sonora next</code
	>.
</p>

{#each sections as section (section.id)}
	<h2 id={section.id}>{section.title}</h2>
	<table>
		<tbody>
			{#each section.rows as row (row.command)}
				<tr>
					<td><code>{row.command}</code></td>
					<td>{row.action}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/each}

<h2 id="details">Details</h2>
<p>
	<code>-s</code> picks a song. Add <code>-t album</code>, <code>-t artist</code> or
	<code>-t playlist</code> for another kind, or <code>--local</code> to search your local music. Links
	have to belong to the current provider.
</p>

<h2 id="scripts">Scripts and status bars</h2>
<p>
	Add <code>--json</code> to any command for one line of JSON. <code>watch</code> prints a new line
	on every change, and <code>--position</code> adds one every second.
</p>
<Code text={watch} />
<p>
	<code>audio</code> in <code>current</code> and <code>watch</code> has the codec, sample rate, bit
	depth, bitrate and output device, and whether your server transcoded the song. It is
	<code>null</code> while another device plays.
</p>
<p>
	A command exits with 0 when done, 1 when Sonora refused it, 2 when the command line is wrong and 3
	when Sonora isn't running.
</p>

<h2 id="completions">Shell completions</h2>
<p>The AUR, Nix and Homebrew packages already install completions. Otherwise, generate them:</p>
<Code text={completions} />
