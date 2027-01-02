import { android, ios, repo, signingPolicy } from './links';

const releases = `${repo}/releases`;

/** Assets of the nightly prerelease, which keep their names from one night to the next. */
const nightly = `${releases}/download/nightly-build`;

/** A file to download. `detail` names the machines it runs on. */
export type Download = { label: string; href: string; detail?: string };

/** Another way to install: a `command` to copy, several `links` side by side, or one `href` for the whole row. */
export type Option = {
	title: string;
	command?: string;
	href?: string;
	links?: { label: string; href: string }[];
};

/** The latest release of each app, as far as GitHub answered at build time. `file` is the package to download. */
export type Versions = {
	desktop: string | null;
	ios: { tag: string | null; file: string | null };
	android: { tag: string | null; file: string | null };
};

export type Platform = {
	id: 'windows' | 'macos' | 'linux' | 'ios' | 'android';
	label: string;
	mark: string;
	version: string | null;
	/** The main button. */
	main: Download;
	/** A smaller link under the main button, such as the build for another architecture. */
	alternate?: Download;
	/** Address of the code signing policy, linked in small text under the buttons. */
	policy?: string;
	options: Option[];
};

/**
 * The install choices for each system, in the order the tabs show them. Release assets with the
 * version in their name link to the releases page until the latest tag is known.
 */
export function platforms(versions: Versions): Platform[] {
	const version = versions.desktop;
	const asset = (name: string) =>
		version ? `${releases}/download/${version}/sonora-${version}-${name}` : `${releases}/latest`;

	return [
		{
			id: 'windows',
			label: 'Windows',
			mark: 'windows',
			version,
			main: {
				label: 'Download for Windows',
				href: `${releases}/latest/download/Sonora-Setup.exe`,
				detail: '64-bit'
			},
			alternate: {
				label: 'ARM installer',
				href: `${releases}/latest/download/Sonora-Setup-arm64.exe`
			},
			policy: signingPolicy,
			options: [
				{ title: 'WinGet', command: 'winget install SonoraHQ.Sonora' },
				{ title: 'Portable', href: `${releases}/latest` },
				{ title: 'Nightly', href: `${nightly}/Sonora-Setup.exe` }
			]
		},
		{
			id: 'macos',
			label: 'macOS',
			mark: 'apple',
			version,
			main: {
				label: 'Download for Mac',
				href: asset('macos.dmg'),
				detail: 'Apple silicon and Intel, macOS 11 or later'
			},
			options: [
				{ title: 'Homebrew', command: 'brew install --cask nolight132/tap/sonora' },
				{ title: 'Nightly', href: `${nightly}/sonora-nightly-macos.dmg` }
			]
		},
		{
			id: 'linux',
			label: 'Linux',
			mark: 'linux',
			version,
			main: {
				label: 'Install with Flatpak',
				href: 'https://sonorahq.github.io/sonora/sonora.flatpakref'
			},
			options: [
				{
					title: 'Flatpak',
					command: 'flatpak install --user https://sonorahq.github.io/sonora/sonora.flatpakref'
				},
				{ title: 'AUR', command: 'yay -S sonora-bin' },
				{ title: 'Nix', command: 'nix run github:sonorahq/sonora/stable' },
				{ title: 'Snap', command: 'sudo snap install sonora' },
				{
					title: 'AppImage',
					links: [
						{ label: '64-bit', href: asset('x86_64.AppImage') },
						{ label: 'ARM', href: asset('aarch64.AppImage') }
					]
				},
				{ title: 'Other', href: 'https://repology.org/project/sonora/versions' },
				{ title: 'Nightly', href: `${releases}/tag/nightly-build` }
			]
		},
		{
			id: 'ios',
			label: 'iPhone',
			mark: 'apple',
			version: versions.ios.tag,
			main: {
				label: 'Download IPA',
				href: versions.ios.file ?? `${ios}/releases/latest`,
				detail: 'iOS 18 or later'
			},
			options: [
				{ title: 'Sign with AltStore', href: 'https://altstore.io' },
				{ title: 'Sign with SideStore', href: 'https://sidestore.io' },
				{ title: 'Instructions', href: `${ios}#installation` }
			]
		},
		{
			id: 'android',
			label: 'Android',
			mark: 'android',
			version: versions.android.tag,
			main: {
				label: 'Download APK',
				href: versions.android.file ?? `${android}/releases/latest`,
				detail: 'Android 8 or later'
			},
			options: [
				{
					title: 'F-Droid',
					href: 'https://fdroid.link/#https://sonorahq.github.io/fdroid/repo?fingerprint=CEF762980DBB9541EA610841F27CDC6DFE6CAF626BFD518B8410DEDE5BBB1C8B'
				},
				{
					title: 'Obtainium',
					href: 'https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/sonorahq/sonora-android'
				},
				{ title: 'Instructions', href: `${android}#installation` }
			]
		}
	];
}

/** Picks the install tab for the visitor's OS, falling back to Windows. */
export function detectPlatform(): Platform['id'] {
	const hint =
		(navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
		'';
	const ua = navigator.userAgent;
	if (/iPhone|iPod/i.test(ua)) return 'ios';
	if (/Android/i.test(hint) || /Android/i.test(ua)) return 'android';
	if (/Windows/i.test(hint) || /Windows/i.test(ua)) return 'windows';
	if (/macOS/i.test(hint) || (/Macintosh|Mac OS/i.test(ua) && !/iPhone|iPad|iPod/i.test(ua)))
		return 'macos';
	if (/Linux|Chrome OS|X11/i.test(hint) || /Linux|X11/i.test(ua)) return 'linux';
	return 'windows';
}
