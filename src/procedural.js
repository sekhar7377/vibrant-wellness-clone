// Original procedural geometry for the body figures and organs.
// Every shape is built at runtime from signed distance functions and meshed with
// three.js MarchingCubes, so the demo ships no third-party 3D model files.
import { BufferGeometry, BufferAttribute, MeshBasicMaterial } from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

/* ---------- SDF helpers ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;

function smin(a, b, k) {
  const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}
function smax(a, b, k) { return -smin(-a, -b, k); }

function sphere(px, py, pz, c, r) {
  const dx = px - c[0], dy = py - c[1], dz = pz - c[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}
// Approximate ellipsoid distance (good enough near the surface).
function ellipsoid(px, py, pz, c, r) {
  const x = (px - c[0]) / r[0], y = (py - c[1]) / r[1], z = (pz - c[2]) / r[2];
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const x2 = x / r[0], y2 = y / r[1], z2 = z / r[2];
  const k1 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2);
  return k1 === 0 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
}
// Capsule whose radius tapers from ra (at a) to rb (at b).
function cone(px, py, pz, a, b, ra, rb) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - mix(ra, rb, h);
}

/* ---------- meshing ---------- */
const TMP_MAT = new MeshBasicMaterial();
// Samples sdf over a box (center c, half extents h) and returns a compact geometry in world units.
export function meshSDF(sdf, c, h, res = 96, maxPoly = 120000) {
  const mc = new MarchingCubes(res, TMP_MAT, false, false, maxPoly);
  mc.isolation = 0;
  mc.reset();
  const half = mc.halfsize;
  const field = mc.field;
  const wx = new Float32Array(res), wy = new Float32Array(res), wz = new Float32Array(res);
  for (let i = 0; i < res; i++) {
    wx[i] = c[0] + ((i - half) / half) * h[0];
    wy[i] = c[1] + ((i - half) / half) * h[1];
    wz[i] = c[2] + ((i - half) / half) * h[2];
  }
  // Coarse pass: points far from the surface take the coarse value, only the shell is sampled exactly.
  const S = 4, cr = Math.ceil(res / S) + 1;
  const coarse = new Float32Array(cr * cr * cr);
  for (let z = 0; z < cr; z++) for (let y = 0; y < cr; y++) for (let x = 0; x < cr; x++) {
    const ix = Math.min(res - 1, x * S), iy = Math.min(res - 1, y * S), iz = Math.min(res - 1, z * S);
    coarse[(z * cr + y) * cr + x] = sdf(wx[ix], wy[iy], wz[iz]);
  }
  const cell = (2 / res) * S;
  const margin = 0.6 * cell * Math.hypot(h[0], h[1], h[2]) + 0.01;
  for (let z = 0; z < res; z++) {
    const cz = Math.min(cr - 1, Math.round(z / S));
    for (let y = 0; y < res; y++) {
      const cy = Math.min(cr - 1, Math.round(y / S));
      const row = z * res * res + y * res;
      for (let x = 0; x < res; x++) {
        const cv = coarse[(cz * cr + cy) * cr + Math.min(cr - 1, Math.round(x / S))];
        field[row + x] = Math.abs(cv) > margin ? -cv : -sdf(wx[x], wy[y], wz[z]);
      }
    }
  }
  mc.update();
  const n = mc.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const sp = mc.positionArray, sn = mc.normalArray;
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    pos[j] = c[0] + sp[j] * h[0];
    pos[j + 1] = c[1] + sp[j + 1] * h[1];
    pos[j + 2] = c[2] + sp[j + 2] * h[2];
    let nx = sn[j] / h[0], ny = sn[j + 1] / h[1], nz = sn[j + 2] / h[2];
    const l = Math.hypot(nx, ny, nz) || 1;
    nor[j] = nx / l; nor[j + 1] = ny / l; nor[j + 2] = nz / l;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  mc.geometry.dispose();
  return g;
}

