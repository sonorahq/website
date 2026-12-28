/**
 * The three dots a sheet of lyrics shows while an instrumental break plays, ported from the
 * desktop's `chrome/aside/interlude.rs`. Everything here is worked out from the song's position, so
 * a seek lands the dots where they belong.
 */
import { easeInOut, glowing, progressBetween } from './lyrics';
import { quintOut, type Spring } from './motion';

/** How wide a dot is and how far apart two stand, against the size of a verse. */
export const DOT = 0.36;
export const DOT_GAP = 0.32;
/** How far in from the text's edge the dots start, where the first letter of a verse is drawn. */
export const DOT_INSET = 0.05;
/** The spring the room for the dots opens on, and how long before the next line it starts to shut. */
export const OPENING: Spring = { duration: 0.45, bounce: 0 };
const CLOSING = 0.32;
/** The first dot springs up after `APPEAR` and spits the other two out `SPIT` after the room opens. */
const APPEAR = 0.08;
const SPIT = 0.13;
const GROWTH: Spring = { duration: 0.38, bounce: 0.25 };
const GROWTH_SPEED = 5;
const SHOW = 0.04;
/** How blurred a dot comes in, as a share of its width. */
const BLURRED = 0.3;
const CLEARING = 0.3;
const SPAT_FROM = -0.14;
const SPAT_SPEED = 8;
const SPAT_TOSS = 2;
const SPAT_SMALL = 0.25;
const SPAT_GROWTH = 0.35;
const SPIT_KICK = 0.7;
const SPIT_NEXT = 0.025;
const SPAT_NEXT = 0.15;
const SPAT_NEXT_TOSS = 0.7;
const CHAIN_SPAN = 0.44;
const CHAIN_BOUNCE = 0.12;
const CHAIN_FIRST = 0.8;
const CHAIN_SLOWER = 0.02;
const CHAIN_STEP = 1 / 600;
/** How long after the break starts the sung colour sets out across the dots. */
const HOLD = 0.5;
/** How long a breath of the dots lasts, how much they grow at its peak and how far behind the next one runs. */
const BREATH_SPAN = 2.6;
const BREATH = 0.12;
const BREATH_LAG = 0.22;
/** How high the dot being sung stands above the others, against the size of a verse. */
const LIFT = 0.1;
/** How long the dots take to leave, and how long before the next line they are gone. */
const LEAVE = 0.33;
const GONE = 0.13;
const LEAVE_STAGGER = 0.024;
const LEAVE_SWELL = 1.22;
const LEAVE_INHALE = 0.1;
const LEAVE_BREATH = 0.22;
const LEAVE_FADE = 0.5;
const LEAVE_LAST = 0.04;
const LEAVE_RISE = 0.06;
const LEAVE_RISING: Spring = { duration: 0.28, bounce: 0 };
/** How long the dots take to come in and settle. */
const ENTRANCE = 1.2;
/** How far a song may run ahead of the last frame and still count as having played on. */
const RAN_ON_SLACK = 0.25;
/** How long a break may go undrawn before the song counts as having left it unseen. */
const UNWATCHED = 0.5;

/** An instrumental break as it plays, with every time in seconds. */
export type Break = {
	/** From the end of the line before to the start of the line after. */
	start: number;
	end: number;
	/** Where the song is in the break, or was as it left. */
	position: number;
	/** How long the dots have been on screen. */
	shown: number;
	/** Whether the dots move at all. Under reduced motion they only light up. */
	moving: boolean;
	/** How long ago the song left the break before its end, if it did. */
	cut?: number;
};

/** One dot as it is drawn. Lengths are in pixels. */
export type Dot = {
	x: number;
	y: number;
	scale: number;
	blur: number;
	opacity: number;
	/** How far the sung colour stands past the dot's near side, in dot widths. It is soft over the last one. */
	reach: number;
	glow: number;
};

type Pose = { back: number; up: number; scale: number; blur: number; opacity: number };
type Link = { along: number; up: number; speed: number; rising: number };

const REST: Pose = { back: 0, up: 0, scale: 1, blur: 0, opacity: 1 };
const HIDDEN: Pose = { ...REST, scale: 0, opacity: 0 };

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const quint = (progress: number) => quintOut(clamp(progress, 0, 1));

const laid = (under: Pose, over: Pose): Pose => ({
	back: under.back + over.back,
	up: under.up + over.up,
	scale: under.scale * over.scale,
	blur: under.blur + over.blur,
	opacity: under.opacity * over.opacity
});

/** Where a spring that set out from 0 towards 1 at `velocity` a second stands `elapsed` seconds later. */
function sprung({ duration, bounce }: Spring, velocity: number, elapsed: number): number {
	const t = Math.max(elapsed, 0);
	const omega = (2 * Math.PI) / duration;
	const damping = 1 - bounce;
	const decay = Math.exp(-damping * omega * t);
	if (damping >= 1) return 1 + (-1 + (velocity - omega) * t) * decay;
	const swing = omega * Math.sqrt(1 - damping * damping);
	return (
		1 +
		(-Math.cos(swing * t) + ((velocity - damping * omega) / swing) * Math.sin(swing * t)) * decay
	);
}

