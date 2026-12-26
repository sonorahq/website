import type { CommunityTheme, ThemeVariant } from '$lib/data/themes';

const files = import.meta.glob('../pick-shots/*/*.webp', {
	eager: true,
	query: '?url',
	import: 'default'
}) as Record<string, string>;

/**
 * The screenshot of a picked theme's variant, which `scripts/theme-shots.mjs picks` takes. A
 * variant added since the last run has none.
 */
export function pickShot(theme: CommunityTheme, variant: ThemeVariant): string | undefined {
	return files[`../pick-shots/${theme.id}/${variant.id}.webp`];
}
