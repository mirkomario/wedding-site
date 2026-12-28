"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createProgram, pixelRatio, wantsMotion } from "@/lib/gl";
import { seeded } from "@/lib/random";
import { rgb } from "@/lib/spices";

const TRAIL = 12;
const ZONES = 3;
const INTRO = 3.4;

const VERTEX = `
attribute vec2 target;
attribute vec4 seed;
attribute vec3 color;
uniform vec2 size;
uniform float time, ratio, fall, grain;
uniform vec3 trail[${TRAIL}];
uniform vec4 zones[${ZONES}];
uniform vec4 channel;
uniform float ground, feather;
varying vec3 tint;
varying float shown;
varying float turn;

float ease(float p) { return 1.0 - pow(1.0 - p, 3.2); }

void main() {
  // Due manciate lanciate dai lati: ogni granello segue un arco e si posa sulla sua lettera.
  float side = step(0.5, seed.x);
  vec2 hand = vec2(mix(-0.12, 1.12, side) * size.x, size.y * (0.75 + seed.y * 0.5));
  float reach = abs(target.x - hand.x) / size.x;
  float p = ease(clamp((time - 0.15 - reach * 0.75 - seed.z * 0.55) / 1.7, 0.0, 1.0));
  vec2 top = mix(hand, target, 0.45) - vec2(0.0, size.y * (0.25 + seed.w * 0.6));
  vec2 at = mix(mix(hand, top, p), mix(top, target, p), p);
  float loose = 1.0 - p;
  at += vec2(sin(time * 2.6 + seed.y * 40.0 + at.y * 0.012), cos(time * 2.1 + seed.w * 40.0 + at.x * 0.012)) * 42.0 * loose * p;

  // Il dito o il mouse soffiano via la polvere, che poi torna al suo posto.
  for (int i = 0; i < ${TRAIL}; i++) {
    vec2 away = at - trail[i].xy;
    float near = trail[i].z * exp(-dot(away, away) / (2600.0 + 5200.0 * seed.z));
    at += (normalize(away + vec2(0.01)) + vec2(seed.x - 0.5, seed.y - 0.7)) * near * (26.0 + 74.0 * seed.w);
  }

  shown = 1.0;
  float drop = clamp((fall - 0.05 - seed.z * 0.3) / 0.42, 0.0, 1.0);

  if (ground > 0.0) {
    // Scorrendo, i nomi si versano sul primo strato del programma.
    // Si posano a mucchietti irregolari: più fitti al centro, radi ai bordi, senza una riga netta.
    float pile = seed.w + fract(seed.x * 17.13);
    float floorAt = ground - 30.0 + 44.0 * pile;
    float y = mix(at.y, floorAt, drop * drop);
    // Se tra i testi c'è spazio, la polvere ci passa in mezzo come in una clessidra, poi si riapre.
    float stream = channel.x + (at.x / size.x - 0.5) * channel.y + (seed.x - 0.5) * 14.0;
    float into = channel.y > 0.0 ? smoothstep(0.0, 1.0, clamp((y - at.y) / max(channel.z - at.y, 1.0), 0.0, 1.0)) : 0.0;
    float out_ = clamp((y - channel.w) / max(floorAt - channel.w, 1.0), 0.0, 1.0);
    float x = mix(at.x, stream, into);
    x += (at.x / size.x - 0.5 + (seed.y - 0.5) * 0.5) * size.x * 0.62 * out_ * out_ * into;
    if (channel.y <= 0.0) x += (fract(seed.y * 31.7) - 0.5) * size.x * 0.4 * drop * drop;
    floorAt += 9.0 * sin(x * 0.011 + 1.3) + 6.0 * sin(x * 0.029);
    y = mix(at.y, floorAt, drop * drop);
    at = vec2(x, y);
    // Pochi restano posati sulla polvere gialla, gli altri ci affondano.
    float aside = abs(x / size.x - 0.5) * 2.0;
    shown = 1.0 - step(0.2 * (1.0 - aside * aside), fract(seed.y * 53.9)) * smoothstep(0.9, 1.0, drop);
  } else {
    // Dove sotto c'è il modulo, la polvere vola via di lato e svanisce.
    at += vec2(150.0 + 170.0 * seed.w, -50.0 + 90.0 * seed.y) * drop * drop;
    shown = 1.0 - smoothstep(0.1, 0.75, drop);
  }

  // I testi restano sempre puliti: vicino a loro i granelli svaniscono.
  for (int i = 0; i < ${ZONES}; i++) {
    vec2 beyond = max(max(zones[i].xy - at, at - zones[i].zw), 0.0);
    if (zones[i].z > 0.0) shown *= smoothstep(8.0, feather, length(beyond));
  }

  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0);
  gl_PointSize = grain * ratio * (0.65 + seed.y * 0.8);
  tint = color * (0.88 + seed.w * 0.22);
  turn = seed.x * 6.28;
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 tint;
varying float turn;
varying float shown;

void main() {
  if (shown < 0.01) discard;
  vec2 at = gl_PointCoord * 2.0 - 1.0;
  float angle = atan(at.y, at.x) + turn;
  float edge = length(at) * (1.0 + 0.16 * sin(angle * 3.0) + 0.1 * sin(angle * 5.0));
  float alpha = (1.0 - smoothstep(0.72, 1.0, edge)) * shown;
  float light = 1.0 - 0.16 * dot(at, vec2(0.6, 0.8));
  gl_FragColor = vec4(tint * light * alpha, alpha);
}`;