/** When the dots start to leave, for a song that plays on through the break. */
const leaving = (at: Break) => Math.max(at.end - GONE - LEAVE, 0);

/** How long the dots have been leaving, once they have started to. */
function gone(at: Break): number | null {
	const into = at.position - leaving(at);
	if (at.cut !== undefined) return Math.max(into, 0) + at.cut;
	return into >= 0 ? into : null;
}

/** Whether the dots are gone and their room is shut. */
export function over(at: Break): boolean {
	const left = gone(at);
	return left !== null && left >= LEAVE + GONE;
}

/**
 * How far the room for the dots is open, from 0 to 1. It opens as they come in and shuts right as the
 * next line starts, or at once for a break the song left early.
 */
export function open(at: Break): number {
	if (!at.moving) return 1;
	const opening = Math.min(sprung(OPENING, 0, at.shown), 1);
	const left = gone(at);
	if (left === null) return opening;
	const whole = LEAVE + GONE;
	let closes = whole - CLOSING;
	if (at.cut !== undefined) closes = Math.min(closes, Math.max(at.position - leaving(at), 0));
	// the spring would still be a little open as the line starts, so it is hurried shut
	const rest = (elapsed: number) => 1 - sprung(OPENING, 0, elapsed);
	const tail = rest(whole - closes);
	return opening * clamp((rest(left - closes) - tail) / (1 - tail), 0, 1);
}

const lighting = (at: Break) => Math.min(at.start + HOLD, leaving(at));
const swept = (at: Break) => progressBetween(lighting(at), leaving(at), at.position);

/** Where the dots stand `spat` seconds after the first spat out the second, each on a spring of its own. */
function fanned(spat: number): Link[] {
	const links: Link[] = [0, 1, 2].map(() => ({ along: 0, up: 0, speed: 0, rising: 0 }));
	if (spat <= 0) return links;
	const natural = [0, 1, 2].map(
		(index) => (2 * Math.PI) / (CHAIN_SPAN * (index ? 1 + CHAIN_SLOWER * index : CHAIN_FIRST))
	);
	const damping = 1 - CHAIN_BOUNCE;
	links[0].rising = -SPIT_KICK;
	links[1] = { along: 0, up: SPAT_FROM, speed: SPAT_SPEED, rising: SPAT_TOSS };
	links[2] = { ...links[1] };
	const next = Math.round(SPIT_NEXT / CHAIN_STEP);
	const steps = Math.round(spat / CHAIN_STEP);
	for (let step = 0; step < steps; step += 1) {
		if (step === next) {
			links[2] = {
				along: links[1].along,
				up: SPAT_FROM,
				speed: links[1].speed + SPAT_SPEED * SPAT_NEXT,
				rising: SPAT_TOSS * SPAT_NEXT_TOSS
			};
		}
		for (let index = 0; index < 3; index += 1) {
			if (index === 2 && step < next) {
				links[2] = { ...links[1] };
				continue;
			}
			const pull = (off: number, speed: number) =>
				(-natural[index] * natural[index] * off - 2 * damping * natural[index] * speed) *
				CHAIN_STEP;
			const link = links[index];
			if (index > 0) link.speed += pull(link.along - index, link.speed);
			link.rising += pull(link.up, link.rising);
			link.along += link.speed * CHAIN_STEP;
			link.up += link.rising * CHAIN_STEP;
		}
	}
	return links;
}

/**
 * How much of a spat dot shows while it still lies partly inside the one it comes out of. The dots
 * are translucent, so two over each other would show brighter where they overlap.
 */
function emerged(apart: number, size: number, other: number): number {
	const inside = Math.abs(size - other) / 2;
	const touching = (size + other) / 2;
	return clamp((apart - inside) / Math.max(touching - inside, 1e-6), 0, 1) ** 3;
}

/** The first dot springs up at the text's edge and spits out the other two, which fan out to their places. */
function entering(at: Break): Pose[] {
	if (!at.moving || at.shown >= ENTRANCE) return [REST, REST, REST];
	const spat = at.shown - SPIT;
	const links = fanned(spat);
	const poses = [0, 1, 2].map((index): Pose => {
		const { along, up } = links[index];
		if (index === 0) {
			const grown = at.shown - APPEAR;
			if (grown <= 0) return HIDDEN;
			return {
				back: 0,
				up,
				scale: sprung(GROWTH, GROWTH_SPEED, grown),
				blur: BLURRED * (1 - quint(grown / CLEARING)),
				opacity: Math.min(grown / SHOW, 1)
			};
		}
		const out = index === 1 ? spat : spat - SPIT_NEXT;
		if (out <= 0) return HIDDEN;
		return {
			back: index - along,
			up,
			scale: SPAT_SMALL + (1 - SPAT_SMALL) * quint(out / SPAT_GROWTH),
			blur: BLURRED * (1 - quint(out / CHAIN_SPAN)),
			opacity: Math.min(out / SHOW, 1)
		};
	});
	const middle = (index: number): [number, number] => [
		((index - poses[index].back) * (DOT + DOT_GAP)) / DOT + (index ? 0 : (poses[0].scale - 1) / 2),
		poses[index].up / DOT
	];
	for (const [index, other] of [
		[1, 0],
		[2, 1]
	]) {
		const [from, here] = [middle(other), middle(index)];
		const apart = Math.hypot(from[0] - here[0], from[1] - here[1]);
		poses[index].opacity *= emerged(apart, poses[index].scale, poses[other].scale);
	}
	return poses;
}

