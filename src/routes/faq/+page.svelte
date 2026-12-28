<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { onMount, setContext, tick } from 'svelte';
	import EditLink from '$lib/components/EditLink.svelte';
	import Code from '$lib/components/docs/Code.svelte';
	import MenuPath from '$lib/components/docs/MenuPath.svelte';
	import Search from '$lib/components/docs/Search.svelte';
	import Question, { type Accordion } from '$lib/components/faq/Question.svelte';
	import { signingPolicy } from '$lib/data/links';
	import '$lib/prose.css';

	const accordion: Accordion = $state({ open: null });
	setContext('faq', accordion);

	/** Opens the question the URL points at, so links and search results land on an expanded answer. */
	async function reveal() {
		const target = document.getElementById(location.hash.slice(1));
		if (!target?.classList.contains('question')) return;
		accordion.open = target.id;
		await tick();
		target.scrollIntoView({ block: 'start' });
	}

	onMount(() => {
		addEventListener('hashchange', reveal);
		return () => removeEventListener('hashchange', reveal);
	});

	afterNavigate(reveal);
</script>

<svelte:head>
	<title>FAQ · Sonora</title>
	<meta
		name="description"
		content="Fixes for the problems people run into most with Sonora on macOS, Windows and Linux."
	/>
</svelte:head>

