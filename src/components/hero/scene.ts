import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Day } from "../../lib/live";
import { cameraLayout, finnosLayout, nameLayout, paperLayout, yearLayout, type Cube, type Layout } from "./layouts";

export const MODES = ["name", "year", "finnos", "camera", "paper"] as const;
export type Mode = (typeof MODES)[number];
export type Picked = { date: string; repo: string | null; x: number; y: number };
type Events = { onDay: (day: number | null) => void; onPick: (p: Picked | null) => void };

type Item = Cube & { date: string; repo: string | null };
type Formation = {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  a: Float32Array;
  size: number;
  /** Depth of a block in edges, and which cubes are visible */
  depth: number;
  show: Float32Array;
  rgb: Float32Array;
  /** 0 to 1 from left to right, decides when a cube takes off */
  nx: Float32Array;
  tilt: number;
  yaw: number;
  unit: number;
  level: number;
  /** Board position of the layout's origin */
  ox: number;
  oy: number;
  layout: Layout;
};

const BLUE = new THREE.Color("#4462FF");
const INK = new THREE.Color("#2b2e3c");
const INK_SOFT = new THREE.Color("#444b66");
const PALE = new THREE.Color("#c9d1e4");
const TILE = new THREE.Color("#d3dae9");
const HOT = new THREE.Color("#8fa0ff");
const HALF_PI = Math.PI / 2;
const BLEED = 120;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function toItems(days: Day[], names: (index: number) => string): Item[] {
  return days.flatMap((d, day) =>
    Array.from({ length: d.total }, (_, k) => {
      let repo: string | null = null;
      if (k < d.finn) {
        let sum = 0;
        const index = d.per.findIndex((n) => k < (sum += n || 0));
        repo = names(Math.max(0, index));
      }
      return { day, k, finn: k < d.finn, date: d.date, repo };
    }),
  );
}

/**
 * Every cube is a small body on springs. A formation only tells it where it belongs, the physics
 * does the rest: it lifts off, tumbles, lands and settles. That is why changes can be interrupted,
 * scrubbed and reversed at any moment.
 */