/* ---------- body ---------- */
// Torso is a vertical sweep of ellipses whose width and depth follow a smooth profile.
// Proportions in scene units: feet near y=0.25, top of head near y=4.65.
const BODY = {
  female: {
    // [y, half width, half depth]
    torso: [[2.42, 0.2, 0.15], [2.62, 0.37, 0.21], [2.82, 0.35, 0.19], [3.05, 0.245, 0.15], [3.28, 0.27, 0.16], [3.5, 0.31, 0.18], [3.72, 0.33, 0.17], [3.9, 0.3, 0.14], [4.0, 0.1, 0.08]],
    shoulder: 0.39, neck: 0.07, arm: 0.07, fore: 0.056, thigh: 0.18, calf: 0.1, bust: 0.105
  },
  male: {
    torso: [[2.42, 0.2, 0.15], [2.62, 0.31, 0.19], [2.82, 0.3, 0.18], [3.05, 0.29, 0.17], [3.28, 0.31, 0.18], [3.5, 0.36, 0.2], [3.72, 0.4, 0.19], [3.9, 0.37, 0.15], [4.0, 0.12, 0.09]],
    shoulder: 0.46, neck: 0.088, arm: 0.088, fore: 0.068, thigh: 0.185, calf: 0.108, bust: 0
  }
};

function profileAt(T, y) {
  if (y <= T[0][0]) return T[0];
  for (let i = 1; i < T.length; i++) {
    if (y <= T[i][0]) {
      const a = T[i - 1], b = T[i];
      let t = (y - a[0]) / (b[0] - a[0]);
      t = t * t * (3 - 2 * t);
      return [y, mix(a[1], b[1], t), mix(a[2], b[2], t)];
    }
  }
  return T[T.length - 1];
}

function torso(T, x, y, z) {
  const p = profileAt(T, y);
  const w = p[1], dp = p[2];
  const k = Math.sqrt((x / w) ** 2 + (z / dp) ** 2);
  let d = (k - 1) * Math.min(w, dp);
  d = smax(d, T[0][0] + 0.06 - y, 0.12); // round the bottom
  d = smax(d, y - T[T.length - 1][0], 0.08); // close the top
  return d;
}

export function bodySDF(sex) {
  const P = BODY[sex] || BODY.female;
  const sh = P.shoulder;
  return (x, y, z) => {
    const ax = Math.abs(x); // mirror left and right
    let d = ellipsoid(x, y, z, [0, 4.42, 0.02], [0.175, 0.235, 0.205]);
    d = smin(d, ellipsoid(x, y, z, [0, 4.27, 0.08], [0.11, 0.1, 0.1]), 0.07); // jaw
    d = smin(d, cone(x, y, z, [0, 3.92, -0.01], [0, 4.25, 0.0], P.neck + 0.02, P.neck), 0.06);
    d = smin(d, torso(P.torso, x, y, z), 0.05);
    d = smin(d, cone(ax, y, z, [0.05, 3.86, -0.02], [sh, 3.83, -0.02], 0.11, 0.09), 0.1); // shoulders
    if (P.bust) d = smin(d, sphere(ax, y, z, [0.135, 3.5, 0.1], P.bust), 0.09);
    // arms
    d = smin(d, cone(ax, y, z, [sh + 0.02, 3.82, -0.02], [sh + 0.12, 3.12, -0.01], P.arm + 0.012, P.arm * 0.86), 0.06);
    d = smin(d, cone(ax, y, z, [sh + 0.12, 3.12, -0.01], [sh + 0.19, 2.48, 0.06], P.fore, P.fore * 0.72), 0.04);
    d = smin(d, ellipsoid(ax, y, z, [sh + 0.205, 2.33, 0.07], [0.045, 0.1, 0.06]), 0.04); // hands
    // legs
    d = smin(d, cone(ax, y, z, [0.15, 2.58, 0], [0.16, 1.38, 0.02], P.thigh, P.thigh * 0.6), 0.1);
    d = smin(d, cone(ax, y, z, [0.16, 1.38, 0.02], [0.165, 0.36, -0.02], P.calf, P.calf * 0.6), 0.05);
    d = smin(d, ellipsoid(ax, y, z, [0.165, 0.3, 0.06], [0.055, 0.06, 0.13]), 0.05); // feet
    return d;
  };
}

