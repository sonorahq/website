import { catalogue } from './album';

type Line = [number, number, string];

const rover: Line[] = [
	[9.6, 13.0, "I've been a wild rover for many a year"],
	[13.4, 16.8, 'And I spent all my money on whiskey and beer'],
	[17.2, 20.6, "But now I'm returning with gold in great store"],
	[21.0, 24.4, 'And I never will play the wild rover no more'],
	[25.2, 26.9, "And it's no, nay, never"],
	[27.3, 29.2, 'No, nay, never no more'],
	[29.6, 31.6, 'Will I play the wild rover'],
	[32.0, 34.0, 'No never, no more'],
	[35.6, 39.0, 'I went into an alehouse I used to frequent'],
	[39.4, 42.8, 'And I told the landlady my money was spent'],
	[43.2, 46.6, 'I asked her for credit, she answered me nay'],
	[47.0, 50.4, 'Such a custom as yours I could have any day'],
	[51.2, 52.9, "And it's no, nay, never"],
	[53.3, 55.2, 'No, nay, never no more'],
	[55.6, 57.6, 'Will I play the wild rover'],
	[58.0, 60.0, 'No never, no more'],
	[61.6, 65.0, 'I took from my pocket ten sovereigns bright'],
	[65.4, 68.8, "And the landlady's eyes opened wide with delight"],
	[69.2, 72.6, 'She said I have whiskey and wines of the best'],
	[73.0, 76.4, 'And the words that I spoke sure were only in jest'],
	[77.2, 78.9, "And it's no, nay, never"],
	[79.3, 81.2, 'No, nay, never no more'],
	[81.6, 83.6, 'Will I play the wild rover'],
	[84.0, 86.0, 'No never, no more']
];

const water: Line[] = [
	[8.0, 12.2, 'The water is wide, I cannot get over'],
	[12.8, 17.0, 'And neither have I wings to fly'],
	[17.6, 21.8, 'Give me a boat that can carry two'],
	[22.4, 26.8, 'And both shall row, my love and I'],
	[29.0, 33.2, 'A ship there is and she sails the sea'],
	[33.8, 38.0, "She's loaded deep as deep can be"],
	[38.6, 42.8, 'But not so deep as the love I am in'],
	[43.4, 47.8, 'I know not if I sink or swim'],
	[50.0, 54.2, 'I leaned my back against an oak'],
	[54.8, 59.0, 'Thinking it was a trusty tree'],
	[59.6, 63.8, 'But first it bent and then it broke'],
	[64.4, 68.8, 'So did my love prove false to me'],
	[71.0, 75.2, 'Oh love is handsome and love is fine'],
	[75.8, 80.0, 'And love is a jewel when it is new'],
	[80.6, 84.8, 'But love grows old and waxes cold'],
	[85.4, 90.0, 'And fades away like morning dew']
];

const scarborough: Line[] = [
	[7.0, 10.6, 'Are you going to Scarborough Fair?'],
	[11.0, 14.6, 'Parsley, sage, rosemary and thyme'],
	[15.0, 18.6, 'Remember me to one who lives there'],
	[19.0, 22.8, 'She once was a true love of mine'],
	[25.0, 28.6, 'Tell her to make me a cambric shirt'],
	[29.0, 32.6, 'Parsley, sage, rosemary and thyme'],
	[33.0, 36.6, 'Without no seam nor needlework'],
	[37.0, 40.8, "Then she'll be a true love of mine"],
	[43.0, 46.6, 'Tell her to wash it in yonder well'],
	[47.0, 50.6, 'Parsley, sage, rosemary and thyme'],
	[51.0, 54.6, 'Where never sprung water nor rain ever fell'],
	[55.0, 58.8, "Then she'll be a true love of mine"],
	[61.0, 64.6, 'Tell her to dry it on yonder thorn'],
	[65.0, 68.6, 'Parsley, sage, rosemary and thyme'],
	[69.0, 72.6, 'Which never bore blossom since Adam was born'],
	[73.0, 76.8, "Then she'll be a true love of mine"]
];

