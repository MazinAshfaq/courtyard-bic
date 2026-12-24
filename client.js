import { surfaceAt, heightAt, zoneAt } from "./yard.js";
import { mapBase, mapPlayers } from "./map.js";
import { checkName, suggestName } from "./nickname.js";
import * as T from "three";
import {
  light,
  sky,
  park,
  person,
  stage,
  gameBall,
  shadow,
  colors,
  disposeModel,
} from "./art.js";
import { step, power, clamp, home, targets } from "./game.js";
const $ = (id) => document.getElementById(id);
const reactions = ["👋", "👏", "💛", "🙌"],
  names = ["Coral", "Sunflower", "Mint", "Blue", "Violet", "Pink"];
const canvas = $("world"),
  scene = new T.Scene(),
  preview = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 1, 0.1, 115),
  portrait = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 50);
if (
  !canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  })
) {
  $("no3d").hidden = false;
  $("picker").hidden = true;
  $("count").textContent = "WebGL unavailable";
  $("about").onclick = () => {
    $("bio").hidden = false;
    $("how").hidden = true;
    $("modal").showModal();
  };
  $("close").onclick = () => $("modal").close();
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.autoClear = false;
scene.fog = new T.FogExp2(0xca7e9f, 0.014);
light(scene);
light(preview);
const canopy = park(scene);
const stand = stage(preview);
let hero;
const balls = [0, 1].map((k) => {
  const mesh = gameBall(scene, k);
  mesh.position.set(home[k][0], 0.41, home[k][1]);
  return {
    mesh,
    shade: shadow(scene, 0.44),
    target: mesh.position.clone(),
    ring: new T.Mesh(
      new T.RingGeometry(0.67, 0.74, 44),
      new T.MeshBasicMaterial({ color: 0xffec80, side: T.DoubleSide }),
    ),
  };
});
for (const b of balls) {
  scene.add(b.ring);
  b.ring.rotation.x = -Math.PI / 2;
}
let width, height, compact, portraitMode;
function resize() {
  width = innerWidth;
  height = innerHeight;
  const aspect = width / height;
  compact = height < 540;
  portraitMode = aspect < 0.84;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 2100 / width));
  renderer.setSize(width, height, false);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const h = compact ? 8.65 : Math.max(7.56, 3.91 / aspect);
  portrait.top = 0.5 * h;
  portrait.bottom = -0.5 * h;
  portrait.left = (-aspect * h) / 2;
  portrait.right = (aspect * h) / 2;
  portrait.updateProjectionMatrix();
  portrait.position.set(0, 1.92, 10);
  portrait.lookAt(0, 0, 0);
  const center = compact ? 0.68 : portraitMode ? 0.698 : 0.714;
  portrait.position.y += (center - 0.5) * h * 1.02;
  scene.background?.dispose();
  scene.background = sky();
}
resize();
window.addEventListener("resize", resize);
let style = 0,
  color = 0;
try {
  const arr = JSON.parse(localStorage.getItem("courtyard-look"));
  if (Number.isInteger(arr?.[0]) && arr[0] >= 0 && arr[0] < 8 && colors[arr[1]])
    [style, color] = arr;
} catch {}
function select(a, c) {
  if (hero) disposeModel(hero.root);
  style = (a + 8) % 8;
  color = c;
  hero = person(preview, style, color);
  Array.from($("swatches").children).forEach((el, i) =>
    el.setAttribute("aria-pressed", i === color),
  );
  try {
    localStorage.setItem("courtyard-look", JSON.stringify([style, color]));
  } catch {}
}
colors.forEach((col, i) => {
  const b = document.createElement("button");
  b.style.setProperty("--c", col);
  b.ariaLabel = names[i] + " jersey";
  b.onclick = () => select(style, i);
  $("swatches").append(b);
});
select(style, color);
$("prev").onclick = () => select(style - 1, color);
$("next").onclick = () => select(style + 1, color);
const modal = $("modal");
let nickname = "",
  browserKey;
