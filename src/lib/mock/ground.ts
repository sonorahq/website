/**
 * What a plate stands on, the light of its name behind reeded glass. Everything is a share of the
 * plate, and a name has the same light on every device.
 */

/** How many times wider than tall a plate stands. */
export const ASPECT = 175 / 112;

/** How many ribs stand side by side for each plate height of width, and how many times wider a rib sees than it is. */
const RIBS = 112 / 12.5;
const SIGHT = 7.4;
/** How many samples across one pixel the ribs are averaged from, which keeps their edges smooth. */
const SAMPLES = 8;
/** The light and the dark side of a rib: how far across it, white or black, and how strongly. */
const TONES = [
	[0, 0, 0.08],
	[0.08, 1, 0.07],
	[0.5, 1, 0],
	[0.5, 0, 0],
	[0.92, 0, 0.13],
	[0.97, 0, 0.175],
	[0.97, 0, 0.34],
	[1, 0, 0.34]
];
/** The texels of the light behind the ribs. */
const WIDE = 44;
const TALL = 28;

type Point = [number, number];

const smooth = (at: number) => {
	const held = Math.min(Math.max(at, 0), 1);
	return held * held * (3 - 2 * held);
};

/** An sRGB colour from 0 to 255 out of OKLCH. */
function oklch(light: number, chroma: number, degrees: number): number[] {
	const angle = (degrees * Math.PI) / 180;
	const a = chroma * Math.cos(angle);
	const b = chroma * Math.sin(angle);
	const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	].map((value) => {
		const curved = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
		return Math.min(Math.max(curved * 255, 0), 255);
	});
}

/** The hue of a name, which runs with the alphabet, and where its two lights stand. */
function lightOf(name: string): { hue: number; near: Point; far: Point } {
	let sum = 2_166_136_261;
	for (const byte of new TextEncoder().encode(name)) sum = Math.imul(sum ^ byte, 16_777_619) >>> 0;
	const chance = (sum % 9973) / 9973;
	const letters = [...name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()].map(
		(letter) => (letter.codePointAt(0) ?? 0) - 97
	);
	const [first = -1, next = 0] = letters;
	const place =
		first >= 0 && first < 26 ? (first * 26 + Math.min(Math.max(next, 0), 25)) / 676 : chance;
	const turn = chance * Math.PI * 2;
	return {
		hue: 20 + place * 320,
		near: [0.5 + 0.42 * Math.cos(turn), 0.42 + 0.4 * Math.sin(turn)],
		far: [0.5 - 0.45 * Math.cos(turn + 0.6), 0.5 - 0.4 * Math.sin(turn + 0.6)]
	};
}

/** The light of a name as `WIDE` by `TALL` texels, two soft lights on a dark ground. */
function texels(name: string): number[][] {
	const { hue, near, far } = lightOf(name);
	const colors = [];
	for (let y = 0; y < TALL; y += 1)
		for (let x = 0; x < WIDE; x += 1) {
			const u = (x + 0.5) / WIDE;
			const v = (y + 0.5) / TALL;
			const glow = ([across, down]: Point, wide: number, tall: number) =>
				Math.exp(-((u - across) ** 2 * wide + (v - down) ** 2 * tall));
			const one = glow(near, 3.4, 3);
			const other = glow(far, 4, 4);
			colors.push(
				oklch(
					0.2 + 0.5 * one + 0.14 * other,
					0.06 + 0.1 * one + 0.07 * other,
					hue + 34 * other - 22 * one
				)
			);
		}
	return colors;
}

/** The four texels around a place on a line of `count` and how much of each it takes, on a Catmull-Rom curve. */
function taps(share: number, count: number): Point[] {
	const at = share * count - 0.5;
	const first = Math.floor(at);
	const t = at - first;
	const [square, cube] = [t * t, t * t * t];
	return [
		(-cube + 2 * square - t) / 2,
		(3 * cube - 5 * square + 2) / 2,
		(-3 * cube + 4 * square + t) / 2,
		(cube - square) / 2
	].map((weight, at) => [Math.min(Math.max(first + at - 1, 0), count - 1), weight]);
}

/** How white and how strong the shade is this share of the way across a rib. */
function toneAt(share: number): Point {
	const found = TONES.findIndex(([at]) => at > share);
	const next = Math.max(found < 0 ? TONES.length - 1 : found, 1);
	const [from, to] = [TONES[next - 1], TONES[next]];
	const part =
		to[0] > from[0] ? Math.min(Math.max((share - from[0]) / (to[0] - from[0]), 0), 1) : 1;
	return [from[1] + (to[1] - from[1]) * part, from[2] + (to[2] - from[2]) * part];
}

/** The light seen through the ribs, `width` pixels wide and still `TALL` rows high. */
function ribbed(light: number[][], width: number, height: number): Float32Array {
	const count = Math.max(Math.round((width / height) * RIBS), 1);
	const rib = width / count;
	const colors = new Float32Array(width * TALL * 3);
	for (let x = 0; x < width; x += 1)
		for (let sample = 0; sample < SAMPLES; sample += 1) {
			const at = x + (sample + 0.5) / SAMPLES;
			const index = Math.min(Math.floor(at / rib), count - 1);
			const middle = (index + 0.5) * rib;
			const seen = middle - SIGHT * (at - middle);
			const mixed = taps((seen + (rib * SIGHT) / 2) / (width + rib * SIGHT), WIDE);
			const [tone, strength] = toneAt(at / rib - index);
			for (let y = 0; y < TALL; y += 1)
				for (let channel = 0; channel < 3; channel += 1) {
					let color = 0;
					for (const [texel, weight] of mixed) color += light[y * WIDE + texel][channel] * weight;
					colors[(y * width + x) * 3 + channel] +=
						(color + (tone * 255 - color) * strength) / SAMPLES;
				}
		}
	return colors;
}

/** The dither of a pixel, which keeps the dark gradients from banding. */
const grain = (x: number, y: number) => (52.982918 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1;

/** Draws the ground of the plate called `name` over the whole of `canvas`, at the canvas's own size. */
export function drawGround(canvas: HTMLCanvasElement, name: string) {
	const { width, height } = canvas;
	const context = canvas.getContext('2d');
	if (!context || !width || !height) return;
	const glass = ribbed(texels(name), width, height);
	const image = context.createImageData(width, height);
	for (let y = 0; y < height; y += 1) {
		const share = (y + 0.5) / height;
		const rows = taps(share, TALL);
		const dark = 1 - 0.34 * smooth((share - 0.45) / 0.55);
		for (let x = 0; x < width; x += 1) {
			const into = (y * width + x) * 4;
			const dither = grain(x, y);
			for (let channel = 0; channel < 3; channel += 1) {
				let color = 0;
				for (const [row, weight] of rows) color += glass[(row * width + x) * 3 + channel] * weight;
				image.data[into + channel] = Math.floor(Math.min(Math.max(color * dark + dither, 0), 255));
			}
			image.data[into + 3] = 255;
		}
	}
	context.putImageData(image, 0, 0);
}