const lomond: Line[] = [
	[8.4, 12.4, 'By yon bonnie banks and by yon bonnie braes'],
	[12.8, 16.8, 'Where the sun shines bright on Loch Lomond'],
	[17.2, 21.2, 'Where me and my true love were ever wont to gae'],
	[21.6, 25.8, "On the bonnie, bonnie banks o' Loch Lomond"],
	[27.4, 29.4, "Oh, ye'll tak' the high road"],
	[29.8, 31.8, "And I'll tak' the low road"],
	[32.2, 35.4, "And I'll be in Scotland afore ye"],
	[35.8, 39.8, 'But me and my true love will never meet again'],
	[40.2, 44.4, "On the bonnie, bonnie banks o' Loch Lomond"],
	[46.4, 50.4, "'Twas there that we parted in yon shady glen"],
	[50.8, 54.8, "On the steep, steep side o' Ben Lomond"],
	[55.2, 59.2, 'Where in purple hue the Highland hills we view'],
	[59.6, 63.8, 'And the moon coming out in the gloaming'],
	[65.4, 67.4, "Oh, ye'll tak' the high road"],
	[67.8, 69.8, "And I'll tak' the low road"],
	[70.2, 73.4, "And I'll be in Scotland afore ye"],
	[73.8, 77.8, 'But me and my true love will never meet again'],
	[78.2, 82.4, "On the bonnie, bonnie banks o' Loch Lomond"]
];

const gardens: Line[] = [
	[9.0, 13.0, 'Down by the salley gardens my love and I did meet'],
	[13.4, 17.4, 'She passed the salley gardens with little snow-white feet'],
	[17.8, 21.8, 'She bid me take love easy, as the leaves grow on the tree'],
	[22.2, 26.4, 'But I, being young and foolish, with her would not agree'],
	[29.0, 33.0, 'In a field by the river my love and I did stand'],
	[33.4, 37.4, 'And on my leaning shoulder she laid her snow-white hand'],
	[37.8, 41.8, 'She bid me take life easy, as the grass grows on the weirs'],
	[42.2, 46.4, 'But I was young and foolish, and now am full of tears']
];

/** How much of its line the last word is held for, the way a sung line rests on its last syllable. */
const HOLD = 0.38;

/**
 * Times every word of a line. The words share the line by their length, and the last one is
 * held for `HOLD` of it, which gives the karaoke glow and swell something to show.
 */
const timed = (lines: Line[]) =>
	lines.map(([start, end, text]) => {
		const parts = text
			.split(' ')
			.map((word, spot, all) => (spot + 1 < all.length ? `${word} ` : word));
		const span = end - start;
		const last = parts.length > 1 ? span * HOLD : span;
		const weight = parts.slice(0, -1).reduce((sum, part) => sum + part.length, 0);
		let cursor = start;
		const words = parts.map((part, spot) => {
			const share = spot + 1 === parts.length ? last : (part.length / weight) * (span - last);
			const at = cursor;
			cursor += share;
			return { word: part, start: at, end: cursor };
		});
		return { start, end, text, words };
	});

export type Sheet = { lines: ReturnType<typeof timed>; by: string; source: string };

const presets: Sheet[] = [
	{ lines: timed(rover), by: 'Traditional', source: 'LRCLIB' },
	{ lines: timed(water), by: 'Traditional', source: 'LRCLIB' },
	{ lines: timed(scarborough), by: 'Traditional', source: 'LRCLIB' },
	{ lines: timed(lomond), by: 'Traditional', source: 'LRCLIB' },
	{ lines: timed(gardens), by: 'W. B. Yeats', source: 'LRCLIB' }
];

const order = [...catalogue.keys()];

let lastId = '';
let lastPreset = -1;

/** Every track gets a preset by its place in the catalogue; a switch never lands on the sheet that was just showing. Asking again for the track last asked for answers the same sheet, so every panel showing it agrees. */
export function lyricsFor(id: string): Sheet {
	if (id === lastId) return presets[lastPreset];
	let preset = Math.max(order.indexOf(id), 0) % presets.length;
	if (preset === lastPreset) preset = (preset + 1) % presets.length;
	lastId = id;
	lastPreset = preset;
	return presets[preset];
}