/** Il rosa sta tra arancio e fucsia: mescolati direttamente, da lontano sembrerebbero rosso. */
const BLEND = ["#f08a1c", "#ea6d10", "#e2528b", "#c4186c", "#761355"].map(rgb);
const ACCENTS = ["#ffb52b", "#f0799b", "#8fa583"].map(rgb);

/** Il riquadro stretto attorno a un testo, non quello di tutto il blocco che lo contiene. */
function textBox(element: Element, box: DOMRect) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const { left, top, right, bottom } = range.getBoundingClientRect();
  return { left: left - box.left, top: top - box.top, right: right - box.left, bottom: bottom - box.top };
}

/** Disegna le parole esattamente dove il browser ha messo quelle vere, e ne legge i punti. */
function lettersOf(title: HTMLElement, box: DOMRect, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(box.width * scale);
  canvas.height = Math.ceil(box.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const style = getComputedStyle(title);
  context.scale(scale, scale);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "alphabetic";

  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const range = document.createRange();

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const word = range.getBoundingClientRect();
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(match[0]);
      const baseline = word.top + (word.height - up - down) / 2 + up;
      context.fillText(match[0], word.left - box.left, baseline - box.top);
    }
  }

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const points: number[] = [];

  for (let index = 3, pixel = 0; index < data.length; index += 4, pixel++) {
    if (data[index] > 120) points.push(pixel);
  }

  return { points, width: canvas.width };
}

/**
 * Un titolo scritto con le spezie. Il testo vero resta nella pagina per chi usa un lettore di schermo,
 * e si vede normalmente quando WebGL manca o le animazioni sono ridotte.
 */