export function buildBody(sex, res = 132) {
  return meshSDF(bodySDF(sex), [0, 2.47, 0], [1.0, 2.33, 0.36], res, 260000);
}

/* ---------- organs (each centred on the origin, roughly 0.25 units across) ---------- */
const ORGANS = {
  heart: (x, y, z) => {
    let d = sphere(x, y, z, [-0.06, 0.05, 0], 0.11);
    d = smin(d, sphere(x, y, z, [0.07, 0.06, 0], 0.1), 0.06);
    d = smin(d, cone(x, y, z, [0, 0.04, 0], [0.04, -0.17, 0.02], 0.12, 0.015), 0.07);
    d = smin(d, cone(x, y, z, [-0.02, 0.1, -0.02], [-0.04, 0.24, -0.03], 0.04, 0.035), 0.03); // aorta
    d = smin(d, cone(x, y, z, [-0.04, 0.22, -0.03], [0.07, 0.25, -0.03], 0.035, 0.03), 0.03);
    return d;
  },
  liver: (x, y, z) => {
    let d = ellipsoid(x, y, z, [-0.02, 0, 0], [0.2, 0.1, 0.11]);
    d = smin(d, ellipsoid(x, y, z, [-0.1, -0.02, 0.01], [0.11, 0.12, 0.1]), 0.06);
    d = smax(d, y - 0.08 - x * 0.2, 0.05); // flatter top edge
    return d;
  },
  kidneys: (x, y, z) => {
    const ax = Math.abs(x);
    let d = ellipsoid(ax, y, z, [0.15, 0, 0], [0.065, 0.12, 0.055]);
    d = smax(d, -sphere(ax, y, z, [0.08, 0, 0], 0.045), 0.03); // bean notch
    d = smin(d, cone(ax, y, z, [0.1, -0.02, 0], [0.06, -0.2, 0.02], 0.016, 0.012), 0.02); // ureters
    return d;
  },
  thyroid: (x, y, z) => {
    const ax = Math.abs(x);
    let d = ellipsoid(ax, y, z, [0.065, 0, 0], [0.05, 0.1, 0.04]);
    d = smin(d, cone(x, y, z, [-0.05, -0.03, 0.02], [0.05, -0.03, 0.02], 0.025, 0.025), 0.03);
    return d;
  },
  pancreas: (x, y, z) => {
    let d = cone(x, y, z, [-0.17, -0.02, 0], [0.16, 0.05, -0.02], 0.065, 0.03);
    d = smin(d, ellipsoid(x, y, z, [-0.16, -0.05, 0.01], [0.07, 0.07, 0.05]), 0.05);
    return d;
  },
  blood: (x, y, z) => {
    // a small cluster of red blood cells (biconcave discs)
    const cells = [[0, 0, 0, 0.3, 0.4], [0.12, 0.1, -0.03, -0.5, 0.9], [-0.11, 0.07, 0.03, 0.9, -0.3], [0.03, -0.12, 0.02, 1.2, 0.2]];
    let d = 1e9;
    for (const [cx, cy, cz, rx, ry] of cells) {
      let px = x - cx, py = y - cy, pz = z - cz;
      const c1 = Math.cos(rx), s1 = Math.sin(rx);
      [py, pz] = [py * c1 - pz * s1, py * s1 + pz * c1];
      const c2 = Math.cos(ry), s2 = Math.sin(ry);
      [px, pz] = [px * c2 + pz * s2, -px * s2 + pz * c2];
      const r = Math.hypot(px, py);
      const thick = 0.022 + 0.018 * Math.min(1, (r / 0.075) ** 2); // thinner centre
      const disc = Math.max(r - 0.08, Math.abs(pz) - thick);
      d = Math.min(d, smin(disc, 1e9, 0.01));
    }
    return d - 0.004;
  }
};

export function buildOrgan(name, res = 64) {
  const sdf = ORGANS[name];
  if (!sdf) return null;
  return meshSDF(sdf, [0, 0, 0], [0.3, 0.3, 0.3], res, 60000);
}
