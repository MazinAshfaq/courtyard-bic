import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const colors = [
  "#ff6849",
  "#ffcc40",
  "#26d4ac",
  "#45a6ff",
  "#a17aff",
  "#ff80b0",
];
const skin = [
  0xc57a48, 0x844327, 0xffb477, 0x9d5533, 0xe3965d, 0x79412d, 0xffbb88,
  0xb86542,
];
const hairs = [
  0x321e2a, 0x241925, 0x643327, 0x241823, 0x392759, 0x243252, 0x7b2e55,
  0x194b50,
];
const PI = Math.PI,
  tau = PI * 2;
export const group = (par, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  par?.add(g);
  g.position.set(x, y, z);
  return g;
};
const mats = new Map(),
  geos = new Map();
function geo(key, fn) {
  if (!geos.has(key)) geos.set(key, fn());
  return geos.get(key);
}
function material(c) {
  if (c?.isMaterial) return c;
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.88 }));
  return mats.get(c);
}
function flat(c) {
  const k = "f" + c;
  if (!mats.has(k)) mats.set(k, new T.MeshBasicMaterial({ color: c }));
  return mats.get(k);
}
function mesh(g, shape, c, x, y, z) {
  const a = new T.Mesh(shape, material(c));
  a.position.set(x, y, z);
  g.add(a);
  return a;
}
function ball(g, c, x, y, z, a, b = a, d = a, m = 20) {
  const s = mesh(
    g,
    geo("s" + m, () => new T.SphereGeometry(1, m, Math.max(6, (m * 0.66) | 0))),
    c,
    x,
    y,
    z,
  );
  s.scale.set(a, b, d);
  return s;
}
function box(g, c, x, y, z, w, h, d, r = 0) {
  const o = mesh(
    g,
    r
      ? geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
      : geo("box", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  );
  if (!r) o.scale.set(w, h, d);
  return o;
}
function cyl(g, c, x, y, z, top, bot, h, n = 16) {
  return mesh(
    g,
    geo(
      "c" + [top, bot, h, n].join(),
      () => new T.CylinderGeometry(top, bot, h, n),
    ),
    c,
    x,
    y,
    z,
  );
}
function rod(g, c, a, b, r, n = 8) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a)),
    o = cyl(g, c, ...a, r, r, v.length(), n);
  o.position.addScaledVector(v, 0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return o;
}
function arc(g, c, x, y, z, r, t, length = tau, n = 32) {
  return mesh(
    g,
    geo(
      "t" + [r, t, length, n].join(),
      () => new T.TorusGeometry(r, t, 6, n, length),
    ),
    c,
    x,
    y,
    z,
  );
}
// Batch stationary parts into a single draw call per shading model.
export function bake(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    all = [[], []],
    keep = [];
  g.traverse((m) => {
    if (!m.isMesh) return;
    if (m.material.map || m.material.transparent) {
      keep.push(m);
      return;
    }
    const a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const rgb = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) m.material.color.toArray(rgb, i);
    a.setAttribute("color", new T.BufferAttribute(rgb, 3));
    all[m.material.isMeshBasicMaterial ? 1 : 0].push(a);
  });
  for (const m of keep) g.attach(m);
  for (const m of [...g.children]) if (!keep.includes(m)) g.remove(m);
  all.forEach((arr, i) => {
    if (arr.length) {
      const m = new T.Mesh(mergeGeometries(arr), i ? basic : shaded);
      m.userData.baked = true;
      g.add(m);
    }
  });
  return g;
}
const shaded = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
  }),
  basic = new T.MeshBasicMaterial({ vertexColors: true });
export function disposeModel(g) {
  g.traverse((o) => {
    if (o.userData.baked) o.geometry.dispose();
  });
  g.removeFromParent();
}
export function light(scene) {
  scene.add(new T.HemisphereLight(0xfff4fa, 0xffbfdf, 1.63));
  const sun = new T.DirectionalLight(0xffead2, 2.18);
  sun.position.set(-6, 9, 6);
  scene.add(sun);
  const glow = new T.DirectionalLight(0xffb16b, 3.2);
  glow.position.set(-4, 5, -8);
  scene.add(glow);
  const fill = new T.DirectionalLight(0xb5ceff, 0.62);
  fill.position.set(6, 2, 4);
  scene.add(fill);
}
function paint(w, h, fn) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  fn(cv.getContext("2d"), w, h);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const ink = 0x211627,
  white = 0xfffaee;