export type Verse = Sheet['lines'][number];
export type Word = Verse['words'][number];

/** A gap before a line at least this long, in seconds, shows the dots of an instrumental break. */
export const INSTRUMENTAL_BREAK = 5;
/** How long a word takes at the least to rise, in seconds. */
const RISE_LEAST = 1.1;
const GLOW_SHORT = 0.6;
const GLOW_LONG = 1.2;
const GLOW = 0.25;
const GLOW_LONGEST = 2.2;
export const GLOW_MOST = 0.35;
const GLOW_FADE = 0.4;
const SWELL_SHORT = 1.5;
const SWELL_LONG = 2.5;
export const SWELL = 0.1;
const SWELL_SETTLE = 0.7;
const SWELL_GROW = 0.5;
const PACE_HEADROOM = 2;
const PACE_LEAST = 10;
const PACE_LAG = 0.4;

/** Whether the sheet in the fullscreen player is on show, which the side panel's sheet rests behind. */
export const stage = { fullscreen: false };

export const progressBetween = (start: number, end: number, at: number) =>
	at < start ? 0 : at >= end ? 1 : Math.min(Math.max((at - start) / (end - start), 0), 1);

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** When a line's own words end. */
export const sungEnd = (line: Verse) => {
	const last = line.words.findLast((word) => word.word.trim() !== '');
	return last ? Math.max(last.end, last.start, line.start) : line.end;
};

/** The silence before line `index`, counted from the end of the line before it or the song's start. */
export function gapBefore(lines: Verse[], index: number): number {
	if (index === 0) return lines[0].start;
	return Math.max(lines[index].start - sungEnd(lines[index - 1]), 0);
}

/** The line whose instrumental break is playing at `at`, if a break is. */
export function activeInstrumental(lines: Verse[], at: number): number | null {
	const next = lines.findIndex((line) => line.start > at);
	if (next < 0) return null;
	const gap = gapBefore(lines, next);
	return gap >= INSTRUMENTAL_BREAK && at >= lines[next].start - gap ? next : null;
}

/** The line being sung at `at`, which is none during an instrumental break. */
export function sungLine(lines: Verse[], at: number): number | null {
	if (activeInstrumental(lines, at) !== null) return null;
	const index = lines.findLastIndex((line) => line.start <= at);
	return index < 0 ? null : index;
}

/** A row of the sheet: a line, or the dots of the break before it. */
export type Row = { kind: 'verse' | 'break'; line: number };

/** Every row of a sheet, each line after the dots of a long break before it. */
export function rowsOf(lines: Verse[]): Row[] {
	return lines.flatMap((_, line) =>
		gapBefore(lines, line) >= INSTRUMENTAL_BREAK
			? [
					{ kind: 'break' as const, line },
					{ kind: 'verse' as const, line }
				]
			: [{ kind: 'verse' as const, line }]
	);
}

/** The row the sheet follows at `at`: the sung line, or the dots of a break playing. */
export function activeRow(rows: Row[], lines: Verse[], at: number): number | null {
	const sung = sungLine(lines, at);
	if (sung !== null) return rows.findIndex((row) => row.kind === 'verse' && row.line === sung);
	const breaking = activeInstrumental(lines, at);
	if (breaking === null) return null;
	return rows.findIndex((row) => row.kind === 'break' && row.line === breaking);
}

/** When the karaoke fill runs through word `index`, from the line's start for its first word to the next word's start at most. */
function window(line: Verse, index: number): [number, number] {
	const word = line.words[index];
	const start = index === 0 ? Math.min(line.start, word.start) : word.start;
	const sung = Math.max(word.end, start);
	const next = line.words[index + 1];
	if (!next) return [start, sung];
	return [
		start,
		sung > start ? Math.min(Math.max(next.start, start), sung) : Math.max(next.start, start)
	];
}

const letters = (word: Word) => Math.max(word.word.trim().length, 1);

/** The most letters a second the karaoke fill may run through a sheet, from its median word. */
export function paceLimit(lines: Verse[]): number {
	const paces = lines.flatMap((line) =>
		line.words.map((word, index) => {
			const [from, to] = window(line, index);
			return letters(word) / Math.max(to - from, 0.01);
		})
	);
	if (!paces.length) return Infinity;
	paces.sort((a, b) => a - b);
	return Math.max(paces[Math.floor(paces.length / 2)] * PACE_HEADROOM, PACE_LEAST);
}

