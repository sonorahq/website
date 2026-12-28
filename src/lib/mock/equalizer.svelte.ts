/**
 * The mock's parametric equalizer, ported from the desktop's `Equalizer` state and its `Curve`:
 * profiles of filters and a preamp, the bass and treble tone laid over whatever plays, undo, the
 * device rules, and the response every graph and sketch draws.
 */

export type Kind =
	| 'Peak'
	| 'Low shelf'
	| 'High shelf'
	| 'Low pass'
	| 'High pass'
	| 'Notch'
	| 'Band pass'
	| 'All pass';

export type Filter = { id: number; on: boolean; kind: Kind; hz: number; db: number; q: number };

/** A preamp held at a level in decibels, or `null` for the automatic one that follows the filters. */
export type Preamp = number | null;

export type Curve = { preamp: Preamp; filters: Filter[] };

/** A stored profile. The one with no name is where presets load. */
type Profile = { name: string; curve: Curve };

/** A device rule: the sound that plays once the output moves to `device`. */
export type Rule = { device: string; sound: string };

export const kinds: Kind[] = [
	'Peak',
	'Low shelf',
	'High shelf',
	'Low pass',
	'High pass',
	'Notch',
	'Band pass',
	'All pass'
];

export const MAX_FILTERS = 20;
export const FREQUENCY_RANGE: [number, number] = [10, 24000];
export const GAIN_RANGE: [number, number] = [-24, 24];
export const Q_RANGE: [number, number] = [0.05, 50];
export const PREAMP_RANGE: [number, number] = [-30, 12];
export const TONE_RANGE: [number, number] = [-12, 12];
/** The flat filter Add puts in, so adding one changes nothing until it is shaped. */
export const NEW_FILTER = { kind: 'Peak' as Kind, hz: 1000, db: 0, q: 1 };