export function SpiceTitle({ children, className }: { children: ReactNode; className?: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const heading = title.current;
    const surface = canvas.current;
    const stage = surface?.parentElement;
    if (!heading || !surface || !stage || !wantsMotion()) return heading?.setAttribute("data-spezie", "no");

    const gl = surface.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    const program = gl && createProgram(gl, VERTEX, FRAGMENT);
    if (!gl || !program) return heading.setAttribute("data-spezie", "no");

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      size: uniform("size"),
      time: uniform("time"),
      ratio: uniform("ratio"),
      fall: uniform("fall"),
      grain: uniform("grain"),
      trail: uniform("trail"),
      zones: uniform("zones"),
      channel: uniform("channel"),
      ground: uniform("ground"),
      feather: uniform("feather"),
    };
    const buffer = gl.createBuffer();
    const trail = new Float32Array(TRAIL * 3);
    let next = 0;
    let count = 0;
    let started = 0;
    let frame = 0;
    let visible = true;
    let stopped = false;
    let box = stage.getBoundingClientRect();
    let width = 0;

    function build() {
      if (!gl || !program || !heading || !surface || !stage) return;
      box = stage.getBoundingClientRect();
      width = box.width;
      const ratio = pixelRatio();

      // Dove c'è il programma la tela continua oltre l'intestazione, fino alla sua polvere.
      const sand = document.querySelector(".apertura + .programma .strato");
      const ground = sand ? sand.getBoundingClientRect().top - box.top - 66 : 0;
      const tall = sand ? ground + 90 : box.height;
      surface.style.height = `${tall}px`;
      surface.width = Math.round(box.width * ratio);
      surface.height = Math.round(tall * ratio);

      const texts = [...document.querySelectorAll("[data-libero]")].slice(0, ZONES).map((one) => textBox(one, box));
      const zones = new Float32Array(ZONES * 4);

      const [first, second] = texts;
      const gap = sand && first && second ? second.left - first.right : 0;
      // Sul telefono i testi occupano tutta la larghezza: la polvere sfuma prima e ricompare sotto.
      const whole = Boolean(sand) && gap <= 170 && texts.length > 0;
      if (whole) {
        zones.set([-50, Math.min(...texts.map((one) => one.top)), box.width + 50, Math.max(...texts.map((one) => one.bottom)) - 10]);
      } else {
        texts.forEach((one, index) => zones.set([one.left, one.top, one.right, one.bottom], index * 4));
      }

      const channel =
        gap > 170
          ? [
              (first.right + second.left) / 2,
              Math.min(gap - 90, box.width * 0.3),
              Math.min(first.top, second.top) - 30,
              Math.max(first.bottom, second.bottom),
            ]
          : [0, 0, 0, 0];

      const scale = 2;
      const letters = lettersOf(heading, box, scale);
      if (!letters) return;

      const area = letters.points.length / (scale * scale);
      const limit = box.width < 700 ? 26000 : 62000;
      // Granelli fini dove le lettere sono piccole, più grossi dove c'è spazio.
      const grain = Math.min(3.4, Math.max(1.7, Math.sqrt((area * 3.1) / limit)));
      const inside = Math.min(limit, Math.round((area * 3.1) / (grain * grain)));
      const strays = Math.round(inside * 0.03);
      const height = parseFloat(getComputedStyle(heading).fontSize);
      const random = seeded(7);
      const values = new Float32Array((inside + strays) * 9);

      for (let index = 0; index < inside + strays; index++) {
        const pixel = letters.points[Math.floor(random() * letters.points.length)];
        const stray = index >= inside;
        const spread = stray ? height * (0.04 + 0.26 * random() ** 3) : 0.3;
        const angle = random() * Math.PI * 2;
        const x = (pixel % letters.width) / scale + Math.cos(angle) * spread;
        const y = Math.floor(pixel / letters.width) / scale + Math.sin(angle) * spread;
        const share = Math.min(0.999, Math.max(0, x / box.width + (random() - 0.5) * 0.34));
        const color =
          random() < (stray ? 0.5 : 0.035)
            ? ACCENTS[Math.floor(random() * ACCENTS.length)]
            : BLEND[Math.floor(share * BLEND.length)];
        values.set([x, y, random(), random(), random(), random(), ...color], index * 9);
      }

      count = inside + strays;
      gl.viewport(0, 0, surface.width, surface.height);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);

      for (const [name, length, offset] of [
        ["target", 2, 0],
        ["seed", 4, 2],
        ["color", 3, 6],
      ] as const) {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, length, gl.FLOAT, false, 36, offset * 4);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(uniforms.size, box.width, tall);
      gl.uniform4fv(uniforms.zones, zones);
      gl.uniform4fv(uniforms.channel, channel);
      gl.uniform1f(uniforms.ground, ground);
      gl.uniform1f(uniforms.feather, whole ? 130 : 34);
      gl.uniform1f(uniforms.ratio, ratio);
      gl.uniform1f(uniforms.grain, grain);
    }

    function draw(now: number) {
      frame = 0;
      if (!gl || !stage) return;
      const time = (now - started) / 1000;
      const { top, height } = stage.getBoundingClientRect();
      let moving = false;

      for (let index = 2; index < trail.length; index += 3) {
        trail[index] = trail[index] < 0.004 ? 0 : trail[index] * 0.945;
        moving ||= trail[index] > 0;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.fall, Math.min(1, Math.max(0, -top / height)));
      gl.uniform3fv(uniforms.trail, trail);
      gl.drawArrays(gl.POINTS, 0, count);

      if (time < INTRO || moving) wake();
    }

    function wake() {
      if (!frame && visible && !stopped) frame = requestAnimationFrame(draw);
    }

    function blow(event: PointerEvent) {
      const { left, top } = stage!.getBoundingClientRect();
      trail.set([event.clientX - left, event.clientY - top, event.pointerType === "mouse" ? 0.5 : 0.9], next * 3);
      next = (next + 1) % TRAIL;
      wake();
    }

    function resize() {
      // Su telefono la barra del browser cambia solo l'altezza: non serve rifare le lettere.
      if (Math.abs(stage!.getBoundingClientRect().width - width) < 2) return;
      build();
      wake();
    }

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });

    void document.fonts.load(`${getComputedStyle(heading).fontSize} "Rozha One"`).then(() => {
      if (stopped) return;
      build();
      heading.setAttribute("data-spezie", "si");
      started = performance.now();
      watcher.observe(surface);
      stage.addEventListener("pointermove", blow, { passive: true });
      stage.addEventListener("pointerdown", blow, { passive: true });
      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("resize", resize);
      wake();
    });

    const lost = () => heading.setAttribute("data-spezie", "no");
    surface.addEventListener("webglcontextlost", lost);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      stage.removeEventListener("pointermove", blow);
      stage.removeEventListener("pointerdown", blow);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", resize);
      surface.removeEventListener("webglcontextlost", lost);
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="spezie-tela" aria-hidden="true" />
      <h1 ref={title} className={`spezie-titolo ${className ?? ""}`}>
        {children}
      </h1>
    </>
  );
}