try {
  browserKey = localStorage.getItem("courtyard-key");
  if (!browserKey) {
    browserKey = crypto.randomUUID();
    localStorage.setItem("courtyard-key", browserKey);
  }
  nickname = checkName(localStorage.getItem("courtyard-name")) || "";
  $("nameLabel").textContent = nickname || "Nickname";
} catch {
  browserKey = undefined;
}
let ranking = [],
  profile = null;
function renderBoard() {
  if ($("leaderboard").hidden) return;
  const points = profile?.points || 0;
  const hoops = profile?.hoops || 0;
  $("personal").textContent =
    "You  ·  " +
    points +
    (points === 1 ? " point" : " points") +
    "   /   " +
    hoops +
    " 🏀   " +
    (points - hoops) +
    " ⚽";
  $("bonusInfo").hidden = !ranking.some((r) => r.bonus);
  $("noScores").hidden = ranking.length > 0;
  $("forget").hidden =
    !profile?.persistent || !profile?.number || !$("confirmForget").hidden;
  $("remember").textContent = profile?.persistent
    ? "Your score stays when you leave. Come back in this browser on this site. Clearing site data loses access to your entry."
    : "Playing for this session only. To save scores, use one tab and allow site storage.";
  let rank = 0;
  const rows = ranking.map(({ number, nickname, points, hoops, bonus }, i) => {
    if (!i || ranking[i - 1].points !== points) rank = i + 1;
    const mine = number === profile?.number;
    const row = document.createElement("tr");
    if (mine) row.className = "mine";
    const name =
      nickname && (mine || !$("quiet").checked) ? nickname + " " : "";
    for (const value of [
      rank,
      name + "#" + number + (mine ? " (you)" : "") + (bonus ? " ★" : ""),
      hoops,
      points - hoops,
      points,
    ]) {
      const td = document.createElement("td");
      td.textContent = value;
      row.append(td);
    }
    return row;
  });
  $("ranks").replaceChildren(...rows);
}
function showBoard() {
  clearInput();
  $("nameForm").hidden =
    $("how").hidden =
    $("bio").hidden =
    $("confirmForget").hidden =
      true;
  $("leaderboard").hidden = false;
  renderBoard();
  modal.showModal();
  modal.scrollTop = 0;
}
$("score").onclick = showBoard;
$("forget").onclick = () => {
  $("confirmForget").hidden = false;
  renderBoard();
  $("cancelForget").focus();
};
$("cancelForget").onclick = () => {
  $("confirmForget").hidden = true;
  renderBoard();
  $("forget").focus();
};
$("deleteScore").onclick = () => {
  if (sock?.readyState === 1 && profile?.number)
    sock.send(JSON.stringify({ forget: true }));
};
const field = $("nameInput");
function validateName() {
  const name = checkName(field.value);
  $("nameError").textContent =
    name === null ? "Try another nickname or roll a suggestion." : "";
  $("saveName").disabled = name === null;
  field.setAttribute("aria-invalid", String(name === null));
  return name;
}
$("editName").onclick = () => {
  $("leaderboard").hidden = $("bio").hidden = $("how").hidden = true;
  $("nameForm").hidden = false;
  field.value = nickname;
  validateName();
  modal.showModal();
  modal.scrollTop = 0;
  field.focus();
  field.select();
};
field.oninput = validateName;
$("rollName").onclick = () => {
  field.value = suggestName();
  validateName();
};
$("nameForm").onsubmit = (e) => {
  e.preventDefault();
  const name = validateName();
  if (name === null) return;
  nickname = name;
  $("nameLabel").textContent = name || "Nickname";
  modal.close();
};
$("guest").onclick = () => {
  field.value = "";
  validateName();
  $("nameForm").requestSubmit();
};
try {
  $("quiet").checked = localStorage.getItem("courtyard-hide") === "yes";
} catch {}
$("quiet").onchange = () => {
  try {
    localStorage.setItem("courtyard-hide", $("quiet").checked ? "yes" : "no");
  } catch {}
};