/** The rate the response is drawn at while no stream is open. */
const RATE = 48000;
const BASS_FREQUENCY = 100;
const TREBLE_FREQUENCY = 10000;
const TONE_Q = Math.SQRT1_2;
/** The graphic equalizer's bands the presets are drawn on, one octave apart. */
const BANDS = [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const BAND_Q = Math.SQRT2;
/** How long after the last glided edit the next one counts as a new step of undo. */
const GLIDE_STORE = 300;
const UNDO_STEPS = 50;

/** The built-in sounds as the desktop's `Preset::band_gains`, lowest band first. */
export const presets: Record<string, number[]> = {
	Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
	'Bass boost': [6, 5, 4, 2.5, 1, 0, 0, 0, 0, 0],
	'Bass reducer': [-6, -5, -4, -2.5, -1, 0, 0, 0, 0, 0],
	'Treble boost': [0, 0, 0, 0, 0, 1, 2.5, 4, 5, 6],
	Vocal: [-2, -3, -3, 1, 4, 4, 3, 1.5, 0, -1.5],
	Rock: [5, 4, 3, 1, -0.5, -1, 0.5, 2.5, 3.5, 4.5],
	Pop: [-1.5, -1, 0, 2, 4, 4, 2, 0, -1, -1.5],
	Jazz: [4, 3, 1.5, 2, -1.5, -1.5, 0, 1.5, 3, 4],
	Classical: [4.5, 3.5, 3, 2.5, -1.5, -1.5, 0, 2.5, 3.5, 4],
	Electronic: [4.5, 4, 1, 0, -2, 2, 1, 1.5, 4, 5],
	Acoustic: [5, 4.5, 3.5, 1, 2, 1.5, 3.5, 4, 3.5, 2],
	Loudness: [6, 4, 0, 0, -2, 0, -1, -5, 5, 1]
};

/** What the sound picker calls the unnamed profile once it was edited away from every preset. */
export const CUSTOM = 'Custom';
/** The devices the add-rule row offers, the first being the output playing now. */
export const devices = ['Speakers', 'USB DAC', 'Studio headphones'];
export const OTHER_DEVICE = 'Any other device';

let next = 1;
const made = (shape: Omit<Filter, 'id'>): Filter => ({ id: next++, ...shape });
const peak = (hz: number, db: number, q: number): Filter =>
	made({ on: true, kind: 'Peak', hz, db, q });
const shelf = (kind: Kind, hz: number, db: number, q = 0.71): Filter =>
	made({ on: true, kind, hz, db, q });

/** The ten graphic bands at `gains`, the curve a preset plays, with the preamp automatic. */
function bands(gains: number[]): Curve {
	return { preamp: null, filters: BANDS.map((hz, at) => peak(hz, gains[at] ?? 0, BAND_Q)) };
}

/** The preset `curve` spells, when it is ten graphic bands within a tenth of a decibel of one. */
export function matching(curve: Curve): string | null {
	const { filters } = curve;
	if (filters.length !== BANDS.length) return null;
	for (const [name, gains] of Object.entries(presets)) {
		const fits = filters.every(
			(filter, at) =>
				filter.kind === 'Peak' &&
				filter.on &&
				filter.hz === BANDS[at] &&
				filter.q === BAND_Q &&
				Math.abs(filter.db - gains[at]) < 0.05
		);
		if (fits) return name;
	}
	return null;
}

export const hasGain = (kind: Kind) =>
	kind === 'Peak' || kind === 'Low shelf' || kind === 'High shelf';
const isShelf = (kind: Kind) => kind === 'Low shelf' || kind === 'High shelf';

type Biquad = [number, number, number, number, number, number];

/** One filter's RBJ cookbook coefficients at `rate`, the design the desktop's engine plays. */
function design(filter: Filter, rate: number): Biquad | null {
	const w0 = (2 * Math.PI * filter.hz) / rate;
	const cs = Math.cos(w0);
	const alpha = Math.sin(w0) / (2 * filter.q);
	const a = Math.pow(10, filter.db / 40);
	const beta = 2 * Math.sqrt(a) * alpha;
	switch (filter.kind) {
		case 'Peak':
			return [1 + alpha * a, -2 * cs, 1 - alpha * a, 1 + alpha / a, -2 * cs, 1 - alpha / a];
		case 'Low shelf':
			return [
				a * (a + 1 - (a - 1) * cs + beta),
				2 * a * (a - 1 - (a + 1) * cs),
				a * (a + 1 - (a - 1) * cs - beta),
				a + 1 + (a - 1) * cs + beta,
				-2 * (a - 1 + (a + 1) * cs),
				a + 1 + (a - 1) * cs - beta
			];
		case 'High shelf':
			return [
				a * (a + 1 + (a - 1) * cs + beta),
				-2 * a * (a - 1 + (a + 1) * cs),
				a * (a + 1 + (a - 1) * cs - beta),
				a + 1 - (a - 1) * cs + beta,
				2 * (a - 1 - (a + 1) * cs),
				a + 1 - (a - 1) * cs - beta
			];
		case 'Low pass':
			return [(1 - cs) / 2, 1 - cs, (1 - cs) / 2, 1 + alpha, -2 * cs, 1 - alpha];
		case 'High pass':
			return [(1 + cs) / 2, -(1 + cs), (1 + cs) / 2, 1 + alpha, -2 * cs, 1 - alpha];
		case 'Notch':
			return [1, -2 * cs, 1, 1 + alpha, -2 * cs, 1 - alpha];
		case 'Band pass':
			return [alpha, 0, -alpha, 1 + alpha, -2 * cs, 1 - alpha];
		default:
			return null;
	}
}

/** The gain of one biquad at `hz`, in decibels. */
function gainOf([b0, b1, b2, a0, a1, a2]: Biquad, hz: number, rate: number): number {
	const w = (2 * Math.PI * hz) / rate;
	const [c1, s1, c2, s2] = [Math.cos(w), Math.sin(w), Math.cos(2 * w), Math.sin(2 * w)];
	const top = Math.hypot(b0 + b1 * c1 + b2 * c2, b1 * s1 + b2 * s2);
	const bottom = Math.hypot(a0 + a1 * c1 + a2 * c2, a1 * s1 + a2 * s2);
	return 20 * Math.log10(top / bottom);
}

/**
 * What the enabled `filters` do at `rate`, read at any frequency in decibels, the preamp apart.
 * The coefficients are designed once, so a graph can sample it hundreds of times cheaply.
 */
export function response(filters: Filter[], rate = RATE): (hz: number) => number {
	const biquads = filters
		.filter((filter) => filter.on)
		.map((filter) => design(filter, rate))
		.filter((biquad): biquad is Biquad => biquad !== null);
	return (hz) => biquads.reduce((sum, biquad) => sum + gainOf(biquad, hz, rate), 0);
}

/** The tone's low and high shelves, which a flat tone leaves at 0 dB. */
function shelves(bass: number, treble: number): Filter[] {
	return [
		{ id: -1, on: true, kind: 'Low shelf', hz: BASS_FREQUENCY, db: bass, q: TONE_Q },
		{ id: -2, on: true, kind: 'High shelf', hz: TREBLE_FREQUENCY, db: treble, q: TONE_Q }
	];
}

/** The highest boost of `filters` from 20 Hz up in one percent steps and at each centre, or 0. */
function boost(filters: Filter[]): number {
	const at = response(filters);
	let top = 0;
	for (let hz = 20; hz <= RATE / 2; hz *= 1.01) top = Math.max(top, at(hz));
	for (const filter of filters) if (filter.on) top = Math.max(top, at(filter.hz));
	return top;
}

/** The preamp `curve` applies in decibels: its own, or lowered by its highest boost when automatic. */
function preampOf(curve: Curve): number {
	return curve.preamp ?? Math.min(0, -boost(curve.filters));
}

const clamp = (value: number, [low, high]: [number, number]) =>
	Math.min(Math.max(value, low), high);
const copy = (curve: Curve): Curve => ({
	preamp: curve.preamp,
	filters: curve.filters.map((filter) => ({ ...filter }))
});

let stored = $state<Profile[]>([
	{
		name: '',
		curve: {
			preamp: null,
			filters: [
				peak(31.25, 4.5, BAND_Q),
				peak(62.5, 3.5, BAND_Q),
				peak(125, 2.5, BAND_Q),
				peak(250, 1.5, 1.6),
				peak(500, -1, 1.8),
				peak(1000, -1.5, 1.3),
				peak(2000, 0.5, BAND_Q),
				peak(4000, 2, BAND_Q),
				peak(8000, 3.5, BAND_Q),
				peak(16000, 4.5, BAND_Q)
			]
		}
	},
	{
		name: 'Headphones',
		curve: {
			preamp: null,
			filters: [
				shelf('Low shelf', 105, 5.5),
				peak(180, -2.4, 0.7),
				peak(1450, 1.8, 1.6),
				peak(3200, -3.1, 2.2),
				peak(5600, 2.6, 3),
				shelf('High shelf', 10000, -1.5)
			]
		}
	},
	{
		name: 'Desk speakers',
		curve: {
			preamp: -3,
			filters: [
				made({ on: true, kind: 'High pass', hz: 45, db: 0, q: 0.71 }),
				shelf('Low shelf', 80, -3),
				peak(240, -2.5, 1.4),
				shelf('High shelf', 9000, 2)
			]
		}
	}
]);
let playing = $state(0);
let enabled = $state(true);
let limiter = $state(false);
let advanced = $state(true);
let bass = $state(0);
let treble = $state(0);
let undos = $state<Curve[]>([]);
let redos = $state<Curve[]>([]);
let selected = $state<number | null>(null);
let lit = $state<number | null>(null);
let rules = $state<Rule[]>([{ device: 'USB DAC', sound: 'Headphones' }]);
let gliding = 0;

/** The named profiles, in their order, which the sound picker lists after the presets. */
export const profiles: string[] = $state(stored.slice(1).map((profile) => profile.name));

const scratch = () => stored.findIndex((profile) => !profile.name);
const curve = $derived(stored[playing].curve);
/** The curve heard: the sound's own filters under the tone's shelves, with room made for them. */
const played = $derived.by<Curve>(() => {
	const flat = bass === 0 && treble === 0;
	const filters = flat ? curve.filters : [...curve.filters, ...shelves(bass, treble)];
	if (curve.preamp === null || flat) return { preamp: curve.preamp, filters };
	const raised = Math.max(0, boost(filters) - boost(curve.filters));
	return { preamp: Math.max(curve.preamp - raised, PREAMP_RANGE[0]), filters };
});
const heardPreamp = $derived(preampOf(played));
const ownPreamp = $derived(preampOf(curve));

function syncNames() {
	profiles.splice(0, profiles.length, ...stored.filter((one) => one.name).map((one) => one.name));
}

/** Remembers the playing curve as a step of undo, before an edit replaces it. */
function record() {
	undos = [...undos.slice(-(UNDO_STEPS - 1)), copy(curve)];
	redos = [];
}

function replace(next: Curve) {
	stored[playing].curve = next;
	if (selected !== null && !next.filters.some((filter) => filter.id === selected)) selected = null;
}

/** A name for a new profile: the preset the unnamed one matches, else the first free "Profile n". */
function suggested(): string {
	const preset = playing === scratch() ? matching(curve) : null;
	if (preset) return preset;
	for (let number = 1; ; number += 1) {
		const name = `Profile ${number}`;
		if (!profiles.includes(name)) return name;
	}
}

/** `name` made unique among the stored profiles, as the desktop's settings do. */
function unique(name: string, except = -1): string {
	const taken = (candidate: string) =>
		stored.some((profile, at) => at !== except && profile.name === candidate);
	if (!taken(name)) return name;
	for (let number = 2; ; number += 1) if (!taken(`${name} ${number}`)) return `${name} ${number}`;
}

export const equalizer = {
	/** The name of the sound playing: the preset the unnamed profile matches, Custom, or a profile's. */
	get sound() {
		return stored[playing].name || (matching(curve) ?? CUSTOM);
	},
	get curve() {
		return curve;
	},
	get filters() {
		return curve.filters;
	},
	get enabled() {
		return enabled;
	},
	get advanced() {
		return advanced;
	},
	get bass() {
		return bass;
	},
	get treble() {
		return treble;
	},
	get undoable() {
		return undos.length > 0;
	},
	get redoable() {
		return redos.length > 0;
	},
	get full() {
		return curve.filters.length >= MAX_FILTERS;
	},
	/** Whether the playing profile is the unnamed one, which keeps no name and is never removed. */
	get builtIn() {
		return playing === scratch();
	},
	/** Whether only one profile is stored, which is never removed. */
	get only() {
		return stored.length < 2;
	},
	/** The curve heard, the tone's shelves included. */
	get played() {
		return played;
	},
	/** The preamp the curve heard resolves to, in decibels, with room for the tone's boost. */
	get preamp() {
		return heardPreamp;
	},
	/** The sound's own preamp in decibels, before the tone lowers it further. */
	get ownPreamp() {
		return ownPreamp;
	},
	get manual() {
		return curve.preamp !== null;
	},
	/** The filter selected on the graph or in the list, by id. */
	get selected() {
		return selected;
	},
	/** The node a hovered filter row lights on the graph, by id. */
	get lit() {
		return lit;
	},
	get rules() {
		return rules;
	},
	select(id: number | null) {
		selected = id;
	},
	light(id: number | null) {
		lit = id;
	},
	/** Every sound the picker offers: Custom while the unnamed profile is edited, the presets, then the profiles. */
	sounds(): string[] {
		const custom = matching(stored[scratch()]?.curve ?? curve) === null ? [CUSTOM] : [];
		return [...custom, ...Object.keys(presets), ...profiles];
	},
	/** The filters `sound` plays, or none for a sound that is gone. */
	curveOf(sound: string): Filter[] | null {
		if (presets[sound]) return bands(presets[sound]).filters;
		if (sound === CUSTOM) return stored[scratch()]?.curve.filters ?? null;
		return stored.find((profile) => profile.name === sound)?.curve.filters ?? null;
	},
	/** Plays `name` and turns the equalizer on, the way picking a sound does. A preset loads into the unnamed profile. */
	choose(name: string) {
		const blank = scratch();
		if (presets[name]) {
			if (playing !== blank) {
				playing = blank;
				undos = [];
				redos = [];
			}
			const preset = bands(presets[name]);
			if (JSON.stringify(preset) !== JSON.stringify(curve)) {
				record();
				replace(preset);
			}
		} else {
			const at = name === CUSTOM ? blank : stored.findIndex((profile) => profile.name === name);
			if (at < 0) return;
			if (at !== playing) {
				playing = at;
				selected = null;
				undos = [];
				redos = [];
			}
		}
		enabled = true;
	},
	toggle() {
		enabled = !enabled;
	},
	/** Whether peaks over full scale are turned down instead of clipping, which only happens while the equalizer is on. */
	get limiter() {
		return limiter;
	},
	setLimiter(on: boolean) {
		limiter = on;
	},
	setEnabled(on: boolean) {
		enabled = on;
	},
	mode(next: boolean) {
		advanced = next;
	},
	/** Lays the bass or treble shelf at `db` over the sound, which turns the equalizer on as a tone is only heard through it. */
	tone(which: 'bass' | 'treble', db: number) {
		const gain = clamp(db, TONE_RANGE);
		if (which === 'bass') bass = gain;
		else treble = gain;
		enabled = true;
	},
	/** Puts a whole curve in place, the way a typed value or a preset does, as one step of undo. */
	set(next: Curve) {
		if (JSON.stringify(next) === JSON.stringify(curve)) return;
		gliding = 0;
		record();
		replace(next);
	},
	/** Puts a curve in place the way a drag does. A run of glides makes one step of undo. */
	glide(next: Curve) {
		if (JSON.stringify(next) === JSON.stringify(curve)) return;
		const now = performance.now();
		if (now - gliding > GLIDE_STORE) record();
		gliding = now;
		replace(next);
	},
	/** The playing curve with filter `id` changed by `change`, glided or as a step of its own. */
	update(id: number, change: Partial<Filter>, glide = false) {
		const next = copy(curve);
		next.filters = next.filters.map((filter) =>
			filter.id === id ? { ...filter, ...change } : filter
		);
		if (glide) this.glide(next);
		else this.set(next);
	},
	/** Appends `shape`, flat unless given, and selects it, unless the curve is full. */
	add(shape: Partial<Omit<Filter, 'id'>> = {}) {
		if (this.full) return;
		const filter = made({ on: true, ...NEW_FILTER, ...shape });
		this.set({ preamp: curve.preamp, filters: [...copy(curve).filters, filter] });
		selected = filter.id;
	},
	remove(id: number) {
		this.set({ preamp: curve.preamp, filters: copy(curve).filters.filter((one) => one.id !== id) });
	},
	/** Switches the preamp between automatic and held. A held one starts where the automatic one was, rounded down. */
	preampMode(auto: boolean) {
		if (auto === (curve.preamp === null)) return;
		const preamp = auto ? null : clamp(Math.floor(ownPreamp * 10) / 10, PREAMP_RANGE);
		this.set({ preamp, filters: copy(curve).filters });
	},
	/** Holds the preamp at `db`. Returns false for a level out of range, which changes nothing. */
	setPreamp(db: number): boolean {
		if (db < PREAMP_RANGE[0] || db > PREAMP_RANGE[1]) return false;
		this.set({ preamp: db, filters: copy(curve).filters });
		return true;
	},
	/** Lowers the preamp by `over` decibels and a margin, made manual, so what overloaded fits. */
	lowerPreamp(over: number) {
		const own = ownPreamp - heardPreamp;
		const preamp = clamp(Math.floor((heardPreamp - over - 0.5) * 10) / 10 + own, PREAMP_RANGE);
		this.set({ preamp, filters: copy(curve).filters });
	},
	undo() {
		const last = undos.at(-1);
		if (!last) return;
		redos = [...redos, copy(curve)];
		undos = undos.slice(0, -1);
		replace(last);
	},
	redo() {
		const last = redos.at(-1);
		if (!last) return;
		undos = [...undos, copy(curve)];
		redos = redos.slice(0, -1);
		replace(last);
	},
	suggestedName: suggested,
	/** The playing profile's name as the rename dialog fills it in. */
	get profileName() {
		return stored[playing].name;
	},
	/** Saves the playing curve as a new profile and plays it. The unnamed profile it came from goes back to flat. */
	saveAs(name: string) {
		const trimmed = name.trim();
		if (!trimmed) return false;
		const saved = copy(curve);
		if (playing === scratch()) stored[playing].curve = bands(presets.Flat);
		stored.push({ name: unique(trimmed), curve: saved });
		playing = stored.length - 1;
		undos = [];
		redos = [];
		syncNames();
		return true;
	},
	rename(name: string) {
		const trimmed = name.trim();
		if (!trimmed || playing === scratch()) return false;
		const from = stored[playing].name;
		stored[playing].name = unique(trimmed, playing);
		rules = rules.map((rule) =>
			rule.sound === from ? { ...rule, sound: stored[playing].name } : rule
		);
		syncNames();
		return true;
	},
	/** Removes the playing profile and the rules that play it, then plays the unnamed profile. */
	removeProfile() {
		if (stored.length < 2 || playing === scratch()) return;
		const name = stored[playing].name;
		stored.splice(playing, 1);
		rules = rules.filter((rule) => rule.sound !== name);
		playing = Math.max(scratch(), 0);
		selected = null;
		undos = [];
		redos = [];
		syncNames();
	},
	/** Adds `rule` in place of the one its device had. */
	addRule(rule: Rule) {
		rules = [...rules.filter((one) => one.device !== rule.device), rule];
	},
	removeRule(device: string) {
		rules = rules.filter((rule) => rule.device !== device);
	},
	/** The playing curve as an Equalizer APO text. */
	export(): string {
		const codes: Record<Kind, string> = {
			Peak: 'PK',
			'Low shelf': 'LSC',
			'High shelf': 'HSC',
			'Low pass': 'LPQ',
			'High pass': 'HPQ',
			Notch: 'NO',
			'Band pass': 'BP',
			'All pass': 'AP'
		};
		const lines = [`Preamp: ${ownPreamp.toFixed(1)} dB`];
		curve.filters.forEach((filter, at) => {
			const gain = hasGain(filter.kind) ? ` Gain ${filter.db} dB` : '';
			lines.push(
				`Filter ${at + 1}: ${filter.on ? 'ON' : 'OFF'} ${codes[filter.kind]} Fc ${filter.hz} Hz${gain} Q ${filter.q}`
			);
		});
		return lines.join('\n');
	}
};

/** The tone's shelves alone, which a graph adds to a filter's own gain to set its node on the curve heard. */
export function toneResponse(): (hz: number) => number {
	return response(shelves(bass, treble));
}

/** The change that makes `filter` a `kind` filter, its gain and width kept in range. */
export function withKind(filter: Filter, kind: Kind): Partial<Filter> {
	return { kind, q: isShelf(kind) ? clamp(filter.q, Q_RANGE) : filter.q };
}

/** Every sound the equalizer can play, for a picker outside the equalizer's page. */
export const sounds = () => equalizer.sounds();
