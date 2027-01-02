export const prerender = true;

const API = 'https://api.github.com/repos/sonorahq/sonora';

export async function load({ fetch }): Promise<{ stars: number | null }> {
	try {
		const res = await fetch(API);
		if (res.ok) return { stars: (await res.json()).stargazers_count };
	} catch {}

	return { stars: null };
}