function show(bio) {
  clearInput();
  $("leaderboard").hidden = $("nameForm").hidden = true;
  $("how").hidden = bio;
  $("bio").hidden = !bio;
  modal.showModal();
  modal.scrollTop = 0;
}
$("about").onclick = () => show(true);
$("guide").onclick = $("help").onclick = () => show(false);
$("close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
let live = false,
  joining = false,
  sock,
  myId = 0,
  possess = -1,
  heldAt = null,
  lastInput = 0,
  lastMove = "",
  scores = null,
  toastTime,
  noticeTimer;
const actors = new Map(),
  keys = new Set(),
  touch = [0, 0],
  vec = new T.Vector3();
function announce(text) {
  $("notice").hidden = false;
  $("notice").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("notice").hidden = true), 4000);
}
async function count() {
  if (live || joining) return;
  try {
    const c = await (await fetch("/count", { cache: "no-store" })).json();
    $("count").textContent =
      "Public lobby  ·  " +
      (c.count ? c.count + " playing now" : "Be the first to play");
  } catch {
    $("count").textContent = "Public lobby";
  }
}
count();
setInterval(count, 45000);
function pos() {
  const x =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft")) +
      touch[0],
    z =
      Number(keys.has("s") || keys.has("arrowdown")) -
      Number(keys.has("w") || keys.has("arrowup")) +
      touch[1];
  return [
    Math.round(clamp(x, -1, 1) * 16) / 16,
    Math.round(clamp(z, -1, 1) * 16) / 16,
  ];
}
function send(shot = -1, emote = 0, force = false, leap = 0) {
  if (!live || sock?.readyState !== 1) return;
  const move = pos(),
    now = performance.now(),
    key = move.join();
  if (!force && shot < 0 && !emote) {
    const interval = key === lastMove ? (move.some(Boolean) ? 600 : 9500) : 55;
    if (now - lastInput < interval) return;
  }
  lastInput = now;
  lastMove = key;
  sock.send(JSON.stringify([...move, shot, emote, leap]));
}
function clearInput() {
  keys.clear();
  touch.fill(0);
  heldAt = null;
  $("stick").firstElementChild.style.transform = "";
  $("meter").hidden = true;
  send(-1, 0, true);
}
function leap() {
  if (live && !modal.open && !$("map").open) send(-1, 0, true, 1);
}
$("jump").onpointerdown = leap;
$("jump").onclick = (e) => {
  if (e.detail === 0) leap();
};
function startShot() {
  if (!live || heldAt !== null) return;
  if (possess < 0) {
    send(-1, 1);
    return;
  }
  heldAt = performance.now();
  $("meter").hidden = false;
}
function release() {
  if (heldAt === null) return;
  if (possess >= 0) {
    send(power(performance.now() - heldAt));
    const p = actors.get(myId);
    if (p) p.shot = possess === 0 ? 0.45 : 0;
  }
  heldAt = null;
  $("meter").hidden = true;
}
function remove(id) {
  const p = actors.get(id);
  if (!p) return;
  disposeModel(p.model.root);
  p.shade.removeFromParent();
  p.shade.material.dispose();
  p.tag.remove();
  actors.delete(id);
}
function leave() {
  clearInput();
  live = false;
  joining = false;
  myId = 0;
  possess = -1;
  scores = null;
  profile = null;
  ranking = [];
  if (modal.open) modal.close();
  if ($("map").open) $("map").close();
  $("leaderboard").hidden = true;
  $("ranks").replaceChildren();
  if (sock) {
    sock.onclose = null;
    sock.close();
    sock = null;
  }
  for (const id of actors.keys()) remove(id);
  $("hud").hidden = true;
  $("welcome").hidden = false;
  document.querySelector("header").hidden = false;
  $("play").disabled = false;
  $("toast").hidden = true;
  count();
  balls.forEach((b, k) => {
    b.target.set(home[k][0], 0.41, home[k][1]);
    b.mesh.position.copy(b.target);
    b.taken = false;
  });
}
$("exit").onclick = leave;
function join() {
  if (live || joining) return;
  joining = true;
  $("play").disabled = true;
  $("notice").hidden = true;
  $("count").textContent = "Connecting…";
  const ws = (sock = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/live?a=" +
      style +
      "&c=" +
      color,
  ));
  const timeout = setTimeout(() => {
    if (ws === sock && joining) {
      leave();
      announce("Couldn’t connect. Try joining again.");
    }
  }, 11000);
  ws.onopen = () => {
    if (ws === sock) {
      ws.send(JSON.stringify({ name: nickname, key: browserKey }));
      try {
        localStorage.setItem("courtyard-name", nickname);
      } catch {}
    }
  };
  ws.onmessage = ({ data }) => {
    if (ws !== sock) return;
    const msg = JSON.parse(data);
    if (msg.forgotten) {
      nickname = "";
      $("nameLabel").textContent = "Nickname";
      try {
        localStorage.removeItem("courtyard-name");
      } catch {}
      leave();
      announce("Your saved score was deleted.");
      return;
    }
    if (msg.board || msg.profile) {
      if (msg.board) ranking = msg.board;
      if (msg.profile) profile = msg.profile;
      renderBoard();
      return;
    }
    if (msg.nameRejected) {
      nickname = "";
      $("nameLabel").textContent = "Nickname";
      try {
        localStorage.removeItem("courtyard-name");
      } catch {}
      announce("Playing with a number. Pick a different nickname next time.");
      return;
    }
    if (msg.id) {
      clearTimeout(timeout);
      myId = msg.id;
      return;
    }
    if (!myId) return;
    if (!live) {
      live = true;
      joining = false;
      $("welcome").hidden = true;
      document.querySelector("header").hidden = true;
      $("hud").hidden = false;
      clearInput();
    }
    sync(msg);
  };
  ws.onclose = (e) => {
    if (ws !== sock) return;
    clearTimeout(timeout);
    leave();
    announce(
      e.code === 4001
        ? "The backyard is full. Try again in a bit."
        : "You left the lobby. Join again whenever you like.",
    );
  };
}
$("play").onclick = join;
function sync({ people, balls: bb, total }) {
  const old = new Set(actors.keys());
  for (const [
    id,
    a,
    c,
    x,
    z,
    yaw,
    dx,
    dz,
    emote,
    points,
    name,
    y = 0,
    vy = 0,
  ] of people) {
    old.delete(id);
    if (!actors.has(id)) {
      const model = person(scene, a, c),
        tag = document.createElement("div");
      tag.className = "tag";
      $("tags").append(tag);
      model.root.position.set(x, y, z);
      actors.set(id, {
        model,
        shade: shadow(scene, 0.64),
        tag,
        shot: 0,
        run: 0,
      });
    }
    const p = actors.get(id);
    Object.assign(p, { x, y, z, vy, yaw, dx, dz, emote, points });
    const label =
      id === myId
        ? name || "You"
        : name && !$("quiet").checked
          ? name + " #" + id
          : "#" + id;
    const text = emote
      ? reactions[emote - 1]
      : label + (points ? " ★ " + points : "");
    if (p.tag.textContent !== text) {
      p.tag.textContent = text;
      p.tag.className = "tag" + (emote ? " react" : id === myId ? " me" : "");
    }
  }
  for (const id of old) remove(id);
  const newOwner = bb.findIndex((b) => b[3] === myId);
  if (newOwner !== possess) {
    heldAt = null;
    $("meter").hidden = true;
    possess = newOwner;
  }
  bb.forEach(([x, y, z, owner, f], i) => {
    balls[i].target.set(x, y, z);
    balls[i].taken = !!owner || f;
  });
  if (scores && scores.some((v, i) => total[i] > v)) {
    const k = total[0] > scores[0] ? 0 : 1;
    $("toast").textContent = k ? "GOOOAL!  +1" : "SWISH!  +1";
    $("toast").hidden = false;
    clearTimeout(toastTime);
    toastTime = setTimeout(() => ($("toast").hidden = true), 1700);
    celebrate(k);
  }
  scores = total;
  $("baskets").textContent = total[0];
  $("goals").textContent = total[1];
  $("online").textContent = people.length + " online";
}
mapBase($("plan"));
const atlas = $("map");
function updateMap() {
  mapPlayers($("dots"), actors, myId, balls);
  const p = actors.get(myId);
  const where = p
    ? "●  You   /   " + zoneAt(p.x, p.z)
    : "Start at the entry between the tree bed and deck";
  if ($("location").textContent !== where) $("location").textContent = where;
}
function viewMap() {
  clearInput();
  updateMap();
  atlas.showModal();
  atlas.scrollTop = 0;
}
$("previewMap").onclick = $("openMap").onclick = viewMap;
$("closeMap").onclick = () => atlas.close();
atlas.onclick = (e) => {
  if (e.target === atlas) atlas.close();
};
document.addEventListener("keydown", (e) => {
  if (atlas.open) {
    if (!e.repeat && e.key.toLowerCase() === "m") atlas.close();
    return;
  }
  if (
    !modal.open &&
    !e.repeat &&
    !e.metaKey &&
    !e.ctrlKey &&
    e.key.toLowerCase() === "m"
  ) {
    viewMap();
    return;
  }
  if (modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (!live) {
    if (k === "arrowright" || k === "arrowleft") {
      e.preventDefault();
      select(style + (k === "arrowright" ? 1 : -1), color);
    }
    return;
  }
  if (k.startsWith("arrow") || k === " ") e.preventDefault();
  if (e.repeat) return;
  if (k === "j" || (k === " " && possess < 0)) leap();
  else if (k === " ") startShot();
  else if (/^[1-4]$/.test(k)) send(-1, +k);
  else if (k === "l") showBoard();
  else if (k === "escape") show(false);
  else keys.add(k);
});
document.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === " ") release();
});
window.addEventListener("blur", clearInput);
window.addEventListener("pagehide", () => {
  if (live || joining) leave();
});
for (const [i, v] of reactions.entries()) {
  const el = document.createElement("button");
  el.textContent = v;
  el.ariaLabel = ["Wave", "Clap", "Heart", "Celebrate"][i];
  el.onclick = () => send(-1, i + 1);
  $("emotes").append(el);
}
const stick = $("stick");
let pointer = null;
function move(e) {
  if (pointer !== e.pointerId) return;
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    z = e.clientY - r.y - r.height / 2,
    d = Math.max(36, Math.hypot(x, z));
  touch[0] = x / d;
  touch[1] = z / d;
  stick.firstElementChild.style.transform =
    "translate(" + (x / d) * 32 + "px," + (z / d) * 32 + "px)";
}
stick.onpointerdown = (e) => {
  pointer = e.pointerId;
  stick.setPointerCapture(pointer);
  move(e);
};
stick.onpointermove = move;
stick.onlostpointercapture = () => {
  pointer = null;
  touch.fill(0);
  stick.firstElementChild.style.transform = "";
};
$("shoot").onpointerdown = (e) => {
  $("shoot").setPointerCapture(e.pointerId);
  startShot();
};
$("shoot").onpointerup = release;
$("shoot").onpointercancel = clearInput;
const bits = [];
function celebrate(k) {
  for (let i = 0; i < 38; i++) {
    const m = new T.Mesh(
      new T.BoxGeometry(0.11, 0.16, 0.042),
      new T.MeshBasicMaterial({ color: colors[i % 6] }),
    );
    scene.add(m);
    m.position.set(...targets[k]);
    bits.push({
      m,
      v: new T.Vector3(
        Math.random() * 8 - 4,
        Math.random() * 6 + 3,
        Math.random() * 4,
      ),
    });
  }
}
function frame(t, dt) {
  const input = pos();
  if (live) {
    send();
    if (atlas.open) updateMap();
    for (const [id, p] of actors) {
      const me = id === myId,
        o = p.model.root,
        v = o.position;
      const [dx, dz] = me ? input : [p.dx, p.dz];
      if (me) {
        const next = { x: v.x, z: v.z, y: p.y, vy: p.vy };
        step(next, dx, dz, dt);
        v.x = next.x;
        v.z = next.z;
      }
      const mix = 1 - Math.exp(-dt * (me && (dx || dz) ? 5 : 17));
      v.x += (p.x - v.x) * mix;
      v.z += (p.z - v.z) * mix;
      v.y += (p.y - v.y) * (1 - Math.exp(-22 * dt));
      const rot = (dx || dz ? Math.atan2(dx, dz) : p.yaw) - o.rotation.y;
      o.rotation.y +=
        Math.atan2(Math.sin(rot), Math.cos(rot)) * (1 - Math.exp(-dt * 16));
      p.run += (Math.min(1, Math.hypot(dx, dz)) - p.run) * mix;
      p.shot = Math.max(0, p.shot - dt);
      p.model.animate(
        t,
        p.run,
        p.emote === 1 || p.emote === 4,
        p.shot * 2.2,
        clamp(Math.abs(p.vy) * 0.14 + (Math.abs(p.vy) > 0.2 ? 0.42 : 0), 0, 1),
      );
      const floor = surfaceAt(v.x, v.z);
      p.shade.position.set(v.x, floor + 0.036, v.z);
      p.shade.material.opacity = 0.23 / (1 + Math.max(0, v.y - floor) * 0.8);
    }
    const p = actors.get(myId);
    if (!p) return;
    const v = p.model.root.position;
    const aspect = width / height;
    camera.fov = portraitMode ? 55 : 46;
    camera.updateProjectionMatrix();
    const reach = portraitMode
      ? 13.3
      : Math.max(11.85, 12.6 / Math.sqrt(aspect));
    const x = v.x - clamp(v.x * (portraitMode ? 0.065 : 0.12), -1.55, 1.55),
      z = v.z;
    const base = heightAt(v.x);
    const level = base + (v.y - base) * 0.42;
    canopy.visible = !(v.x > 12.75 && v.x < 18.36 && v.z < -0.55 && v.z > -12);
    camera.position.set(x, level + reach, z + reach * 0.94);
    camera.lookAt(x, level + 0.6, z - 2.1);
    camera.updateMatrixWorld();
    for (const a of actors.values()) {
      vec.copy(a.model.root.position);
      vec.y += 3.03;
      vec.project(camera);
      a.tag.style.transform =
        "translate(-50%,-100%) translate(" +
        Math.round((vec.x + 1) * 0.5 * width) +
        "px," +
        Math.round((1 - vec.y) * 0.5 * height) +
        "px)";
    }
    if (heldAt !== null)
      $("meter").lastElementChild.style.left =
        power(performance.now() - heldAt) * 100 + "%";
    const action = possess === 1 ? "Kick" : "Shoot",
      touchUI = $("shoot").offsetWidth;
    let hint = "← Soccer   ·   Run to a ball   ·   Hoops →";
    if (possess >= 0) {
      const [gx, , gz] = targets[possess],
        near = Math.hypot(v.x - gx, v.z - gz) <= 6.75;
      hint =
        heldAt !== null
          ? "Release in the green!"
          : (near ? "Tap " : "Long shot · Hold ") +
            (touchUI ? action : "Space") +
            (near ? " to score!" : "");
    }
    if (possess < 0 && Math.abs(v.x) > 3) {
      const b = balls[v.x < 0 ? 1 : 0],
        d = b.mesh.position;
      hint = b.taken
        ? "Ball in play · Cheer them on!"
        : "Run to the " +
          (v.x < 0 ? "soccer ball" : "basketball") +
          "  " +
          (Math.abs(v.x - d.x) > Math.abs(v.z - d.z)
            ? v.x > d.x
              ? "←"
              : "→"
            : v.z > d.z
              ? "↑"
              : "↓");
    }
    const zone = zoneAt(v.x, v.z);
    if (possess < 0) {
      if (zone === "Playground") hint = "Playground   ·   Jump on the fort!";
      if (zone === "Back path") hint = "← Courts   ·   Lower yard →";
      if (zone === "Lower yard" || zone === "Garden")
        hint = zone + "   ·   ↖ Back path";
      if (zone === "Wooden deck") hint = "Wooden deck   ·   ↑ Courts";
      if (zone === "Upper yard" && v.x > 11)
        hint = "← Courts   ·   Back path ↖";
    }
    if ($("hint").textContent !== hint) $("hint").textContent = hint;
    $("shoot").textContent = possess < 0 ? "Wave" : action;
  } else {
    canopy.visible = true;
    camera.fov = 48;
    camera.updateProjectionMatrix();
    const mobile = Math.max(0, 1.47 / camera.aspect - 1) * 14;
    camera.position.set(
      portraitMode ? 0 : 0.5,
      7.5 + mobile * 0.34,
      19.55 + mobile * 0.91,
    );
    camera.rotation.set(-0.186 - Math.min(0.139, mobile * 0.004), 0, 0);
    hero.root.rotation.y = 0.13 * Math.sin(t * 0.98) - 0.14;
    hero.animate(t, 0, t % 8 > 6.65);
  }
  for (const [index, b] of balls.entries()) {
    if (live) {
      const marker = $("dir" + index);
      vec.copy(b.mesh.position).project(camera);
      marker.hidden =
        b.taken || Math.abs(vec.x) < 0.91 || actors.get(myId)?.x > 13;
      if (!marker.hidden) {
        marker.textContent =
          vec.x < 0
            ? "‹ " + (index ? "⚽" : "🏀")
            : (index ? "⚽" : "🏀") + " ›";
        marker.style.left = vec.x < 0 ? "10px" : "auto";
        marker.style.right = vec.x > 0 ? "10px" : "auto";
        marker.style.top =
          (actors.get(myId)?.x > 14
            ? 35 + index * 8
            : clamp((1 - vec.y) * 50 - 2, 29, 59)) + "%";
      }
    }
    const v = b.mesh.position,
      move = b.target.distanceTo(v);
    v.lerp(b.target, 1 - Math.exp(-dt * 24));
    b.mesh.rotation.z += Math.min(1, move) * dt * 8;
    b.shade.position.set(v.x, 0.021, v.z);
    b.ring.visible = live && !b.taken;
    b.ring.position.set(v.x, 0.04, v.z);
    b.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
  }
  for (let i = bits.length - 1; i >= 0; i--) {
    const { m, v } = bits[i];
    v.y -= 12 * dt;
    m.position.addScaledVector(v, dt);
    m.rotation.x += dt * 6;
    m.rotation.z += dt * 4;
    if (m.position.y < 0) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
      bits.splice(i, 1);
    }
  }
  renderer.clear();
  renderer.render(scene, camera);
  if (!live) {
    renderer.clearDepth();
    renderer.render(preview, portrait);
  }
}
let last = performance.now();
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  if (live || joining) leave();
  announce("Graphics paused. Reconnecting…");
});
canvas.addEventListener("webglcontextrestored", () => location.reload());

function draw(now) {
  if (now - last >= (live ? 14 : 30)) {
    frame(now * 0.001, clamp((now - last) * 0.001, 0.001, 0.08));
    last = now;
  }
  requestAnimationFrame(draw);
}
draw(last + 32);
$("play").disabled = false;
