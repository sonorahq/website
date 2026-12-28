import { browser } from '$app/environment';
import { parse, toHsl } from '$lib/color';
import type { Tint } from './theme';

/** The accent colour of the visitor's system, or nothing where the browser keeps it to itself. */
export function systemAccent(): Tint | undefined {
	if (!browser || !CSS.supports('color', 'AccentColor')) return undefined;
	const probe = document.createElement('span');
	probe.style.color = 'AccentColor';
	document.body.append(probe);
	const color = parse(getComputedStyle(probe).color);
	probe.remove();
	if (!color) return undefined;
	const { h, s } = toHsl(color);
	return { hue: h, saturation: s };
}