<section class="section">
	<div class="page faq">
		<article class="prose">
			<span class="kicker">FAQ</span>
			<h1>Something's not working</h1>
			<p>
				If your problem isn't here, check the
				<a href="/docs/logs">log</a>. It usually names the culprit.
			</p>

			<div class="search"><Search /></div>

			<h2>Installing</h2>
			<div class="questions">
				<Question id="macos-damaged" question="Why does macOS say Sonora is damaged?">
					<p>
						It isn't. Sonora 0.51.0 and newer are signed and notarized by Apple and open on the
						first try. Older versions weren't, so macOS quarantined them. Update, or clear the flag
						on an older copy.
					</p>
					<Code text="xattr -dr com.apple.quarantine /Applications/Sonora.app" />
				</Question>

				<Question id="windows-warning" question="Why does Windows warn about an unknown publisher?">
					<p>
						The Windows builds aren't code-signed yet. The SignPath Foundation will sign them once
						its certificate for Sonora is in place. Until then, click
						<MenuPath steps={['More info', 'Run anyway']} /> the first time. See the
						<a href={signingPolicy}>code signing policy</a> for details.
					</p>
				</Question>

				<Question id="blank-window" question="Why is the window blank, or why won't Sonora start?">
					<p>
						On Linux, Sonora draws with Vulkan, and the Vulkan loader alone isn't enough. You need a
						driver for your GPU, such as <code>mesa-vulkan-drivers</code>,
						<code>vulkan-radeon</code>,
						<code>vulkan-intel</code> or the proprietary NVIDIA driver. Run
						<code>vulkaninfo --summary</code> to see whether one works.
					</p>
					<p>
						If Sonora starts but feels sluggish, <code>SONORA_BLUR=0</code> turns off the lyric blur,
						edge fades and visualizer.
					</p>
				</Question>

				<Question id="linux-no-sound" question="Why is there no sound on Linux?">
					<p>
						Sonora plays through PipeWire or PulseAudio, and falls back to ALSA when neither
						answers. If it says <strong>Sonora cannot reach your sound server</strong>, it fell back
						and ALSA has no route to the server. Install <code>pipewire-pulse</code> and
						<code>pipewire-alsa</code> on PipeWire, or <code>pulseaudio-alsa</code> on PulseAudio, then
						restart Sonora. The AppImage doesn't bundle them either.
					</p>
					<p>
						If it says <strong>No sound output</strong>, see
						<a href="/faq#no-sound-output">the answer for that message</a>.
					</p>
				</Question>

				<Question id="nightly" question="Can I try changes before the next release?">
					<p>
						Yes. Every night <code>main</code> is built into the
						<a href="https://github.com/sonorahq/sonora/releases/tag/nightly-build"
							>nightly prerelease</a
						>, with the same installers, AppImages and binaries as a release. On Arch, install
						<code>sonora-nightly-bin</code>.
					</p>
					<Code text="yay -S sonora-nightly-bin" />
					<p>With Nix, run the flake at its <code>nightly</code> branch.</p>
					<Code text="nix run github:sonorahq/sonora/nightly" />
					<p>
						If Sonora updates itself, as the Windows installer, the macOS disk image and the
						AppImage do, switch between releases and nightlies with
						<MenuPath steps={['Settings', 'General', 'About', 'Release channel']} />. A nightly
						installed before November 19, 2026 doesn't see newer nightlies, so install the latest
						one by hand once. Nightlies skip the testing a release gets, so say you're on one when
						you report a bug.
					</p>
				</Question>
			</div>

			<h2>Signing in</h2>
			<div class="questions">
				<Question id="spotify-sign-in" question="Why does Spotify sign-in fail?">
					<ul>
						<li>Free accounts don't get in. You need Premium.</li>
						<li>
							Your browser hands the session back to Sonora on <code>127.0.0.1:8989</code>. Close
							whatever else holds that port and try again.
						</li>
						<li>
							A region error means Spotify won't serve your account from where you're connecting.
						</li>
					</ul>
				</Question>

				<Question id="sign-in-window" question="Why doesn't the sign-in window open on Linux?">
					<p>
						The login windows for YouTube Music, Apple Music, Deezer and SoundCloud need WebKitGTK,
						either
						<code>webkit2gtk-4.1</code> or <code>4.0</code>. Without it Sonora shows
						<strong>Browser sign-in is unavailable</strong> and offers cookie pasting instead. That works
						just as well.
					</p>
				</Question>

				<Question id="lastfm" question="Why won't Last.fm link?">
					<p>
						Sonora waits five minutes for Last.fm on <code>127.0.0.1:8990</code>. Make sure that
						port is free, then approve Sonora in the browser before the time runs out.
					</p>
					<p>
						If Settings shows <strong>API key refused</strong>, Last.fm doesn't accept the key you
						linked with. Connect again without a key of your own.
					</p>
				</Question>

				<Question id="proxy" question="How do I use Sonora behind a proxy?">
					<p>
						Set <code>HTTPS_PROXY</code>, <code>HTTP_PROXY</code> or <code>ALL_PROXY</code> before starting
						Sonora. SOCKS addresses work as well as HTTP ones.
					</p>
					<Code text="ALL_PROXY=socks5://127.0.0.1:1080 sonora" />
				</Question>
			</div>

			<h2>Playback</h2>
			<div class="questions">
				<Question id="no-sound-output" question="Why does Sonora say No sound output?">
					<p>Your audio device didn't open. Try these in order:</p>
					<ul>
						<li>
							Pick another device in
							<MenuPath steps={['Settings', 'Playback', 'Sound', 'Output device']} />. If you had
							picked one under <strong>Direct to hardware</strong>, go back to
							<strong>System default</strong>.
						</li>
						<li>Close other apps that may be holding the device for themselves.</li>
						<li>
							If you listen through a monitor or TV over HDMI or DisplayPort, choose a different
							profile or format for it in your system's sound settings. On Linux, the profiles are
							in the Configuration tab of <code>pavucontrol</code>.
						</li>
					</ul>
					<p>
						Still silent? The <a href="/docs/logs">log</a> has the reason on the line with
						<code>cannot open audio output</code>.
					</p>
				</Question>

				<Question id="spotify-playback-keys" question="Why does Spotify say Playback key error?">
					<p>
						Spotify doesn't give some accounts the keys Sonora's built-in player needs. Set up
						<a href="/docs/providers#soloist">Soloist</a>, which plays on those accounts too. It
						doesn't run on Intel Macs or Windows on ARM, so Spotify can't play there on such an
						account.
					</p>
				</Question>

				<Question id="widevine" question="Why won't Apple Music play?">
					<p>
						Apple Music needs the Widevine module. When none of your browsers has a copy, Sonora
						offers to download it from Google. If you dismissed that or it never showed up, get it
						from <MenuPath steps={['Settings', 'Playback', 'Widevine module']} />.
					</p>
					<p>
						If tracks fail because your browser's copy is out of date, download Google's copy in the
						same place.
					</p>
				</Question>

				<Question
					id="apple-music-offline"
					question="Why won't my Apple Music downloads play offline?"
				>
					<p>
						Apple Music downloads need an internet connection to play. Downloads from other services
						play offline. See <a href="/docs/downloads">Downloads and offline</a>.
					</p>
				</Question>
			</div>

			<h2>Settings</h2>
			<div class="questions">
				<Question id="settings-not-saved" question="Why don't my settings changes stick?">
					<p>
						You probably broke the formatting of settings.toml. Sonora shows
						<strong>Fix line N of settings.toml to save changes</strong> and won't save anything
						until you fix it. See <a href="/docs/settings">Settings file</a>.
					</p>
					<p>
						If your settings are lost, the previous version is in <code>settings.backup.toml</code>
						next to settings.toml.
					</p>
				</Question>
			</div>

			<p class="more">
				Still stuck? See <a href="/docs/help">Getting help</a>.
			</p>
		</article>

		<div class="source">
			<EditLink path="src/routes/faq/+page.svelte" />
		</div>
	</div>
</section>

<style>
	.faq {
		max-width: 800px;
		padding-top: 72px;
		padding-bottom: 96px;
	}

	.search {
		max-width: 320px;
		margin-bottom: 8px;
	}

	.questions {
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}

	.more {
		margin-top: 24px;
	}

	.source {
		margin-top: 48px;
	}

	@media (max-width: 900px) {
		.faq {
			padding-top: 48px;
			padding-bottom: 64px;
		}
	}
</style>
