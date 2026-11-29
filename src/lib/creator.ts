import { normal } from './color';
import { themes as community, zip } from './data/themes';
import { colorsOf, darkColors, FIELDS, themes as builtIn } from './mock/theme';
import {
	base64,
	bytes,
	check,
	family,
	format,
	link,
	read,
	slug,
	type Canonical
} from './theme-file';

/** A palette the theme creator can start from. */
export type Source = {
	id: string;
	group: 'Built in' | 'Community';
	title: string;
	/** Every token as theme file hex. */
	colors: Record<string, string>;
};

/** One variant of a theme as the creator exports it, `label` being its part of the title. */
export type Draft = { label: string; colors: Record<string, string> };

/** A theme the visitor brought in, every variant with its colours filled in. */
export type Imported = { name: string; author: string; variants: Draft[] };

/** A checked theme ready to save: its id and its files, sorted the way Sonora lists them. */
export type Packed = { id: string; files: [string | null, Canonical][] };

const LINK = 'sonora://theme/';
const UNREADABLE = 'This is neither a theme file nor a theme link.';

/** Sonora's own themes, then every variant in the community gallery. */
export const sources: Source[] = [
	...builtIn
		.filter((title) => title !== 'System')
		.map((title) => ({
			id: `built-in/${slug(title)}`,
			group: 'Built in' as const,
			title,
			colors: hexes(colorsOf(title))
		})),
	...community.flatMap((theme) =>
		theme.variants.map((variant) => ({
			id: `community/${theme.id}/${variant.id}`,
			group: 'Community' as const,
			title: variant.title,
			colors: hexes(variant.colors)
		}))
	)
];

/** The palette the creator opens with. */
export const DEFAULT_SOURCE = 'built-in/dark';

/**
 * Reads a theme the visitor pasted: the text of a theme file, a `sonora://theme/` link or the
 * part of one after it. A link that carries a family brings every variant. Throws with a reason
 * the page can show.
 */
export function bring(text: string): Imported {
	const trimmed = text.trim();
	let json = trimmed;
	if (!trimmed.startsWith('{')) {
		const payload = trimmed.startsWith(LINK) ? trimmed.slice(LINK.length) : trimmed;
		try {
			json = unbase64(payload);
		} catch {
			throw new Error(UNREADABLE);
		}
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		throw new Error(UNREADABLE);
	}
	const fail = (reason: string): never => {
		throw new Error(`${reason[0].toUpperCase()}${reason.slice(1)}.`);
	};
	const variants = (parsed as { variants?: Record<string, unknown> }).variants;
	const files = (variants ? Object.values(variants) : [parsed]).map((one) =>
		read(JSON.stringify(one), fail)
	);
	if (!files.length) fail('the link carries no theme');
	const named =
		files.length > 1
			? family(
					'theme',
					files.map((one) => one.name)
				)
			: { name: files[0].name, variants: [''] };
	return {
		name: named.name,
		author: files[0].author,
		variants: files.map((one, index) => ({
			label: named.variants[index],
			colors: Object.fromEntries(
				FIELDS.map((token) => [token, normal(one.theme[token] ?? darkColors[token])])
			)
		}))
	};
}

/**
 * Checks the theme the way Sonora checks a link and returns its files. Every variant is titled
 * with the theme's name and then its own label, which is how Sonora names a family back. Throws
 * with a reason the page can show.
 */
export function pack(name: string, author: string, drafts: Draft[]): Packed {
	const id = slug(name) || 'theme';
	const single = drafts.length === 1;
	const entries = drafts.map((draft, index): [string | null, string] => {
		const title = single ? name : `${name.trim()} ${draft.label.trim()}`;
		const theme: Canonical = {
			name: title.trim(),
			author: author.trim(),
			version: 1,
			theme: Object.fromEntries(FIELDS.map((token) => [token, normal(draft.colors[token])]))
		};
		const stem = single ? null : slug(draft.label) || `variant-${index + 1}`;
		return [stem, JSON.stringify(theme)];
	});
	const files = check(id, entries, (reason) => {
		throw new Error(`${reason[0].toUpperCase()}${reason.slice(1)}.`);
	});
	return { id, files };
}

/** The `sonora://theme/` link that installs a packed theme, or null when it is too long. */
export function install({ id, files }: Packed): string | null {
	try {
		return link(id, files, (reason) => {
			throw new Error(reason);
		});
	} catch {
		return null;
	}
}

/** What a theme link carries after `sonora://theme/`, which the creator's own link carries too. */
export function payload({ id, files }: Packed): string {
	const body =
		files[0][0] === null ? files[0][1] : { family: id, variants: Object.fromEntries(files) };
	return base64(bytes(JSON.stringify(body)))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
}

/** The file to save: the theme file itself, or a zip of the folder for a family. */
export function archive({ id, files }: Packed): { name: string; blob: Blob } {
	if (files[0][0] === null) {
		return {
			name: `${id}.json`,
			blob: new Blob([format(files[0][1])], { type: 'application/json' })
		};
	}
	const data = zip(files.map(([stem, file]) => [`${id}/${stem}.json`, format(file)]));
	return { name: `${id}.zip`, blob: new Blob([data as BlobPart], { type: 'application/zip' }) };
}

/** Every token of `colors` as theme file hex. */
function hexes(colors: Record<string, string>): Record<string, string> {
	return Object.fromEntries(FIELDS.map((token) => [token, normal(colors[token])]));
}

function unbase64(text: string): string {
	const padded = text.replace(/-/g, '+').replace(/_/g, '/');
	const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
	return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}