/** How large a dot is `local` seconds after it starts to leave: one breath in, then out to nothing. */
function breathedOut(local: number): number {
	const natural = (2 * Math.PI) / LEAVE_BREATH;
	let size = 1;
	let speed = 0;
	const steps = Math.round(local / CHAIN_STEP);
	for (let step = 0; step < steps; step += 1) {
		const target = step * CHAIN_STEP < LEAVE_INHALE ? LEAVE_SWELL : 0;
		speed += (-natural * natural * (size - target) - 2 * natural * speed) * CHAIN_STEP;
		size += speed * CHAIN_STEP;
	}
	return size;
}

/** The dots breathe out to nothing, the last one first, from as high as the sweep had `raised` them. */
function exiting(at: Break, raised: number[]): Pose[] {
	const left = gone(at);
	if (left === null || !at.moving) return [REST, REST, REST];
	return raised.map((from, index) => {
		const local = left - LEAVE_STAGGER * (2 - index);
		if (local <= 0) return { ...REST, up: from };
		const scale = breathedOut(local);
		if (scale <= LEAVE_LAST) return HIDDEN;
		return {
			back: 0,
			up: from + (LEAVE_RISE - from) * sprung(LEAVE_RISING, 0, local),
			scale,
			blur: 0,
			opacity: easeInOut(clamp((scale - LEAVE_LAST) / (LEAVE_FADE - LEAVE_LAST), 0, 1))
		};
	});
}

/** How far dot `index` is lifted, from 0 to 1. The sweep hands the lift on from dot to dot. */
function lifted(at: Break, index: number, dot: number, gap: number): number {
	if (!at.moving) return 0;
	const pitch = dot + gap;
	const along = dot * 4 + gap * 2;
	const front = along * swept(at);
	const here = pitch * index + dot;
	const reach = front < here ? (index ? pitch : here) : index < 2 ? pitch : along - here;
	return Math.cos((clamp((front - here) / reach, -1, 1) * Math.PI) / 2) ** 2;
}

/** How large dot `index` is against its size, as whole breaths run along the row and fill the break. */
function breath(at: Break, index: number): number {
	const left = leaving(at);
	if (!at.moving || at.position >= left) return 1;
	const body = left - (lighting(at) + BREATH_LAG * 2);
	if (body <= 0) return 1;
	const breaths = Math.max(Math.round(body / BREATH_SPAN), 1);
	const into = clamp(at.position - (lighting(at) + BREATH_LAG * index), 0, body);
	return 1 + (BREATH * (1 - Math.cos((into / body) * breaths * 2 * Math.PI))) / 2;
}

/** The three dots of a break under a verse of `verse` pixels, for dots `dot` wide and `gap` apart. */
export function dots(at: Break, verse: number, dot: number, gap: number): Dot[] {
	const pitch = dot + gap;
	const along = dot * 4 + gap * 2;
	const raised = [0, 1, 2].map((index) => lifted(at, index, dot, gap));
	const enter = entering(at);
	const exit = exiting(
		at,
		raised.map((share) => LIFT * share)
	);
	const front = along * swept(at);
	const [from, span] = [lighting(at), leaving(at) - lighting(at)];
	const away = gone(at) !== null;
	return [0, 1, 2].map((index) => {
		const pose = laid(laid(enter[index], exit[index]), { ...REST, scale: breath(at, index) });
		const reach = (front - pitch * index) / dot;
		const near = from + (span * pitch * index) / along;
		const held = near + (span * dot * 2) / along;
		return {
			x: -pitch * pose.back,
			y: -verse * (LIFT * (away ? 0 : raised[index]) + pose.up),
			scale: Math.max(pose.scale, 0.01),
			blur: dot * pose.blur,
			opacity: clamp(pose.opacity, 0, 1),
			reach,
			glow: glowing(near, held, at.position) * easeInOut(clamp(reach / 2, 0, 1)) * pose.opacity
		};
	});
}

/**
 * Whether a song now at `position` left the break early while it was watched, as a seek does, so its
 * dots are seen out. `since` is how long ago the break was last drawn, in seconds.
 */
export function leftEarly(at: Break, position: number, since: number, playing: boolean): boolean {
	if (!playing) return true;
	const ranOn = position >= at.end && position - at.position <= since + RAN_ON_SLACK;
	return since <= UNWATCHED && !ranOn;
}
