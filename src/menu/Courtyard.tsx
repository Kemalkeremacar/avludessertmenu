import { useEffect, useRef, useState } from "react";

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`;

// Fotoğraf avlunun kuşbakışı çekimi: kar da izleyenden avluya doğru düşer.
const FRAGMENT = `
precision highp float;
varying vec2 v;
uniform sampler2D photo;
uniform vec2 size;
uniform vec2 photoSize;
uniform float time;
uniform float snow;
uniform float cover;
uniform float scroll;
uniform vec2 pointer;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float ratio = (size.x / size.y) / (photoSize.x / photoSize.y);
  vec2 fit = ratio > 1.0 ? vec2(1.0, 1.0 / ratio) : vec2(ratio, 1.0);
  vec2 uv = vec2(v.x, 1.0 - v.y);
  float zoom = 0.96 - scroll * 0.16;
  uv = vec2(0.5, 0.4) + (uv - vec2(0.5, 0.4)) * zoom + pointer * 0.012;
  uv = uv * fit + (1.0 - fit) * vec2(0.5, 0.36);

  vec3 color = texture2D(photo, uv).rgb;
  float lum = dot(color, vec3(0.3, 0.6, 0.1));
  float lamp = smoothstep(0.42, 0.8, lum);

  // Lambalar farklı ritimlerde titrer; geçişler yumuşak olduğu için kenar izi kalmaz
  float beat = time * 2.1 + noise(uv * vec2(7.0, 12.0)) * 14.0;
  color *= 1.0 + lamp * 0.2 * (sin(beat) * 0.6 + sin(beat * 2.7) * 0.4);

  // Zemin yavaşça karla kaplanır, lambaların çevresi açık kalır
  float ground = noise(uv * vec2(9.0, 16.0)) * 0.6 + noise(uv * vec2(34.0, 60.0)) * 0.4;
  float settled = smoothstep(1.05 - cover, 1.4 - cover, ground + 0.28) * (1.0 - smoothstep(0.2, 0.5, lum));
  vec3 frost = vec3(0.34, 0.42, 0.58) * (0.5 + ground * 0.6) + color * 0.9;
  color = mix(color, frost, settled * 0.72);

  if (snow > 0.0) {
    vec2 p = (v - vec2(0.5, 0.45)) * vec2(size.x / size.y, 1.0);
    float flakes = 0.0;
    for (int i = 0; i < 7; i++) {
      float layer = float(i);
      float depth = fract(time * 0.055 + layer / 7.0);
      float turn = floor(time * 0.055 + layer / 7.0);
      vec2 grid = p * mix(3.4, 21.0, depth * depth) + vec2(layer * 3.7 + turn * 5.3, turn * 2.1);
      grid += vec2(sin(time * 0.35 + layer), cos(time * 0.27 + layer)) * 0.22;
      vec2 cell = floor(grid);
      vec2 spot = vec2(hash(cell), hash(cell + 19.7)) * 0.6 + 0.2;
      float d = length(fract(grid) - spot);
      float radius = 0.01 + 0.045 * hash(cell + 3.1);
      float blur = mix(0.13, 0.05, depth);
      float soft = smoothstep(radius + blur, radius * 0.4, d);
      flakes += soft * soft * step(0.35, hash(cell + 11.0))
        * smoothstep(0.0, 0.22, depth) * smoothstep(1.0, 0.7, depth) * mix(0.55, 0.95, depth);
    }
    color = mix(color, vec3(1.0, 0.97, 0.92), clamp(flakes, 0.0, 0.92) * snow);
  }
  gl_FragColor = vec4(color, 1.0);
}`;

function createScene(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Courtyard shader:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: at("size"),
    time: at("time"),
    snow: at("snow"),
    cover: at("cover"),
    scroll: at("scroll"),
    pointer: at("pointer"),
  };
  gl.uniform2f(at("photoSize"), image.naturalWidth, image.naturalHeight);

  return {
    resize() {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.size, width, height);
    },
    draw(s: { time: number; snow: number; cover: number; scroll: number; x: number; y: number }) {
      gl.uniform1f(uniforms.time, s.time);
      gl.uniform1f(uniforms.snow, s.snow);
      gl.uniform1f(uniforms.cover, s.cover);
      gl.uniform1f(uniforms.scroll, s.scroll);
      gl.uniform2f(uniforms.pointer, s.x, s.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export default function Courtyard({ festive }: { festive: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const festiveRef = useRef(festive);
  const redrawRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    festiveRef.current = festive;
    redrawRef.current();
  }, [festive]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const image = imageRef.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let stop = () => {};

    const start = () => {
      if (disposed) return;
      const scene = createScene(canvas, image);
      if (!scene) return;

      const state = { time: 0, snow: 0, cover: 0, scroll: 0, x: 0, y: 0 };
      const target = { x: 0, y: 0 };
      let frame = 0;
      let last = 0;
      let visible = true;

      const drawStill = () => {
        state.cover = festiveRef.current ? 0.8 : 0;
        scene.draw(state);
      };
      const tick = (t: number) => {
        frame = requestAnimationFrame(tick);
        const delta = t - last;
        if (delta < 30) return; // ~30 kare/sn: göze akıcı, pile nazik
        last = t;
        const dt = Math.min(delta, 100) / 1000;
        const on = festiveRef.current ? 1 : 0;
        state.time += dt;
        state.snow += Math.sign(on - state.snow) * Math.min(Math.abs(on - state.snow), dt * 0.7);
        state.cover += (on * 0.8 - state.cover) * Math.min(1, dt * 0.35);
        state.scroll = Math.min(1, window.scrollY / Math.max(1, canvas.clientHeight));
        state.x += (target.x - state.x) * 0.06;
        state.y += (target.y - state.y) * 0.06;
        scene.draw(state);
      };
      const sync = () => {
        cancelAnimationFrame(frame);
        if (!still && visible && !document.hidden) frame = requestAnimationFrame(tick);
      };
      const onPointer = (e: PointerEvent) => {
        target.x = e.clientX / window.innerWidth - 0.5;
        target.y = e.clientY / window.innerHeight - 0.5;
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(frame);
        setReady(false); // alttaki fotoğraf görünür kalır
      };

      const resizer = new ResizeObserver(() => {
        scene.resize();
        if (still) drawStill();
        else scene.draw(state);
      });
      const watcher = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      resizer.observe(canvas);
      watcher.observe(canvas);
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("pointermove", onPointer, { passive: true });
      canvas.addEventListener("webglcontextlost", onLost);
      if (still) redrawRef.current = drawStill;
      setReady(true);

      stop = () => {
        cancelAnimationFrame(frame);
        resizer.disconnect();
        watcher.disconnect();
        document.removeEventListener("visibilitychange", sync);
        window.removeEventListener("pointermove", onPointer);
        canvas.removeEventListener("webglcontextlost", onLost);
        redrawRef.current = () => {};
      };
    };

    if (image.complete && image.naturalWidth) start();
    else image.addEventListener("load", start, { once: true });

    return () => {
      disposed = true;
      image.removeEventListener("load", start);
      stop();
    };
  }, []);

  return (
    <div className="mn-court" aria-hidden="true">
      <img ref={imageRef} src="/courtyard.webp" alt="" />
      <canvas ref={canvasRef} data-ready={ready} />
    </div>
  );
}
