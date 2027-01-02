import type { Versions } from './platforms';

const API = 'https://api.github.com/repos/sonorahq';

type Release = { tag_name: string; assets: { name: string; browser_download_url: string }[] };

/**
 * The latest release of each app. What GitHub does not answer for is null, and the platforms
 * then link to the releases page. Only the home page calls this, since a build is limited to
 * 60 anonymous API requests an hour and every prerendered page sends its own.
 */
export async function releases(fetch: typeof globalThis.fetch): Promise<Versions> {
	const latest = async (repo: string): Promise<Release | null> => {
		try {
			const res = await fetch(`${API}/${repo}/releases/latest`);
			return res.ok ? await res.json() : null;
		} catch {
			return null;
		}
	};
	const [desktop, ios, android] = await Promise.all([
		latest('sonora'),
		latest('sonora-ios'),
		latest('sonora-android')
	]);

	/** The address of the first release file whose name matches, trying the patterns in order. */
	const file = (release: Release | null, ...patterns: RegExp[]) =>
		patterns
			.map((pattern) => release?.assets.find((asset) => pattern.test(asset.name)))
			.find(Boolean)?.browser_download_url ?? null;

	return {
		desktop: desktop?.tag_name ?? null,
		ios: { tag: ios?.tag_name ?? null, file: file(ios, /\.ipa$/) },
		android: { tag: android?.tag_name ?? null, file: file(android, /arm64.*\.apk$/, /\.apk$/) }
	};
}
