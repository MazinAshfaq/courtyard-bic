import { yard } from "./yard.js";

// Both the terrain and overhead map use the same drawing in world coordinates.
export function drawYard(c, mini = false) {
  const rect = (fill, [x, z, right, bottom]) => {
    c.fillStyle = fill;
    c.fillRect(x, z, right - x, bottom - z);
  };
  const line = (...points) => {
    c.beginPath();
    for (const [x, z] of points) c.lineTo(x, z);
    c.stroke();
  };
  const circle = (x, z, r, fill, a = 0, b = 2 * Math.PI) => {
    c.beginPath();
    c.arc(x, z, r, a, b);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    } else c.stroke();
  };
  rect("#71ac70", [-20, -24, 60, 18]);
  rect("#87bc6d", yard.lower);
  for (let i = 0; i < 12; i++)
    rect(i % 2 ? "#ffffff08" : "#20517008", [32, -22 + 3 * i, 58, -19 + 3 * i]);
  rect("#e6ba79", yard.play);
  rect("#8e563d", yard.bed);
  rect("#bb7249", yard.deck);
  rect("#edcd91", yard.entry);
  rect("#e4c799", yard.path);
  rect("#e4c799", [32, -22, 37, -15.7]);
  rect("#e4c799", [6.9, -22, 11.9, -6.5]);
  rect("#e4c799", [0, -9.8, 7, -6.4]);
  rect("#e4c799", [-1, 5.4, 12, 9.1]);
  for (let i = 0; i < 11; i++)
    rect(i % 2 ? "#ffffff22" : "#693e3c13", [
      7 + i * 2.7,
      -21.9,
      9.6 + i * 2.7,
      -15.75,
    ]);
  c.lineWidth = 0.16;
  c.strokeStyle = "#a46b47";
  c.lineCap = "round";
  for (let x = 11; x < 35; x += 5)
    line([x, -19.45], [x + 0.76, -18.9], [x, -18.35]);
  rect("#bb935a", yard.garden);
  for (const z of [1.9, 5.95, 10]) {
    rect("#794838", [47, z - 0.76, 54.2, z + 0.76]);
    for (let i = 0; i < 7; i++)
      circle(47.6 + i, z, 0.38, i % 2 ? "#439255" : "#a1cc53");
  }
  const pi = Math.PI;
  c.lineWidth = 0.125;
  c.strokeStyle = "#fff6d9";
  rect("#198683", yard.turf);
  for (let i = 0; i < 10; i++)
    rect(i % 2 ? "#36b989" : "#2bab80", [
      -17.35,
      -20.5 + i * 2.8,
      -0.65,
      -17.7 + i * 2.8,
    ]);
  c.strokeRect(-16.9, -19.2, 15.8, 25.6);
  line([-16.9, -6.4], [-1.1, -6.4]);
  circle(-9, -6.4, 2.7);
  circle(-9, -6.4, 0.18, "#fff");
  for (const side of [-1, 1]) {
    const z = -6.4 + 12.8 * side;
    c.strokeRect(-14, z, 10, -side * 4.5);
    c.strokeRect(-12, z, 6, -side * 1.97);
    circle(-9, z - side * 3.65, 0.16, "#fff");
    circle(
      -9,
      z - side * 4.5,
      1.8,
      null,
      side === 1 ? pi : 0,
      side === 1 ? pi * 2 : pi,
    );
  }
  rect("#b05b63", yard.pad);
  rect("#d17d66", [0.45, -6.28, 11.55, 4.98]);
  circle(6, -5.82, 5.12, "#f4a05f", 0, pi);
  rect("#f4a05f", [0.88, -6.28, 11.12, -5.82]);
  rect("#9e5372", [4, -6.28, 8, -1.56]);
  circle(6, -5.82, 5.12, null, 0, pi);
  c.strokeRect(0.45, -6.28, 11.1, 11.26);
  c.strokeRect(4, -6.28, 4, 4.72);
  circle(6, -1.56, 1.52);
  circle(6, 4.98, 1.95, null, pi, pi * 2);
  if (!mini) return;
  // Map-only silhouettes of the fort, swings, deck and tree bed.
  for (let i = 0; i < 5; i++)
    rect("#a45e40", [4.8, 12.7 + i * 0.6, 32, 12.82 + i * 0.6]);
  c.strokeStyle = "#483955";
  c.lineWidth = 0.42;
  line([11.95, -15.7], [32, -15.7], [32, 15.5]);
  c.strokeStyle = "#ffdf84";
  c.lineWidth = 0.1;
  for (let i = 0; i < 8; i++) circle(32, -15.7 + i * 4, 0.24, "#fff2bf");
  for (const x of [-15.8, -11.7, -7.55]) {
    circle(x, 10.4, 1.8, "#2a6554");
    circle(x - 0.32, 9.9, 1.32, "#59a052");
  }
  rect("#813939", [13.7, -7.5, 17.7, -4]);
  rect("#cf5e35", [13.7, -7.5, 17.7, -6]);
  rect("#168f8d", [14.8, -4, 16.65, -0.2]);
  rect("#246e5b", [21, -6, 26.6, -5.4]);
  for (const x of [22, 24.6]) rect("#1f7f8b", [x, -4.6, x + 1.6, -3.7]);
  rect("#fff4d1", [-12, -20.4, -6, -19.3]);
  rect("#fff4d1", [4.55, -6.28, 7.45, -5.85]);
  circle(6, -5.24, 0.61, "#e5523c");
  circle(6, -5.24, 0.4, "#fff4d1");
}

// Redraw only the moving dots while the map is open.
export function mapBase(canvas) {
  const c = canvas.getContext("2d");
  c.setTransform(20, 0, 0, 20, 360, 440);
  drawYard(c, true);
}
export function mapPlayers(canvas, actors, id, balls) {
  const c = canvas.getContext("2d");
  c.setTransform(20, 0, 0, 20, 360, 440);
  c.clearRect(-18, -22, 76, 38);
  function dot(x, z, r, color) {
    c.beginPath();
    c.arc(x, z, r, 0, Math.PI * 2);
    c.strokeStyle = "#2a214f";
    c.lineWidth = 0.32;
    c.stroke();
    c.fillStyle = color;
    c.fill();
  }
  for (const [n, p] of actors) if (n !== id) dot(p.x, p.z, 0.58, "#f7efff");
  for (const [i, b] of balls.entries())
    dot(b.target.x, b.target.z, 0.55, i ? "#fcfcff" : "#ff793a");
  const p = actors.get(id);
  if (p) {
    dot(p.x, p.z, 1.26, "#fff");
    dot(p.x, p.z, 0.87, "#ffca21");
    dot(p.x, p.z, 0.32, "#271845");
  }
}
