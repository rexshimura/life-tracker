const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec3 uColors[4];
uniform int uCount;
uniform float uSeed;
uniform float uAngle;
uniform float uFreq;
in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 centered = vUv - 0.5;
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 rotated = vec2(centered.x * ca - centered.y * sa, centered.x * sa + centered.y * ca);
  vec2 uv = rotated * uFreq;

  float d = -uSeed * 0.7;
  float a = uSeed * 0.35;
  for (int i = 0; i < 6; i++) {
    a += cos(float(i) - d - a * uv.x);
    d += sin(uv.y * float(i) + a);
  }
  d += uSeed * 0.5;

  float t = clamp(0.5 + 0.5 * sin(uv.x * 1.4 + d * 0.85 + cos(a * 0.9)), 0.0, 1.0);
  float w = clamp(0.5 + 0.5 * cos(uv.y * 1.6 + a * 0.9 - sin(d * 0.7)), 0.0, 1.0);

  vec3 col = uColors[0];
  if (uCount == 2) {
    col = mix(uColors[0], uColors[1], t);
  } else if (uCount == 3) {
    vec3 ab = mix(uColors[0], uColors[1], t);
    col = mix(ab, uColors[2], w);
  } else if (uCount >= 4) {
    vec3 ab = mix(uColors[0], uColors[1], t);
    vec3 cd = mix(uColors[2], uColors[3], 1.0 - t);
    col = mix(ab, cd, w);
  }

  // Subtle iridescent sheen highlight along wave crests
  float sheen = pow(clamp(0.5 + 0.5 * sin(a + d), 0.0, 1.0), 3.0) * 0.18;
  col = clamp(col + vec3(sheen), 0.0, 1.0);
  outColor = vec4(col, 1.0);
}`;

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.2, 0.7, 0.95];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

interface SharedRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  uColorsLoc: WebGLUniformLocation | null;
  uCountLoc: WebGLUniformLocation | null;
  uSeedLoc: WebGLUniformLocation | null;
  uAngleLoc: WebGLUniformLocation | null;
  uFreqLoc: WebGLUniformLocation | null;
}

let shared: SharedRenderer | null | undefined;
const textureCache = new Map<string, string>();

function getSharedRenderer(): SharedRenderer | null {
  if (shared !== undefined) return shared;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: true,
      alpha: false,
    });
    if (!gl) {
      shared = null;
      return null;
    }

    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vs || !fs) {
      shared = null;
      return null;
    }

    gl.shaderSource(vs, VERTEX_SHADER);
    gl.compileShader(vs);
    gl.shaderSource(fs, FRAGMENT_SHADER);
    gl.compileShader(fs);

    const program = gl.createProgram();
    if (!program) {
      shared = null;
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      shared = null;
      return null;
    }

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    shared = {
      canvas,
      gl,
      program,
      uColorsLoc: gl.getUniformLocation(program, 'uColors'),
      uCountLoc: gl.getUniformLocation(program, 'uCount'),
      uSeedLoc: gl.getUniformLocation(program, 'uSeed'),
      uAngleLoc: gl.getUniformLocation(program, 'uAngle'),
      uFreqLoc: gl.getUniformLocation(program, 'uFreq'),
    };
    return shared;
  } catch {
    shared = null;
    return null;
  }
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function makeMonochromeTriad(rgb: [number, number, number]): [[number, number, number], [number, number, number], [number, number, number]] {
  const [r, g, b] = rgb;
  const light: [number, number, number] = [
    clamp01(r + (1 - r) * 0.42),
    clamp01(g + (1 - g) * 0.42),
    clamp01(b + (1 - b) * 0.42),
  ];
  const deep: [number, number, number] = [
    clamp01(r * 0.52),
    clamp01(g * 0.52),
    clamp01(b * 0.52),
  ];
  return [light, rgb, deep];
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Renders a cached WebGL2 iridescent swirl texture for 1 (monochromatic) or 2+ mixed mood colors
 * using a single shared offscreen WebGL2 context (zero per-tile GPU overhead).
 */
export function getIridescentMixBackground(
  colors: string[],
  variationKey?: string
): string | null {
  if (colors.length === 0) return null;
  const variant = variationKey ? hashString(variationKey) % 24 : 0;
  const key = `${colors.join('|')}#${variant}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const r = getSharedRenderer();
  if (!r) return null;

  const { canvas, gl, program, uColorsLoc, uCountLoc, uSeedLoc, uAngleLoc, uFreqLoc } = r;
  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const flat = new Float32Array(12);
  let activeCount = Math.min(4, colors.length);

  if (colors.length === 1) {
    const triad = makeMonochromeTriad(hexToRgbNorm(colors[0]));
    activeCount = 3;
    for (let i = 0; i < 4; i++) {
      const [cr, cg, cb] = triad[i % 3];
      flat[i * 3] = cr;
      flat[i * 3 + 1] = cg;
      flat[i * 3 + 2] = cb;
    }
  } else {
    const clamped = colors.slice(0, 4);
    for (let i = 0; i < 4; i++) {
      const [cr, cg, cb] = hexToRgbNorm(clamped[i % clamped.length]);
      flat[i * 3] = cr;
      flat[i * 3 + 1] = cg;
      flat[i * 3 + 2] = cb;
    }
  }

  const h = hashString(key);
  const seed = (h % 1000) / 100;
  const angle = ((h >> 4) % 360) * (Math.PI / 180);
  const freq = 1.75 + (((h >> 12) % 100) / 100) * 0.95;

  if (uColorsLoc) gl.uniform3fv(uColorsLoc, flat);
  if (uCountLoc) gl.uniform1i(uCountLoc, activeCount);
  if (uSeedLoc) gl.uniform1f(uSeedLoc, seed);
  if (uAngleLoc) gl.uniform1f(uAngleLoc, angle);
  if (uFreqLoc) gl.uniform1f(uFreqLoc, freq);

  gl.drawArrays(gl.TRIANGLES, 0, 6);

  const dataUrl = canvas.toDataURL('image/png');
  const bg = `url("${dataUrl}") center / cover repeat`;
  textureCache.set(key, bg);
  return bg;
}