export function createScene(stage: HTMLElement, first: Day[], names: (index: number) => string, events: Events) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 640;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 2.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  // The canvas is larger than its stage, so cubes in flight are never cut off
  Object.assign(canvas.style, { position: "absolute", left: "50%", top: `${-BLEED}px`, transform: "translateX(-50%)", pointerEvents: "none", zIndex: "1" });
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  camera.position.z = 3000;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xaab6e2, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 2.7);
  sun.position.set(-0.62, 0.95, 0.85).multiplyScalar(1600);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = small ? 2.5 : 4;
  sun.shadow.normalBias = 0.5;
  scene.add(sun);

  const board = new THREE.Group();
  scene.add(board);

  let items = toItems(first, names);
  let days = first;
  let count = items.length;
  const MAX = count + 900;

  const geometry = new RoundedBoxGeometry(1, 1, 1, small ? 1 : 2, 0.13);
  const material = new THREE.MeshLambertMaterial();
  const mesh = new THREE.InstancedMesh(geometry, material, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  board.add(mesh);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: 0x1b2450 }));
  (floor.material as THREE.ShadowMaterial).opacity = 0.1;
  floor.receiveShadow = true;
  board.add(floor);

  const TILES = 53 * 7;
  const tiles = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.12), new THREE.MeshLambertMaterial(), TILES);
  tiles.receiveShadow = true;
  tiles.frustumCulled = false;
  board.add(tiles);
  const tile = new Float32Array(TILES);
  for (let i = 0; i < TILES; i++) tiles.setColorAt(i, TILE);
  const labels = new THREE.Group();
  board.add(labels);

  /* ---------- state of every cube ---------- */

  const f32 = () => new Float32Array(MAX);
  const [px, py, pz, vx, vy, vz] = [f32(), f32(), f32(), f32(), f32(), f32()];
  const [ang, size, tum, vt, born, lift, vary, jitter] = [f32(), f32(), f32(), f32(), f32(), f32(), f32(), f32()];
  const rgb = new Float32Array(MAX * 3);
  const screen = new Float32Array(MAX * 3);
  const [deep, seen] = [f32(), f32()];
  const axis = new Uint8Array(MAX);
  const slot = new Uint8Array(MAX);
  const held = new Uint8Array(MAX);
  for (let i = 0; i < MAX; i++) {
    vary[i] = 0.82 + Math.random() * 0.36;
    jitter[i] = Math.random();
  }

  let width = 1;
  let height = 1;
  let formations: Partial<Record<Mode, Formation>> = {};
  let lo = 0;
  let hi = 1;
  let blendF = 0;
  let front: Mode = "name";
  const pose = { tilt: 0.62, yaw: 0.1 };
  const turn = { yaw: 0, tilt: 0, vy: 0, vt: 0 };
  let shutterAt = -1e6;
  let splitAt = -1e6;
  let picked = -1;
  let hot = -1;
  let active = true;
  let raf = 0;
  let last = 0;
  let calm = 0;
  const waves: { x: number; y: number; r: number }[] = [];
  const pointer = { x: 0, y: 0, on: false };
  type Drag = { id: number; type: string; x0: number; y0: number; x: number; y: number; t0: number; t: number; act: "" | "turn" | "scrub" | "hold"; vy: number; vt: number };
  let drag: Drag | null = null;

  /* ---------- formations ---------- */

  function layoutOf(mode: Mode): Layout {
    if (mode === "year") return yearLayout(items, days.length, width / height);
    if (mode === "finnos") return finnosLayout(items);
    if (mode === "camera") return cameraLayout(items);
    return mode === "paper" ? paperLayout(items) : nameLayout(items);
  }

  function formation(mode: Mode): Formation {
    const cached = formations[mode];
    if (cached) return cached;
    const layout = layoutOf(mode);
    const { places, tilt, yaw } = layout;
    const [cy, sy, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    const pad = mode === "year" ? 0.2 : 0.6;
    for (const p of [...places, ...(layout.frame ?? [])]) {
      const x = p.x * cy - p.y * sy;
      const y = (p.x * sy + p.y * cy) * ct + p.z * layout.level * st;
      x0 = Math.min(x0, x - pad);
      x1 = Math.max(x1, x + pad);
      y0 = Math.min(y0, y - pad);
      y1 = Math.max(y1, y + pad);
    }
    const unit = Math.min((width * 0.98) / (x1 - x0), (height * 0.94) / (y1 - y0));
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2 / ct;
    const ox = -(mx * cy + my * sy) * unit;
    const oy = -(-mx * sy + my * cy) * unit;
    const f: Formation = {
      x: f32(), y: f32(), z: f32(), a: f32(), nx: f32(), rgb: new Float32Array(MAX * 3),
      size: layout.size * unit, depth: layout.depth ?? 1, show: f32(), tilt, yaw, unit, level: layout.level, ox, oy, layout,
    };
    let [a, b] = [Infinity, -Infinity];
    places.forEach((p, i) => {
      f.x[i] = p.x * unit + ox;
      f.y[i] = p.y * unit + oy;
      f.z[i] = ((layout.size * (layout.depth ?? 1)) / 2 + p.z * layout.level) * unit;
      f.show[i] = layout.show?.[i] ?? 1;
      f.a[i] = p.a;
      a = Math.min(a, f.x[i]);
      b = Math.max(b, f.x[i]);
      const base = items[i].finn ? BLUE : mode === "finnos" ? PALE : mode === "name" ? INK : INK_SOFT;
      const shade = mode === "name" ? 0.98 + jitter[i] * 0.04 : 0.93 + jitter[i] * 0.14;
      f.rgb[i * 3] = Math.min(1, base.r * shade);
      f.rgb[i * 3 + 1] = Math.min(1, base.g * shade);
      f.rgb[i * 3 + 2] = Math.min(1, base.b * shade);
    });
    for (let i = 0; i < count; i++) f.nx[i] = (f.x[i] - a) / Math.max(1, b - a);
    if (mode === "year") buildLabels(f);
    formations[mode] = f;
    return f;
  }

  /** Works out the other shapes while nothing else is going on, so that no change ever has to wait. */
  let ahead = 0;
  function prepare() {
    window.clearTimeout(ahead);
    const next = MODES.find((m) => !formations[m]);
    if (!next) return;
    ahead = window.setTimeout(() => {
      formation(next);
      prepare();
    }, 350);
  }

  function buildLabels(f: Formation) {
    clearLabels();
    let end = -9;
    days.forEach((d, i) => {
      if (!d.date.endsWith("-01")) return;
      const col = Math.floor(i / 7) + (i % 7 ? 1 : 0);
      if (col - end < 3) return;
      end = col;
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 72;
      const ctx = c.getContext("2d")!;
      ctx.font = "600 52px Allo, system-ui, sans-serif";
      ctx.fillStyle = "#4d5160";
      ctx.textBaseline = "middle";
      ctx.fillText(new Date(`${d.date}T00:00:00Z`).toLocaleString("en", { month: "short", timeZone: "UTC" }), 2, 40);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const h = Math.max(f.unit * 1.5, 19);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false }));
      label.scale.set((h * 192) / 72, h, 1);
      // In front of the grid, where no stack can cover it
      label.position.set((col - 0.45) * f.unit + f.ox + (h * 192) / 144, -6.75 * f.unit - h * 0.5 + f.oy, 1);
      labels.add(label);
    });
  }
  function clearLabels() {
    for (const child of labels.children) {
      const m = child as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
      m.material.map?.dispose();
      m.material.dispose();
      m.geometry.dispose();
    }
    labels.clear();
  }

  /** Sends one cube to another formation. It tumbles by quarter turns, so it looks at rest at both ends. */
  function launch(i: number, next: number) {
    slot[i] = next;
    if (reduced) return;
    const f = formation(MODES[next]);
    const dx = f.x[i] - px[i];
    const dy = f.y[i] - py[i];
    const far = Math.hypot(dx, dy);
    if (far < f.unit * 1.5) return;
    const along = Math.abs(dx * Math.cos(ang[i]) + dy * Math.sin(ang[i])) > far * 0.7;
    axis[i] = along ? 1 : 0;
    const sign = along ? Math.sign(dx * Math.cos(ang[i]) + dy * Math.sin(ang[i])) : -Math.sign(-dx * Math.sin(ang[i]) + dy * Math.cos(ang[i]));
    // One quarter turn and a small lift: the move reads, it doesn't explode
    tum[i] -= (sign || 1) * HALF_PI;
    vz[i] += Math.min(far * 0.08, f.unit * 1.6);
  }

  /** When each cube leaves on the way from a to b: from left to right, spread evenly over the whole way. */
  let starts: { key: string; at: Float32Array } = { key: "", at: new Float32Array(0) };
  function startsOf(a: Mode, b: Mode) {
    const key = `${a}/${b}`;
    const A = formation(a);
    const B = formation(b);
    if (starts.key !== key || starts.at.length !== count) {
      const order = Array.from({ length: count }, (_, i) => i).sort((i, j) => A.nx[i] + B.nx[i] - A.nx[j] - B.nx[j]);
      const at = new Float32Array(count);
      order.forEach((i, rank) => (at[i] = 0.03 + (0.87 * rank) / count + jitter[i] * 0.1));
      starts = { key, at };
    }
    return starts.at;
  }

  /** f runs from 0 (all in formation a) to 1 (all in formation b). Cubes change sides one after another. */
  function blend(a: Mode, b: Mode, f: number) {
    lo = MODES.indexOf(a);
    hi = MODES.indexOf(b);
    blendF = f;
    const at = startsOf(a, b);
    for (let i = 0; i < count; i++) {
      const next = f >= 1 || (f > 0 && f > at[i]) ? hi : lo;
      if (slot[i] !== next) launch(i, next);
    }
    const now: Mode = f > 0.5 ? b : a;
    if (now !== front) {
      front = now;
      calm = 0;
      picked = hot = -1;
      events.onPick(null);
      events.onDay(null);
      if (now === "camera") shutterAt = performance.now() + 1250;
      if (now === "name") splitAt = performance.now() + 1350;
    }
    if (reduced) settle();
    wake();
  }

  /** No motion wanted: everything is in place at once. */
  function settle() {
    for (let i = 0; i < count; i++) {
      const f = formation(MODES[slot[i]]);
      [px[i], py[i], pz[i], ang[i], size[i], born[i]] = [f.x[i], f.y[i], f.z[i], f.a[i], f.size, 0];
      [deep[i], seen[i]] = [f.depth, f.show[i]];
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = f.rgb[i * 3 + c];
    }
    const f = formation(front);
    Object.assign(pose, { tilt: f.tilt, yaw: f.yaw });
    tile.fill(front === "year" ? 1 : 0);
  }

  /* ---------- physics ---------- */

  const inverse = new THREE.Quaternion();
  const rayO = new THREE.Vector3();
  const rayD = new THREE.Vector3();
  /** Where a point on screen meets the board. */
  function onBoard(x: number, y: number) {
    inverse.copy(board.quaternion).invert();
    rayO.set(x, y, 0).applyQuaternion(inverse);
    rayD.set(0, 0, 1).applyQuaternion(inverse);
    const t = -rayO.z / rayD.z;
    return { x: rayO.x + rayD.x * t, y: rayO.y + rayD.y * t };
  }

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  const C = new THREE.Color();
  const tiltQ = new THREE.Quaternion();
  const yawQ = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const pulse = (now: number, start: number, ms: number) => {
    const t = (now - start) / ms;
    return t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 1.4 : 0;
  };

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    const F = formation(front);
    calm = Math.min(1, calm + dt * 0.6);

    // The board: follows the formation, the finger and, a little, the mouse
    const s = blendF * blendF * (3 - 2 * blendF);
    const A = formation(MODES[lo]);
    const B = formation(MODES[hi]);
    const ease = 1 - Math.exp(-dt * 7);
    const lean = pointer.on && !drag && !small ? 1 : 0;
    pose.tilt += (A.tilt + (B.tilt - A.tilt) * s - lean * (pointer.y / height) * 0.12 - pose.tilt) * ease;
    pose.yaw += (A.yaw + (B.yaw - A.yaw) * s - lean * (pointer.x / width) * 0.1 - pose.yaw) * ease;
    if (!reduced && drag?.act !== "turn") {
      turn.vy += (-70 * turn.yaw - 9 * turn.vy) * dt;
      turn.vt += (-70 * turn.tilt - 11 * turn.vt) * dt;
      turn.yaw += turn.vy * dt;
      turn.tilt += turn.vt * dt;
    }
    tiltQ.setFromAxisAngle(X, -(pose.tilt + turn.tilt));
    yawQ.setFromAxisAngle(Z, pose.yaw + turn.yaw);
    board.quaternion.multiplyQuaternions(tiltQ, yawQ);

    // Press and hold gathers cubes in a ball under the finger
    const p = onBoard(pointer.x, pointer.y);
    if (drag && drag.act === "" && front !== "year" && !reduced && now - drag.t0 > 260) {
      drag.act = "hold";
      picked = -1;
      events.onPick(null);
    }
    const holding = drag?.act === "hold";
    const grab = holding ? Math.min(1, (now - drag!.t0 - 200) / 1000) * width * 0.6 : 0;
    let balls = 0;
    for (let i = 0; i < count; i++) balls += held[i];
    const ballR = F.unit * 0.6 * Math.cbrt(Math.max(8, balls));

    for (const w of waves) w.r += dt * (small ? 420 : 900);
    while (waves.length && waves[0].r > width * 1.2) waves.shift();

    const shut = pulse(now, shutterAt, 620);
    const iris = 1 - shut * 0.58;
    const split = pulse(now, splitAt, 520);
    const reach = Math.max(80, width * 0.16);
    const hop = Math.min(42, height * 0.1);
    const radius = Math.max(40, F.unit * (front === "name" ? 5.5 : 4));
    const avoid = pointer.on && !reduced && !holding && front !== "year" && drag?.act !== "turn";
    const t = now / 1000;
    let busy = !reduced;

    for (let i = 0; i < count; i++) {
      const f = formation(MODES[slot[i]]);
      const i3 = i * 3;
      let tx = f.x[i];
      let ty = f.y[i];
      let tz = f.z[i];

      if (!reduced) {
        if (now < born[i]) {
          M.makeScale(0, 0, 0);
          mesh.setMatrixAt(i, M);
          continue;
        }
        let k = 105 * vary[i];
        if (holding && !held[i] && Math.hypot(px[i] - p.x, py[i] - p.y) < grab) held[i] = 1;
        if (held[i]) {
          // Evenly spread over a slowly turning ball
          const h = 1 - (2 * (i + 0.5)) / count;
          const around = i * 2.39996 + t * 1.6;
          const ring = Math.sqrt(1 - h * h);
          const r = ballR * (0.45 + 0.55 * Math.cbrt(jitter[i]));
          tx = p.x + Math.cos(around) * ring * r;
          ty = p.y + Math.sin(around) * ring * r;
          tz = ballR + F.unit * 2 + h * r;
          k = 70 * vary[i];
        } else if (avoid) {
          const dx = f.x[i] - p.x;
          const dy = f.y[i] - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < radius) {
            const push = (1 - d / radius) ** 2;
            tx += (dx / d) * push * radius * 0.42;
            ty += (dy / d) * push * radius * 0.42;
            tz += push * F.unit * 3;
          }
        }
        const goal = i === picked ? 1 : front === "year" && items[i].day === hot ? 0.42 : 0;
        lift[i] += (goal - lift[i]) * (1 - Math.exp(-dt * 14));
        tz += lift[i] * f.unit * (f.size < f.unit * 0.5 ? 2 : 3.2);

        for (const w of waves) {
          const d = Math.hypot(f.x[i] - w.x, f.y[i] - w.y);
          if (d < w.r && d >= w.r - dt * (small ? 420 : 900)) vz[i] += f.unit * 26 * Math.max(0.15, 1 - d / (width * 0.75));
        }

        const dx = tx - px[i];
        const dy = ty - py[i];
        const far = Math.hypot(dx, dy);
        const pull = far > reach ? reach / far : 1;
        const damp = 2 * 0.84 * Math.sqrt(k);
        vx[i] += (k * dx * pull - damp * vx[i]) * dt;
        vy[i] += (k * dy * pull - damp * vy[i]) * dt;
        const arc = held[i] ? 0 : Math.min(hop, Math.max(0, far - f.unit) * 0.16);
        vz[i] += (150 * (tz + arc - pz[i]) - 11.5 * vz[i]) * dt;
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        pz[i] += vz[i] * dt;
        // Landing: a cube bounces off its place, never through it
        const ground = far < f.unit * 1.4 && !held[i] ? Math.min(tz, f.z[i]) : f.size / 2;
        if (pz[i] < ground) {
          pz[i] = ground;
          if (vz[i] < 0) vz[i] *= -0.34;
        }

        const target = f.a[i] + Math.round((ang[i] - f.a[i]) / HALF_PI) * HALF_PI;
        ang[i] += (target - ang[i]) * (1 - Math.exp(-dt * 8));
        vt[i] += (-58 * tum[i] - 13 * vt[i]) * dt;
        tum[i] += vt[i] * dt;
        size[i] += (f.size - size[i]) * (1 - Math.exp(-dt * 9));
        deep[i] += (f.depth - deep[i]) * (1 - Math.exp(-dt * 9));
        // Cubes pressed together all show, the hidden ones fade back in at their place
        seen[i] += ((held[i] ? 1 : f.show[i]) - seen[i]) * (1 - Math.exp(-dt * (held[i] ? 20 : far < f.unit ? 14 : 3)));
      }

      let [rx, ry, rz] = [px[i], py[i], pz[i]];
      if (!reduced) {
        if (shut && slot[i] === 3 && f.layout.travel) {
          // The blades slide in and the lens narrows with them, like a pupil
          if (items[i].finn) {
            rx = f.ox + (rx - f.ox) * iris;
            ry = f.oy + (ry - f.oy) * iris;
          } else {
            rx += f.layout.travel[i].x * f.unit * (1 - iris);
            ry += f.layout.travel[i].y * f.unit * (1 - iris);
          }
        }
        if (split && slot[i] === 0 && f.layout.half) ry += f.layout.half[i] * f.unit * 1.7 * split;
      }

      const glassy = shut && slot[i] === 3 && items[i].finn ? iris : 1;
      const [s1, c1] = [Math.sin(ang[i] / 2), Math.cos(ang[i] / 2)];
      const [s2, c2] = [Math.sin(tum[i] / 2), Math.cos(tum[i] / 2)];
      if (axis[i]) Q.set(-s1 * s2, c1 * s2, s1 * c2, c1 * c2);
      else Q.set(c1 * s2, s1 * s2, s1 * c2, c1 * c2);
      const edge = size[i] * glassy * (1 + (i === picked ? lift[i] * 0.45 : 0)) * (seen[i] < 0.02 ? 0 : seen[i]);
      // In a ball every cube is a cube again
      M.compose(V.set(rx, ry, rz), Q, S.set(edge, edge, edge * (held[i] ? 1 : deep[i])));
      mesh.setMatrixAt(i, M);
      V.applyQuaternion(board.quaternion);
      screen[i3] = V.x;
      screen[i3 + 1] = V.y;
      screen[i3 + 2] = V.z;

      const blendC = reduced ? 1 : 1 - Math.exp(-dt * 7);
      for (let c = 0; c < 3; c++) rgb[i3 + c] += (f.rgb[i3 + c] - rgb[i3 + c]) * blendC;
      mesh.setColorAt(i, C.setRGB(rgb[i3], rgb[i3 + 1], rgb[i3 + 2]));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Year: the days pop up in the same wave as the cubes
    const yi = MODES.indexOf("year");
    const wanted = lo === yi ? 1 - blendF : hi === yi ? blendF : 0;
    const shown = wanted > 0 || tile[0] > 0.01 || tile[days.length - 1] > 0.01;
    tiles.visible = labels.visible = shown;
    if (shown) {
      const Y = formation("year");
      for (let d = 0; d < TILES; d++) {
        const at = lo === yi ? 1 - d / days.length : d / days.length;
        const on = d < days.length && wanted > at * 0.9 + 0.02 ? 1 : 0;
        tile[d] += (on - tile[d]) * (reduced ? 1 : 1 - Math.exp(-dt * 12));
        V.set(Math.floor(d / 7) * Y.unit + Y.ox, -(d % 7) * Y.unit + Y.oy, 0);
        M.compose(V, Q.identity(), S.set(Y.unit * 0.9 * tile[d], Y.unit * 0.9 * tile[d], Math.max(0.01, Y.unit * 0.16 * tile[d])));
        tiles.setMatrixAt(d, M);
        tiles.setColorAt(d, d === hot && front === "year" ? HOT : TILE);
      }
      tiles.instanceMatrix.needsUpdate = true;
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      for (const l of labels.children) ((l as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = clamp(tile[(days.length / 2) | 0] * 1.2 - 0.2, 0, 1);
    }

    renderer.render(scene, camera);
    if (reduced) busy = Math.abs(pose.tilt - (A.tilt + (B.tilt - A.tilt) * s)) > 0.001;
    if (busy && active) wake();
    else last = 0;
  }

  function wake() {
    if (!raf && active) raf = requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */

  const local = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: r.height / 2 - (e.clientY - r.top) };
  };

  /** The day under the finger: a stack if there is one, otherwise the tile. */
  function dayAt(x: number, y: number) {
    const f = formation("year");
    let found = -1;
    let depth = -Infinity;
    days.forEach((d, i) => {
      if (!d.total) return;
      const bx = Math.floor(i / 7) * f.unit + f.ox;
      const by = -(i % 7) * f.unit + f.oy;
      const a = V.set(bx, by, 0).applyQuaternion(board.quaternion).clone();
      const b = V.set(bx, by, Math.ceil(d.total / 9) * f.level * f.unit).applyQuaternion(board.quaternion);
      const len = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
      const k = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len, 0, 1);
      if (Math.hypot(a.x + (b.x - a.x) * k - x, a.y + (b.y - a.y) * k - y) < f.unit * 0.55 && a.z > depth) [found, depth] = [i, a.z];
    });
    if (found >= 0) return found;
    const p = onBoard(x, y);
    const col = Math.round((p.x - f.ox) / f.unit);
    const row = Math.round(-(p.y - f.oy) / f.unit);
    const d = col * 7 + row;
    return col >= 0 && row >= 0 && row < 7 && d < days.length ? d : -1;
  }
  function point(x: number, y: number) {
    const d = dayAt(x, y);
    if (d === hot) return;
    hot = d;
    events.onDay(d < 0 ? null : d);
  }

  function cubeAt(x: number, y: number) {
    let best = -1;
    let depth = -Infinity;
    const r = Math.max(11, formation(front).unit * 0.75);
    for (let i = 0; i < count; i++)
      if (seen[i] > 0.5 && screen[i * 3 + 2] > depth && Math.hypot(screen[i * 3] - x, screen[i * 3 + 1] - y) < r) [best, depth] = [i, screen[i * 3 + 2]];
    return best;
  }

  function tap(x: number, y: number) {
    if (front === "year") return point(x, y);
    const i = cubeAt(x, y);
    picked = i === picked ? -1 : i;
    if (i >= 0) {
      const f = formation(front);
      waves.push({ x: f.x[i], y: f.y[i], r: 0 });
      navigator.vibrate?.(8);
      if (front === "camera") shutterAt = performance.now();
      if (front === "name" && f.layout.half?.[i]) splitAt = performance.now();
    }
    if (picked < 0) events.onPick(null);
    else events.onPick({ date: items[i].date, repo: items[i].repo, x: screen[i * 3] + width / 2, y: height / 2 - screen[i * 3 + 1] });
  }

  function release() {
    if (drag?.act === "hold") {
      const p = onBoard(pointer.x, pointer.y);
      for (let i = 0; i < count; i++) {
        if (!held[i]) continue;
        held[i] = 0;
        const d = Math.hypot(px[i] - p.x, py[i] - p.y) || 1;
        vx[i] += ((px[i] - p.x) / d) * width * 0.9 * vary[i];
        vy[i] += ((py[i] - p.y) / d) * width * 0.9 * vary[i];
        vz[i] += 240 + jitter[i] * 260;
        tum[i] += HALF_PI * 2;
      }
      navigator.vibrate?.(14);
    }
    drag = null;
  }

  const listeners: [string, (e: PointerEvent) => void][] = [
    [
      "pointerdown",
      (e) => {
        const p = local(e);
        Object.assign(pointer, { ...p, on: true });
        const now = performance.now();
        drag = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: now, t: now, act: "", vy: 0, vt: 0 };
        if (front === "year" && e.pointerType !== "mouse") {
          drag.act = "scrub";
          point(p.x, p.y);
        }
        wake();
      },
    ],
    [
      "pointermove",
      (e) => {
        const p = local(e);
        pointer.x = p.x;
        pointer.y = p.y;
        if (e.pointerType === "mouse") pointer.on = true;
        if (drag?.id === e.pointerId) {
          const dx = e.clientX - drag.x0;
          const dy = e.clientY - drag.y0;
          if (drag.act === "scrub") point(p.x, p.y);
          else if (!drag.act && !reduced && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
            drag.act = "turn";
            stage.setPointerCapture(e.pointerId);
            picked = hot = -1;
            events.onPick(null);
            events.onDay(null);
          }
          if (drag.act === "turn") {
            const now = performance.now();
            const step = Math.max(4, now - drag.t) / 1000;
            const yaw = (e.clientX - drag.x) * (small ? 0.007 : 0.0042);
            const tilt = drag.type === "mouse" ? (drag.y - e.clientY) * 0.003 : 0;
            turn.yaw = clamp(turn.yaw + yaw, -2.6, 2.6);
            turn.tilt = clamp(turn.tilt + tilt, -0.5, 0.6);
            drag.vy = drag.vy * 0.5 + (yaw / step) * 0.5;
            drag.vt = drag.vt * 0.5 + (tilt / step) * 0.5;
            drag.t = now;
          }
          drag.x = e.clientX;
          drag.y = e.clientY;
        } else if (front === "year" && e.pointerType === "mouse") point(p.x, p.y);
        wake();
      },
    ],
    [
      "pointerup",
      (e) => {
        if (drag?.id !== e.pointerId) return;
        const p = local(e);
        if (drag.act === "turn") {
          const still = performance.now() - drag.t > 60;
          turn.vy = still ? 0 : clamp(drag.vy, -14, 14);
          turn.vt = still ? 0 : clamp(drag.vt, -8, 8);
        } else if (drag.act === "" && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) tap(p.x, p.y);
        release();
        if (e.pointerType !== "mouse") pointer.on = false;
        wake();
      },
    ],
    [
      "pointercancel",
      () => {
        release();
        pointer.on = false;
        wake();
      },
    ],
    [
      "pointerleave",
      (e) => {
        if (e.pointerType !== "mouse" || drag) return;
        pointer.on = false;
        if (front === "year") {
          hot = -1;
          events.onDay(null);
        }
      },
    ],
  ];
  listeners.forEach(([type, fn]) => stage.addEventListener(type, fn as EventListener));
  const noMenu = (e: Event) => e.preventDefault();
  stage.addEventListener("contextmenu", noMenu);

  /* ---------- size and data ---------- */

  /** Cubes i and up fall onto the board, oldest first. */
  function rain(from: number, delay: number) {
    const f = formation(front);
    const now = performance.now();
    for (let i = from; i < count; i++) {
      slot[i] = MODES.indexOf(front);
      const own = f.nx[i];
      born[i] = now + delay + (from ? (i - from) * 90 : own * 850 + jitter[i] * 160);
      px[i] = f.x[i] + (jitter[i] - 0.5) * f.unit * 5;
      py[i] = f.y[i] + (vary[i] - 1) * f.unit * 12;
      pz[i] = f.z[i] + Math.min(BLEED + height * 0.5, 320);
      vx[i] = vy[i] = 0;
      vz[i] = -220;
      ang[i] = f.a[i];
      size[i] = f.size;
      deep[i] = f.depth;
      seen[i] = f.show[i];
      tum[i] = HALF_PI * 2 * (jitter[i] > 0.5 ? 1 : -1);
      axis[i] = vary[i] > 1 ? 1 : 0;
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = f.rgb[i * 3 + c];
    }
    if (reduced) settle();
  }

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const fresh = width === 1;
    width = w;
    height = h;
    formations = {};
    starts.key = "";
    const cw = document.documentElement.clientWidth;
    const ch = h + BLEED * 2;
    renderer.setSize(cw, ch);
    Object.assign(camera, { left: -cw / 2, right: cw / 2, top: ch / 2, bottom: -ch / 2 });
    camera.updateProjectionMatrix();
    const reachX = w * 0.62 + 60;
    Object.assign(sun.shadow.camera, { left: -reachX, right: reachX, top: h * 0.75 + 80, bottom: -h * 0.75 - 80, near: 200, far: 4200 });
    sun.shadow.camera.updateProjectionMatrix();
    floor.scale.set(cw * 2.4, h * 6, 1);
    if (fresh) {
      const f = formation("name");
      Object.assign(pose, { tilt: f.tilt, yaw: f.yaw });
      rain(0, 150);
      splitAt = performance.now() + 2300;
    } else settle();
    prepare();
    wake();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  return {
    blend,
    /** New contributions from GitHub drop onto the pile. */
    setDays(next: Day[]) {
      if (next.length === days.length && next.every((d, i) => d.date === days[i].date && d.total === days[i].total && d.finn === days[i].finn)) return;
      const before = count;
      days = next;
      items = toItems(next, names).slice(-MAX);
      count = items.length;
      formations = {};
      starts.key = "";
      hot = picked = -1;
      if (count > before) rain(before, 500);
      prepare();
      for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) if (reduced) rgb[i * 3 + c] = formation(front).rgb[i * 3 + c];
      wake();
    },
    setActive(on: boolean) {
      active = on;
      if (on) wake();
      else {
        cancelAnimationFrame(raf);
        raf = last = 0;
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.clearTimeout(ahead);
      observer.disconnect();
      listeners.forEach(([type, fn]) => stage.removeEventListener(type, fn as EventListener));
      stage.removeEventListener("contextmenu", noMenu);
      clearLabels();
      for (const m of [mesh, tiles, floor]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      sun.shadow.map?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
