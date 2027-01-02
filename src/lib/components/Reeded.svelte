<script lang="ts">
	import { onMount } from 'svelte';
	import { still } from '$lib/mock/motion';

	/**
	 * Two lights behind reeded glass, the plate sono.rs and the app draw for a name, as a shader whose
	 * lights drift slowly. It fills its positioned parent and rests while it is off the screen.
	 */
	let { hue = 248 }: { hue?: number } = $props();

	/** Frames a second, plenty for lights this slow. */
	const RATE = 30;
	/** The most canvas pixels drawn per CSS pixel. */
	const SHARPEST = 1.5;
	/** The widest a rib gets, in CSS pixels. */
	const RIB = 28;

	const VERTEX = `
attribute vec2 corner;
void main() {
	gl_Position = vec4(corner, 0.0, 1.0);
}`;

	/** `plate.ts` of sono.rs per pixel: each rib is a lens that mirrors what it sees. */
	const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float widest;
uniform float hue;
uniform float time;

const float RIBS = 8.96;
const float SIGHT = 7.4;

float glow(vec2 at, vec2 light, vec2 spread) {
	vec2 away = at - light;
	return exp(-dot(away * away, spread));
}

vec3 oklch(float light, float chroma, float degrees) {
	float angle = radians(degrees);
	float a = chroma * cos(angle);
	float b = chroma * sin(angle);
	float l = light + 0.3963377774 * a + 0.2158037573 * b;
	float m = light - 0.1055613458 * a - 0.0638541728 * b;
	float s = light - 0.0894841775 * a - 1.291485548 * b;
	l = l * l * l;
	m = m * m * m;
	s = s * s * s;
	vec3 linear = vec3(
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	);
	return pow(clamp(linear, 0.0, 1.0), vec3(1.0 / 2.2));
}

vec3 toned(vec3 color, float share) {
	float bright = share < 0.08 ? share / 0.08 : max(1.0 - (share - 0.08) / 0.42, 0.0);
	float edge = share < 0.08 ? 0.08 * (1.0 - share / 0.08) : 0.0;
	float shadow = share < 0.5 ? edge : mix(0.0, 0.175, (share - 0.5) / 0.47);
	shadow = share > 0.97 ? 0.34 : shadow;
	return mix(color, vec3(1.0), 0.07 * bright) * (1.0 - shadow);
}

void main() {
	vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
	float count = max(floor(size.x / min(size.y / RIBS, widest) + 0.5), 1.0);
	float rib = size.x / count;
	vec2 near = vec2(0.42 + 0.3 * sin(time * 0.11), 0.62 + 0.2 * cos(time * 0.083));
	vec2 far = vec2(0.66 + 0.26 * cos(time * 0.071), 0.22 + 0.16 * sin(time * 0.097));

	vec3 color = vec3(0.0);
	for (int tap = 0; tap < 4; tap++) {
		float x = at.x + (float(tap) - 1.5) / 4.0;
		float index = clamp(floor(x / rib), 0.0, count - 1.0);
		float middle = (index + 0.5) * rib;
		float seen = middle - SIGHT * (x - middle);
		vec2 place = vec2((seen + rib * SIGHT * 0.5) / (size.x + rib * SIGHT), at.y / size.y);
		float close = glow(place, near, vec2(3.4, 3.0));
		float distant = glow(place, far, vec2(4.0, 4.0));
		vec3 light = oklch(
			0.2 + 0.5 * close + 0.14 * distant,
			0.06 + 0.1 * close + 0.07 * distant,
			hue + 34.0 * distant - 22.0 * close
		);
		color += toned(light, clamp(x / rib - index, 0.0, 1.0)) * 0.25;
	}

	color *= 1.0 - 0.34 * smoothstep(0.45, 1.0, at.y / size.y);
	float grain = fract(52.982918 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
	gl_FragColor = vec4(color + grain / 255.0, 1.0);
}`;

	let canvas = $state<HTMLCanvasElement | null>(null);

	onMount(() => {
		const host = canvas;
		const gl = host?.getContext('webgl', { antialias: false, alpha: false });
		if (!host || !gl) return;

		const program = gl.createProgram();
		for (const [kind, source] of [
			[gl.VERTEX_SHADER, VERTEX],
			[gl.FRAGMENT_SHADER, FRAGMENT]
		] as const) {
			const shader = gl.createShader(kind);
			if (!shader) return;
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
		gl.useProgram(program);

		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const corner = gl.getAttribLocation(program, 'corner');
		gl.enableVertexAttribArray(corner);
		gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
		const at = (name: string) => gl.getUniformLocation(program, name);
		const places = {
			size: at('size'),
			widest: at('widest'),
			hue: at('hue'),
			time: at('time')
		};

		let clock = 0;
		let last = 0;
		let frame = 0;

		const draw = () => {
			gl.uniform1f(places.hue, hue);
			gl.uniform1f(places.time, clock);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		};
		const tick = (now: number) => {
			frame = requestAnimationFrame(tick);
			if (now - last < 1000 / RATE - 2) return;
			clock += Math.min((now - last) / 1000, 0.25);
			last = now;
			draw();
		};

		const sizes = new ResizeObserver(() => {
			const scale = Math.min(devicePixelRatio, SHARPEST);
			host.width = Math.max(1, Math.round(host.clientWidth * scale));
			host.height = Math.max(1, Math.round(host.clientHeight * scale));
			gl.viewport(0, 0, host.width, host.height);
			gl.uniform2f(places.size, host.width, host.height);
			gl.uniform1f(places.widest, RIB * scale);
			draw();
		});
		sizes.observe(host);

		const shown = new IntersectionObserver(([entry]) => {
			cancelAnimationFrame(frame);
			if (entry.isIntersecting && !still()) frame = requestAnimationFrame(tick);
		});
		shown.observe(host);

		return () => {
			cancelAnimationFrame(frame);
			sizes.disconnect();
			shown.disconnect();
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