export function person(scene, a, c) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 1.83, 0),
    shirt = colors[c],
    tone = skin[a],
    hair = hairs[a],
    scarf = a >= 4;
  const limbs = [],
    jersey = group(body);
  cyl(jersey, shirt, 0, 1, 0, 0.35, scarf ? 0.44 : 0.37, 0.79, 24);
  ball(jersey, shirt, 0, 1.32, 0, 0.395, 0.16, 0.37);
  cyl(jersey, white, 0, 0.705, 0, 0.383, 0.388, 0.051, 24);
  if (!scarf) cyl(jersey, white, 0, 1.435, 0, 0.193, 0.228, 0.06);
  for (const i of [-1, 1]) {
    const leg = group(root, i * 0.202, 0.74, 0),
      arm = group(body, i * 0.407, 1.31, 0);
    box(leg, 0x262443, 0, -0.281, 0, 0.347, 0.67, 0.36, 0.13);
    box(leg, white, 0, -0.585, 0.056, 0.37, 0.26, 0.522, 0.122);
    box(leg, shirt, 0, -0.625, 0.06, 0.383, 0.07, 0.51, 0.031);
    box(leg, white, 0, -0.681, 0.06, 0.378, 0.07, 0.523, 0.034);
    ball(arm, shirt, 0, -0.117, 0, 0.171, 0.237, 0.184);
    cyl(arm, scarf ? shirt : tone, 0, -0.345, 0, 0.141, 0.123, 0.37);
    cyl(arm, white, 0, -0.242, 0, 0.159, 0.159, 0.062);
    ball(arm, tone, 0, -0.55, 0.01, 0.149, 0.174, 0.156);
    limbs.push(bake(leg), bake(arm));
  }
  // Jersey patch
  ball(jersey, white, 0, 1.065, 0.351, 0.153, 0.158, 0.024);
  const patch = arc(jersey, shirt, 0, 1.065, 0.382, 0.083, 0.027, PI * 1.41);
  patch.rotation.z = 0.2;
  ball(jersey, shirt, 0.05, 1.097, 0.382, 0.032);
  bake(jersey);
  const face = group(head, 0, 0.14, 0);
  ball(face, tone, 0, 0, 0.03, 0.685, 0.668, 0.647, 32);
  if (!scarf) {
    for (const i of [-1, 1])
      ball(face, tone, 0.673 * i, -0.047, 0.004, 0.12, 0.164, 0.11);
    ball(face, hair, 0, 0.29, -0.085, 0.727, 0.528, 0.68, 28);
    if (a === 0 || a === 2) {
      for (let i = -2; i <= 2; i++) {
        const tuft = ball(
          face,
          hair,
          i * 0.244,
          0.525 - 0.038 * i * i,
          0.378 - 0.052 * i * i,
          0.254,
          0.275,
          0.262,
        );
        tuft.rotation.z = -0.5;
      }
      const tuft = ball(
        face,
        hair,
        a === 0 ? -0.15 : 0.18,
        0.61,
        0.29,
        0.496,
        0.251,
        0.39,
      );
      tuft.rotation.z = a === 0 ? 0.29 : -0.3;
      if (a === 0)
        ball(face, hair, 0.32, 0.71, 0.22, 0.194, 0.265, 0.21).rotation.z =
          -0.67;
    } else if (a === 1) {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 13; i++)
          ball(
            face,
            hair,
            (0.62 - 0.17 * j) * Math.sin((i * tau) / 13),
            0.34 + 0.23 * j + 0.043 * Math.sin(i * 8),
            (0.51 - 0.15 * j) * Math.cos((i * tau) / 13),
            0.198,
            0.218,
            0.212,
            14,
          );
    } else {
      cyl(face, white, 0, 0.613, -0.025, 0.533, 0.68, 0.285, 32);
      cyl(face, shirt, 0, 0.54, -0.025, 0.65, 0.662, 0.04, 32);
    }
    for (let i of [-1, 1])
      ball(face, hair, i * 0.59, 0.261, 0.085, 0.119, 0.317, 0.31);
  } else {
    const cloth = group(face);
    ball(cloth, hair, 0, 0.047, -0.11, 0.795, 0.825, 0.69, 32);
    ball(cloth, hair, 0, -0.31, -0.38, 0.725, 0.675, 0.426);
    const edge = arc(cloth, hair, 0, -0.035, 0.376, 0.606, 0.113);
    edge.scale.set(1, 1.052, 1);
    for (let i of [-1, 1]) {
      ball(
        cloth,
        hair,
        i * 0.258,
        0.507,
        0.397,
        0.409,
        0.155,
        0.197,
      ).rotation.z = -i * 0.4;
      ball(
        cloth,
        hair,
        i * 0.275,
        -0.651,
        0.137,
        0.474,
        0.212,
        0.353,
      ).rotation.z = i * 0.43;
    }
    ball(cloth, hair, 0, -0.806, 0.146, 0.465, 0.278, 0.303);
    ball(cloth, 0xffcd42, 0.48, -0.568, 0.47, 0.062);
  }
  for (const i of [-1, 1]) {
    ball(face, ink, 0.237 * i, -0.014, 0.632, 0.066, 0.101, 0.04);
    ball(face, flat(white), 0.237 * i - 0.014, 0.025, 0.672, 0.018);
    ball(face, ink, 0.239 * i, 0.167, 0.614, 0.09, 0.023, 0.022).rotation.z =
      -i * 0.035;
    const cheek = ball(
      face,
      a === 1 || a === 5 ? 0xa94f41 : 0xf27d67,
      0.381 * i,
      -0.133,
      0.55,
      0.077,
      0.037,
      0.018,
    );
    cheek.rotation.y = i * 0.53;
  }
  ball(face, tone, 0, -0.085, 0.676, 0.05, 0.045, 0.04);
  const smile = arc(face, ink, 0, -0.128, 0.662, 0.124, 0.014, 1.83);
  smile.rotation.z = -PI / 2 - 0.915;
  smile.scale.y = 0.82;
  bake(face);
  return {
    root,
    head,
    animate(t, run, wave, shot = 0) {
      const st = Math.sin(t * 12) * run;
      body.position.y = 0.02 * Math.sin(2.7 * t) + 0.073 * Math.abs(st);
      head.rotation.z = 0.035 * Math.sin(t * 1.9);
      head.rotation.y = 0.062 * Math.sin(t * 1.25);
      limbs.forEach((v, i) => {
        const sign = i < 2 ? -1 : 1;
        v.rotation.x = (i % 2 ? -0.58 : 0.76) * st * sign;
        if (i % 2)
          v.rotation.z = sign * (0.21 + 0.025 * Math.sin(3 * t) + shot * 2.15);
      });
      if (wave) limbs[3].rotation.z = 2.29 + 0.34 * Math.sin(t * 12);
    },
  };
}
export function shadow(parent, size, alpha = 0.23) {
  const m = new T.MeshBasicMaterial({
    color: 0x26133f,
    transparent: true,
    opacity: alpha,
    depthWrite: false,
  });
  const o = mesh(
    parent,
    geo("disc", () => new T.CircleGeometry(1, 36)),
    m,
    0,
    0.025,
    0,
  );
  o.rotation.x = -PI / 2;
  o.scale.set(size, size * 0.7, 1);
  return o;
}
export function stage(scene) {
  const g = group(scene);
  cyl(g, 0x483582, 0, -0.145, 0, 1.46, 1.4, 0.22, 64);
  cyl(g, 0xaa95ff, 0, -0.05, 0, 1.42, 1.46, 0.12, 64);
  arc(g, flat(0xffe793), 0, -0.035, 0, 1.432, 0.026, tau, 64).rotation.x =
    PI / 2;
  shadow(g, 0.75);
  return g;
}
export function gameBall(scene, k) {
  const g = group(scene),
    r = 0.408;
  ball(g, k ? white : 0xff791d, 0, 0, 0, r, r, r, 32);
  if (k) {
    const ico = new T.IcosahedronGeometry(1, 0).attributes.position,
      seen = new Set();
    for (let i = 0; i < ico.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(ico, i),
        key = v.toArray().join();
      if (seen.has(key)) continue;
      seen.add(key);
      const o = cyl(g, 0x232039, 0, 0, 0, 0.129, 0.153, 0.031, 5);
      o.position.copy(v).multiplyScalar(0.397);
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v);
    }
  } else {
    for (const axis of ["x", "y", "z"])
      arc(g, 0x3f2131, 0, 0, 0, r, 0.013).rotation[axis] = PI / 2;
    for (const i of [-1, 1])
      arc(g, 0x422433, 0.29 * i, 0, 0, 0.287, 0.012).rotation.y = PI / 2;
  }
  return bake(g);
}
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function sky() {
  const cv = document.createElement("canvas"),
    ctx = cv.getContext("2d"),
    rand = rng(743);
  const w = (cv.width = Math.min(2500, innerWidth * 1.5)),
    h = (cv.height = Math.min(1600, innerHeight * 1.5));
  const grad = (a, b, colors) => {
    const g = ctx.createLinearGradient(0, a, 0, b);
    colors.forEach(([v, c]) => g.addColorStop(v, c));
    return g;
  };
  function ellipse(x, y, rx, ry, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fill();
  }
  ctx.fillStyle = grad(0, h, [
    [0, "#342677"],
    [0.18, "#8652b7"],
    [0.33, "#f77799"],
    [0.47, "#ffb265"],
    [0.56, "#ffdc91"],
    [1, "#db7795"],
  ]);
  ctx.fillRect(0, 0, w, h);
  const X = 0.174 * w,
    Y = 0.383 * h,
    R = Math.min(0.076 * h, w * 0.11),
    sun = ctx.createRadialGradient(X, Y, 0, X, Y, 4 * R);
  sun.addColorStop(0, "#fffb98");
  sun.addColorStop(0.35, "#ffbd49aa");
  sun.addColorStop(1, "#ff9a3800");
  ellipse(X, Y, 4 * R, 4 * R, sun);
  ellipse(
    X,
    Y,
    R,
    R,
    grad(Y - R, Y + R, [
      [0, "#fff9cd"],
      [1, "#ffe388"],
    ]),
  );
  for (let j = 0; j < 110; j++) {
    const x = rand() * w,
      y = rand() * h * 0.31,
      rad = rand() * 1.8;
    ellipse(x, y, rad, rad, "#fffc");
    if (j % 10 === 1) {
      ellipse(x, y, 1, 6, "#fffd");
      ellipse(x, y, 5, 1, "#fffd");
    }
  }
  for (let i = 0; i < 19; i++) {
    let x = rand() * w,
      y = (0.16 + 0.285 * rand()) * h,
      W = (0.035 + 0.09 * rand()) * w;
    if (x > 0.28 * w && x < 0.72 * w && y < 0.295 * h) continue;
    const c = grad(y - 0.035 * h, y + 0.01 * h, [
      [0, "#ffcc9d"],
      [0.32, "#ffab9f"],
      [1, "#ff91ae55"],
    ]);
    for (let j = -4; j <= 4; j++) {
      const H = (5 - Math.abs(j)) * 0.004 * h * (0.36 + rand());
      ellipse(x + j * 0.214 * W, y - H * 0.56, W * 0.29, H, c);
    }
    ellipse(x, y, W * 1.16, h * 0.004, "#ffb19699");
  }
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = ["#df7a91", "#b26391", "#805087"][j];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = -1; i <= 48; i++) {
      const x = i / 47;
      ctx.lineTo(
        x * w,
        h *
          (0.48 +
            j * 0.044 +
            0.028 * Math.sin(x * 17 + j * 4) +
            0.021 * Math.cos(x * 30 + j) +
            rand() * 0.027),
      );
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function courtTexture() {
  return paint(3072, 1792, (c, w, h) => {
    c.scale(w / 36, h / 21);
    c.translate(18, 10.5);
    const rect = (color, x, z, s, d) => {
      c.fillStyle = color;
      c.fillRect(x, z, s, d);
    };
    rect("#938781", -18, -11, 36, 22);
    for (let i = -18; i < 18; i++)
      for (let j = -11; j < 11; j++)
        rect(
          (i + j) % 2 ? "#ffffff09" : "#1309410c",
          i + 0.012,
          j + 0.012,
          0.976,
          0.976,
        );
    c.lineWidth = 0.106;
    c.strokeStyle = "#fff2d9";
    c.lineCap = "round";
    const circle = (x, z, r, s = 0, e = tau, f) => {
      c.beginPath();
      c.arc(x, z, r, s, e);
      if (f) {
        c.fillStyle = f;
        c.fill();
      } else c.stroke();
    };
    const line = (x, z, X, Z) => {
      c.beginPath();
      c.moveTo(x, z);
      c.lineTo(X, Z);
      c.stroke();
    };
    rect("#df604f", -16.7, -8.45, 16, 17.6);
    rect("#a04466", -15.9, -7.6, 14.4, 15.9);
    for (let j = 0; j < 40; j++)
      rect(
        j % 2 ? "#ffffff09" : "#10072f07",
        -15.9,
        -7.6 + j * 0.397,
        14.4,
        0.397,
      );
    circle(-8, -6.5, 6.36, 0, Math.PI, "#e77957");
    rect("#e77957", -14.36, -7.6, 12.72, 1.1);
    rect("#964c7c", -10.5, -7.6, 5, 5.8);
    c.strokeRect(-10.5, -7.6, 5, 5.8);
    circle(-8, -1.8, 1.83);
    circle(-8, -6.5, 6.36, 0, PI);
    line(-14.36, -6.5, -14.36, -7.6);
    line(-1.64, -6.5, -1.64, -7.6);
    circle(-8, 8.3, 2.55, PI, tau);
    c.strokeRect(-15.9, -7.6, 14.4, 15.9);
    rect("#198683", 0.7, -8.45, 16, 17.6);
    for (let j = 0; j < 8; j++)
      rect(j % 2 ? "#3cb690" : "#34a587", 1.5, -7.6 + j * 1.9875, 14.4, 1.9875);
    c.strokeRect(1.5, -7.6, 14.4, 15.9);
    c.strokeRect(3.5, -7.6, 9, 4.7);
    c.strokeRect(5, -7.6, 6, 2.1);
    circle(8, -2.9, 1.9, 0, PI);
    circle(8, -3.94, 0.12, 0, tau, "white");
    circle(8.7, 8.3, 2.55, PI, tau);
    for (const i of [-1, 1]) {
      c.fillStyle = "#ffffe16b";
      for (let j = -8; j < 10; j += 1.2)
        rect("#fff8d65c", i * 0.42 - 0.024, j, 0.048, 0.64);
    }
  });
}
function mosque(g, x, y, z, s) {
  const t = group(g, x, y, z);
  t.scale.setScalar(s);
  const wall = 0x935f90,
    dome = 0x453269,
    glow = flat(0xffd68c),
    trim = 0xdf8967;
  function cup(x, y, z, r) {
    cyl(t, wall, x, y, z, r * 0.98, r, r * 0.58);
    cyl(t, trim, x, y + 0.22 * r, z, 1.08 * r, 1.08 * r, r * 0.115);
    ball(t, dome, x, y + 0.3 * r, z, 1.06 * r, 1.02 * r, 1.06 * r, 20);
    cyl(t, dome, x, y + 1.18 * r, z, 0, 0.52 * r, r * 0.66);
    cyl(t, glow, x, y + 1.56 * r, z, r * 0.024, r * 0.034, r * 0.45);
    arc(
      t,
      glow,
      x,
      y + 1.9 * r,
      z,
      r * 0.139,
      r * 0.03,
      PI * 1.51,
      14,
    ).rotation.z = 1.58;
  }
  box(t, wall, 0, 1.7, 0, 10, 3.4, 4);
  box(t, trim, 0, 3.46, 0, 10.3, 0.22, 4.2);
  cup(0, 4, 0, 2.65);
  for (let i of [-1, 1]) cup(i * 3.78, 3.69, 0, 1.18);
  for (let i = -4; i <= 4; i++) {
    box(t, glow, i, 1.7, 2.01, 0.5, 1.55, 0.06);
    ball(t, glow, i, 2.44, 2.01, 0.25, 0.35, 0.04, 8);
  }
  for (let i of [-1, 1]) {
    const x = i * 5.44,
      h = i < 0 ? 8.2 : 9.7;
    cyl(t, wall, x, h / 2, 0, 0.42, 0.63, h, 10);
    cyl(t, trim, x, h * 0.68, 0, 0.78, 0.57, 0.36, 12);
    cyl(t, glow, x, h - 0.48, 0, 0.464, 0.465, 1);
    cyl(t, dome, x, h, 0, 0.72, 0.72, 0.23);
    cyl(t, dome, x, h + 0.93, 0, 0.02, 0.55, 1.83);
    ball(t, glow, x, h + 1.96, 0, 0.116);
  }
}
export function park(scene) {
  const g = group(scene),
    rand = rng(847),
    post = 0x342956,
    cream = 0xffecda,
    gold = flat(0xffdf77),
    lit = flat(0xfff7bd);
  const court = mesh(
    scene,
    new T.PlaneGeometry(36, 21),
    new T.MeshBasicMaterial({ map: courtTexture() }),
    0,
    0,
    0,
  );
  court.rotation.x = -PI / 2;
  court.scale.x = -1;
  box(g, 0x463d71, 0, -0.4, 0, 36.2, 0.76, 21.1);
  // Tall perimeter parapet and continuous distant ridge hide the sky below the arena.
  box(g, 0x40335d, 0, -0.39, -11.5, 60, 1.69, 2);
  box(g, 0x60436f, 0, -1.48, -19, 85, 3, 18);
  box(g, 0x845484, 0, -4.4, -34, 115, 8, 21);
  for (const x of [-30, 30]) box(g, 0x42315b, x, -1, 0, 24, 2, 26);
  // Distant neighborhood
  for (let i = -14; i < 15; i++) {
    const x = i * 3.3,
      z = -28 - rand() * 9,
      h = 1.1 + rand() * 3;
    box(g, 0x815583, x, h / 2 - 2, z, 3.24, h + 2, 5);
    for (let j = 0; j < 3; j++)
      for (let v = 0; v < 2; v++)
        if (rand() > 0.45)
          box(
            g,
            flat(0xffac73),
            x - 1 + j,
            h - 1.65 - v * 0.83,
            z + 2.52,
            0.35,
            0.48,
            0.06,
          );
  }
  mosque(g, 13.9, -0.66, -21, 1.11);
  // The BIC proposal puts turf on the left, a hard court in the
  // middle and the existing timber playground on the right.
  const cedar = 0xb7663f,
    wood = 0x824032,
    rail = 0xe3995d;
  function fence(x, z, angle, length) {
    const f = group(g, x, 0, z);
    f.rotation.y = angle;
    const n = Math.ceil(length / 0.52);
    for (let i = 0; i < n; i++) {
      const h = 2.3 + rand() * 0.14;
      const X = ((i + 0.5) * length) / n;
      box(
        f,
        [0xc8754b, 0xd18653, 0xb96443][i % 3],
        X,
        h * 0.5,
        0,
        length / n - 0.022,
        h,
        0.14,
      );
    }
    for (const y of [0.43, 1.86])
      box(f, wood, length / 2, y, 0.11, length, 0.15, 0.15);
    for (let i = 0; i <= length; i += 4) {
      box(f, cedar, i, 1.26, 0.19, 0.29, 2.58, 0.29);
      box(f, rail, i, 2.58, 0.19, 0.37, 0.12, 0.37);
    }
  }
  fence(-18, -10, 0, 48);
  fence(-18, 10, PI / 2, 20);
  fence(30, -10, -PI / 2, 20);
  function oak(x, z, h) {
    const k = h / 7;
    const t = group(g, x, 0, z);
    t.scale.setScalar(k);
    cyl(t, 0x64394a, 0, 2.1, 0, 0.25, 0.49, 4.7, 8);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        dx = Math.sin(a) * 1.56,
        dz = Math.cos(a) * 1.52;
      rod(t, 0x64394a, [0, 2.15 + rand(), 0], [dx, 4.66, dz], 0.17, 6);
      ball(
        t,
        [0x1b6057, 0x247962, 0x428252, 0x285550, 0x2c775d][i],
        dx,
        4.95 + rand(),
        dz,
        1.91,
        1.85,
        1.74,
        8,
      );
    }
    ball(t, 0x55945c, -0.2, 6.58, 0, 2.19, 1.71, 2.17, 9);
    ball(t, 0x7baa5e, -1.11, 6.61, 0.74, 1.23, 1.36, 1.39, 8);
  }
  for (const x of [-23, -18, -10, -6, 1, 22, 26, 31])
    oak(x, -13 - rand() * 3, 4 + rand() * 3.5);
  for (const x of [-20.3, 32])
    for (const z of [-7, 1, 7]) oak(x, z, 7 + rand() * 2);
  // Mulch and deck boards. The open strip in front of the playset is walkable.
  box(g, 0xe3a661, 24, -0.068, 0, 12, 0.16, 21);
  for (let i = 0; i < 150; i++) {
    box(
      g,
      i % 2 ? 0xb97847 : 0xffc67a,
      18 + rand() * 11.8,
      0.017,
      -9.5 + rand() * 15,
      0.12,
      0.012,
      0.055,
    ).rotation.y = rand() * PI;
  }
  for (let i = 0; i < 11; i++)
    box(
      g,
      i % 2 ? cedar : 0xba754c,
      24,
      0.033,
      5.45 + i * 0.48,
      12,
      0.06,
      0.456,
    );
  for (let i = 0; i < 26; i++)
    box(g, wood, 18 + i * 0.461, 0.58, 10.36, 0.096, 1.19, 0.12);
  box(g, cedar, 24, 1.25, 10.36, 12.2, 0.16, 0.22);
  // Cedar fort with a ridge roof, ladder and wavy teal slide.
  const fort = group(g, 20.05, 0, -6.34);
  for (const x of [-1.48, 1.48]) {
    for (const z of [-1.25, 1.25])
      box(fort, wood, x, 2.34, z, 0.21, 4.68, 0.21);
    const direction = Math.sign(x);
    const roof = group(fort, x * 0.65, 5.38, 0);
    roof.rotation.z = -direction * 0.57;
    for (let i = 0; i < 9; i++)
      box(
        roof,
        i % 2 ? 0x934034 : 0xa74c32,
        0,
        0,
        -1.6 + i * 0.4,
        2.35,
        0.19,
        0.39,
      );
    box(roof, rail, 0, 0, 1.85, 2.41, 0.24, 0.16);
    for (let i = 0; i < 5; i++)
      box(fort, cedar, x, 2.86, -1 + i * 0.5, 0.13, 1.16, 0.23);
    box(fort, rail, x, 3.47, 0, 0.21, 0.18, 2.72);
  }
  box(fort, wood, 0, 2.22, 0, 3.38, 0.3, 2.9);
  for (let i = 0; i < 11; i++) {
    const x = -1.36 + 0.272 * i;
    box(fort, cedar, x, 2.87, -1.27, 0.245, 1.15, 0.14);
    if (Math.abs(x) > 0.93) box(fort, rail, x, 2.87, 1.25, 0.244, 1.16, 0.14);
  }
  box(fort, rail, 0, 4.64, 1.3, 3.19, 0.19, 0.18);
  for (const x of [0.9, -0.9])
    rod(fort, wood, [x, 4.71, 1.3], [0, 5.38, 1.3], 0.065);
  for (const x of [1.56, 2.75])
    rod(fort, wood, [x, 0.06, 1.85], [x, 2.35, 0], 0.096);
  for (let i = 0; i < 6; i++)
    box(fort, rail, 2.15, 0.24 + i * 0.38, 1.7 - i * 0.301, 1.26, 0.11, 0.2);
  const points = [
    [1.21, 2.35],
    [1.83, 2.26],
    [2.31, 1.99],
    [3.66, 0.61],
    [4.31, 0.31],
    [4.84, 0.29],
  ];
  for (let i = 1; i < points.length; i++) {
    const [z, y] = points[i - 1],
      [Z, Y] = points[i];
    const slab = group(fort, 0, (y + Y) * 0.5, (z + Z) * 0.5);
    slab.rotation.x = Math.atan2(y - Y, Z - z);
    const l = Math.hypot(z - Z, y - Y) + 0.065;
    box(slab, 0x16a6a7, 0, 0, 0, 1.68, 0.14, l);
    for (const x of [-0.82, 0.82])
      box(slab, 0x126775, x, 0.12, 0, 0.17, 0.41, l + 0.08);
  }
  // Two swings on a green A-frame.
  const swings = group(g, 25.75, 0, -5.73);
  const green = 0x156352;
  for (const x of [-2.65, 2.65]) {
    for (const z of [-1.64, 1.64])
      rod(swings, green, [x, 4.26, 0], [x, 0, z], 0.116);
    box(swings, green, x, 1.79, 0, 0.12, 0.14, 2);
  }
  box(swings, green, 0, 4.23, 0, 5.74, 0.27, 0.27);
  for (const x of [-1.15, 1.15]) {
    for (const dx of [-0.62, 0.62])
      rod(swings, 0xffc748, [x + dx, 4.16, 0], [x + dx, 0.93, 0.21], 0.036);
    box(swings, 0x208799, x, 0.9, 0.21, 1.42, 0.19, 0.68, 0.08);
  }
  for (const x of [-15.1, -3.2, 3.2, 15.1]) {
    box(g, 0x443357, x, 0.45, -9.03, 3.14, 0.8, 0.93, 0.1);
    for (let j = -1; j <= 1; j++)
      ball(g, j ? 0x40816d : 0x58997a, x + j, 1, -9.03, 0.69, 0.73, 0.61, 9);
  }
  for (const x of [-16.8, -5, 5, 16.8]) {
    cyl(g, post, x, 2.23, -9, 0.087, 0.114, 4.5);
    cyl(g, post, x, 4.45, -9, 0.35, 0.25, 0.14);
    cyl(g, lit, x, 4.86, -9, 0.33, 0.29, 0.71, 6);
    cyl(g, post, x, 5.36, -9, 0.045, 0.5, 0.34, 6);
    ball(g, gold, x, 5.58, -9, 0.105);
  }
  // Hanging bulbs
  for (let side of [-1, 1]) {
    const point = (i) => [
      side * (5 + (11.8 * i) / 17),
      5.38 + (1.75 * i) / 17 - 1.14 * Math.sin((i * PI) / 17),
      -9,
    ];
    cyl(g, post, side * 16.8, 5.44, -9, 0.063, 0.063, 3.6);
    for (let i = 0; i < 17; i++) {
      const a = point(i);
      rod(g, post, a, point(i + 1), 0.023, 5);
      if (i) {
        box(g, post, a[0], a[1] - 0.102, a[2], 0.079, 0.18, 0.08);
        ball(
          g,
          i % 3 ? lit : gold,
          a[0],
          a[1] - 0.255,
          a[2],
          0.101,
          0.136,
          0.101,
          8,
        );
      }
    }
  }
  // Hoop
  const h = group(g, 8, 0, -6.05);
  box(h, post, 0, 2.03, -1.66, 0.235, 4.06, 0.25);
  box(h, 0x413477, 0, 1, -1.66, 0.53, 2, 0.52, 0.09);
  box(h, post, 0, 3.89, -1.3, 0.25, 0.19, 1.21);
  box(h, post, 0, 3.97, -0.812, 3.64, 2.25, 0.18, 0.11);
  box(h, cream, 0, 3.97, -0.704, 3.44, 2.03, 0.05);
  box(h, 0xe84b37, 0, 3.64, -0.66, 1.5, 1.08, 0.06);
  box(h, cream, 0, 3.64, -0.62, 1.29, 0.88, 0.06);
  const ring = arc(h, 0xff4824, 0, 3.15, 0, 0.6, 0.078);
  ring.rotation.x = PI / 2;
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    for (let s of [-1, 1])
      rod(
        h,
        cream,
        [0.57 * Math.cos(a), 3.14, 0.57 * Math.sin(a)],
        [0.37 * Math.cos(a + s * 0.66), 2.41, 0.37 * Math.sin(a + s * 0.66)],
        0.017,
        4,
      );
  }
  arc(h, cream, 0, 2.41, 0, 0.375, 0.018).rotation.x = PI / 2;
  // Soccer goal
  const n = group(g, -8, 0, -7.2);
  for (let i of [-1, 1]) {
    box(n, cream, i * 2.82, 1.34, 0, 0.155, 2.68, 0.155);
    rod(n, cream, [i * 2.82, 2.66, 0], [i * 2.82, 0, -1.28], 0.055);
  }
  box(n, cream, 0, 2.69, 0, 5.79, 0.16, 0.16);
  for (let i = -8; i <= 8; i++)
    rod(n, cream, [i * 0.344, 2.66, 0], [i * 0.344, 0, -1.28], 0.018, 5);
  for (let i = 0; i < 8; i++)
    box(n, cream, 0, i * 0.334, -1.28 + i * 0.16, 5.56, 0.035, 0.035);
  bake(g);
}
