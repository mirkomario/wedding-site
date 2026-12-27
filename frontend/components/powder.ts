import { createProgram, pixelRatio } from "@/lib/gl";
import { seeded } from "@/lib/random";
import { rgb, type SpiceColor } from "@/lib/spices";

/** Quanto lo strato sporge sopra il proprio riquadro, per coprire quello precedente. */
export const OVERLAP = 190;
export const POUR = 2.4;

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float ratio, time, seed;
uniform vec3 base, light, deep, spark;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + seed * 0.017);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float dunes(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.3 + 7.0) * 0.28 + noise(p * 5.1 + 3.0) * 0.17;
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  float settle = 1.0 - exp(-time * 3.1);
  float slosh = exp(-time * 1.7);

  // La superficie sale mentre la polvere si versa, ondeggia e si ferma.
  float surface = 96.0 + (1.0 - settle) * 150.0
    - 74.0 * (noise(vec2(at.x * 0.0042 + seed, seed)) - 0.35)
    - 20.0 * noise(vec2(at.x * 0.017, seed + 4.0))
    + 26.0 * slosh * sin(at.x * 0.0085 - time * 5.2 + seed);
  float depth = at.y - surface;

  vec2 cell = floor(at / 1.7);
  float one = hash(cell);
  float two = hash(cell + 31.7);
  float reach = 15.0 + 34.0 * slosh;
  // Vicino al bordo i granelli si diradano: niente linee nette, come nella polvere vera.
  float cover = depth > 0.0 ? 1.0 : step(one, 0.62 * exp(depth / reach));
  if (cover < 0.5) { gl_FragColor = vec4(0.0); return; }

  vec2 hill = at * vec2(0.0062, 0.0105) + seed;
  float lit = (dunes(hill) - dunes(hill + vec2(0.05, 0.075))) * 1.9;
  float crest = exp(-max(depth, 0.0) / 26.0);

  // Le ombre tendono al tono più scuro della stessa spezia, mai al grigio.
  vec3 color = mix(base, deep, clamp(-lit, 0.0, 1.0) * 0.62);
  color = mix(color, light, clamp(lit, 0.0, 1.0) * 0.5 + crest * 0.14);
  color = mix(color, light, 0.42 * step(0.80, two));
  color = mix(color, deep, 0.38 * step(0.84, one));
  color = mix(color, spark, 0.85 * step(0.988, hash(cell + 77.1)));
  gl_FragColor = vec4(color, 1.0);
}`;

type Layer = { color: SpiceColor; seed: number };

/** Un solo contesto WebGL dipinge tutti gli strati, che poi vengono copiati ognuno nella sua tela. */
export function createPowder() {
  const source = document.createElement("canvas");
  const gl = source.getContext("webgl", { alpha: true, antialias: false, preserveDrawingBuffer: true });
  const program = gl && createProgram(gl, VERTEX, FRAGMENT);
  if (!gl || !program) return null;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const place = (name: string) => gl.getUniformLocation(program, name);

  return {
    paint(target: HTMLCanvasElement, layer: Layer, time: number) {
      const context = target.getContext("2d");
      if (!context) return;

      const ratio = Math.min(pixelRatio(), 1.5);
      const width = target.clientWidth;
      const height = target.clientHeight;
      const pixels = [Math.round(width * ratio), Math.round(height * ratio)];

      if (target.width !== pixels[0] || target.height !== pixels[1]) [target.width, target.height] = pixels;
      if (source.width !== pixels[0] || source.height !== pixels[1]) [source.width, source.height] = pixels;

      gl.viewport(0, 0, pixels[0], pixels[1]);
      gl.uniform2f(place("size"), pixels[0] / ratio, pixels[1] / ratio);
      gl.uniform1f(place("ratio"), ratio);
      gl.uniform1f(place("time"), time);
      gl.uniform1f(place("seed"), layer.seed);
      gl.uniform3fv(place("base"), rgb(layer.color.base));
      gl.uniform3fv(place("light"), rgb(layer.color.grains[0]));
      gl.uniform3fv(place("deep"), rgb(layer.color.grains[1]));
      gl.uniform3fv(place("spark"), rgb(layer.color.grains[2]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      context.clearRect(0, 0, target.width, target.height);
      context.drawImage(source, 0, 0);
      if (time < POUR) scatter(context, layer, time, width, ratio);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** I granelli che saltano quando la manciata tocca lo strato di sotto. */
function scatter(context: CanvasRenderingContext2D, layer: Layer, time: number, width: number, ratio: number) {
  const random = seeded(layer.seed * 13 + 5);
  const colors = [layer.color.base, ...layer.color.grains];
  const count = Math.min(420, Math.round(width * 0.42));

  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const speed = 130 + 330 * random() ** 1.6;
    const drift = (random() - 0.5) * 130;
    const age = time - random() * 0.45;
    const radius = 0.7 + random() * 1.9;
    const y = OVERLAP - 10 - speed * age + 420 * age * age;
    context.fillStyle = colors[Math.floor(random() * colors.length)];
    if (age < 0 || y > OVERLAP) continue;
    context.beginPath();
    context.arc((x + drift * age) * ratio, y * ratio, radius * ratio, 0, Math.PI * 2);
    context.fill();
  }
}
