import { json } from '@sveltejs/kit';
import { themes } from '$lib/data/themes';

export const prerender = true;

/** The id of every theme in this build, which the worker counts downloads of. */
export function GET(): Response {
	return json(themes.map((theme) => theme.id));
}