/** The fill windows of a line's words, kept from running faster than `pace` letters a second. */
export function windows(line: Verse, pace: number): [number, number][] {
	const plain = line.words.map((_, index) => window(line, index));
	if (!Number.isFinite(pace)) return plain;
	let free = 0;
	return plain.map(([start, end], index) => {
		const begin = Math.min(Math.max(start, free), start + PACE_LAG);
		const least = letters(line.words[index]) / pace;
		const finish = Math.max(Math.min(begin + least, end + PACE_LAG), end, begin);
		free = finish;
		return [begin, finish];
	});
}

/** A monotone cubic through rising (time, value) keys that never overshoots a key. */
export function monotone(keys: [number, number][], at: number): number {
	if (!keys.length || at <= keys[0][0]) return 0;
	const [end, last] = keys[keys.length - 1];
	if (at >= end) return last;
	const segment = Math.max(keys.findIndex((key, index) => index > 0 && at < key[0]) - 1, 0);
	const slope = (index: number) =>
		(keys[index + 1][1] - keys[index][1]) / Math.max(keys[index + 1][0] - keys[index][0], 1e-6);
	const span = (index: number) => keys[index + 1][0] - keys[index][0];
	const tangent = (index: number) => {
		if (index === 0 || index + 1 >= keys.length) return 0;
		const before = slope(index - 1);
		const after = slope(index);
		if (before <= 0 || after <= 0) return 0;
		const left = span(index - 1);
		const right = span(index);
		const w1 = 2 * right + left;
		const w2 = right + 2 * left;
		return (w1 + w2) / (w1 / before + w2 / after);
	};
	const [t0, x0] = keys[segment];
	const x1 = keys[segment + 1][1];
	const h = Math.max(span(segment), 1e-6);
	const s = Math.min(Math.max((at - t0) / h, 0), 1);
	const s2 = s * s;
	const s3 = s2 * s;
	return (
		(2 * s3 - 3 * s2 + 1) * x0 +
		(s3 - 2 * s2 + s) * h * tangent(segment) +
		(-2 * s3 + 3 * s2) * x1 +
		(s3 - s2) * h * tangent(segment + 1)
	);
}

/** How far a word sung from `start` to `end` has risen at `at`, from 0 to 1. */
export function rising(start: number, end: number, at: number): number {
	const span = Math.max(end - start, RISE_LEAST);
	const progress = progressBetween(start, start + span, at);
	return 1 - (1 - progress) * (1 - progress);
}

/** The opacity of the glow over a word held from `start` to `end`, 0 for a word held too briefly. */
export function glowing(start: number, end: number, at: number): number {
	const held = end - start;
	const weight = Math.min(Math.max((held - GLOW_SHORT) / (GLOW_LONG - GLOW_SHORT), 0), 1);
	if (weight <= 0 || at < start) return 0;
	const fade = Math.min(held / 3, GLOW_FADE);
	const gone = easeInOut(progressBetween(end, end + fade, at));
	const longer = easeInOut(
		Math.min(Math.max((held - GLOW_LONG) / (GLOW_LONGEST - GLOW_LONG), 0), 1)
	);
	const swell = easeInOut(progressBetween(start, start + held / 2, at));
	return (GLOW * weight + (GLOW_MOST - GLOW) * longer * swell) * (1 - gone);
}

/** How much larger a word held from `start` to `end` is drawn at `at`, 0 for a word held too briefly. */
export function swelling(start: number, end: number, at: number): number {
	const held = end - start;
	const weight = easeInOut(
		Math.min(Math.max((held - SWELL_SHORT) / (SWELL_LONG - SWELL_SHORT), 0), 1)
	);
	if (weight <= 0) return 0;
	const grow = easeInOut(progressBetween(start, start + held * SWELL_GROW, at));
	const settle = easeInOut(progressBetween(end, end + SWELL_SETTLE, at));
	return SWELL * weight * grow * (1 - settle);
}
