import test from "node:test";
import assert from "node:assert/strict";
import { ball, fire, player, updateBall, step, power } from "./game.js";
test("movement is bounded and diagonals have the same speed", () => {
  const p = player(1, 0, 0);
  p.z = 4;
  step(p, 1, -1, 1);
  assert.ok(Math.abs(Math.hypot(p.x, p.z - 4) - 8.5) < 0.001);
  p.z = 4;
  step(p, 1, 0, 5);
  step(p, 0, 1, 5);
  assert.equal(p.x, 31.35);
  assert.equal(p.z, 14.36);
});
for (const k of [0, 1]) {
  const name = k ? "soccer" : "hoops";
  test(name + " possession is exclusive and expires", () => {
    const b = ball(k),
      p = player(1, 1, 1),
      q = player(2, 2, 2),
      people = new Map([
        [1, p],
        [2, q],
      ]);
    for (const u of [p, q]) {
      u.x = b.x;
      u.z = b.z;
    }
    updateBall(b, people, 0.05);
    assert.equal(b.owner, 1);
    for (let i = 0; i < 200; i++) updateBall(b, people, 0.05);
    assert.equal(b.owner, 0);
  });
  for (const [z, charge, success] of [
    [k ? -15 : -2, 0, true],
    [5, power(530), true],
    [5, power(75), false],
  ]) {
    test(name + " shot " + z + " " + charge, () => {
      const b = ball(k),
        p = player(1, 1, 1),
        people = new Map([[1, p]]);
      p.x = b.x;
      p.z = z;
      fire(b, p, charge);
      let score = 0;
      for (let i = 0; i < 75; i++) updateBall(b, people, 0.05, () => score++);
      assert.equal(score, success ? 1 : 0);
      assert.equal(p.points, score);
      assert.equal(p.hoops, k ? 0 : score);
    });
  }
}
import { checkName, suggestName } from "./nickname.js";
test("nicknames are optional, short and display-only", () => {
  for (const value of [
    "",
    "Mazin",
    "Hassan",
    "Nasser",
    "Maryam",
    "Anas",
    "Isa",
    "Amira",
    "Hussain",
    "Aisha",
    "Jo",
    "SunnyFalcon",
    "abcdefghijkl",
  ])
    assert.equal(checkName(value), value);
  for (const value of [
    "A",
    "abcdefghijklm",
    "Full Name",
    "a@site",
    null,
    {},
    [],
    2,
    "<img>",
    "x\u200By",
    "Sam123",
    " M",
    "M\n",
    "Ｍazin",
    "Mod",
    "ADmin",
    "Staff",
    "Owwner",
    "Moderator",
    "dmMe",
    "snapchat",
    "Official",
    "You",
    "idiot",
    "ShIt",
    "fuUUCK",
    "Bitch",
    "a$$",
  ])
    assert.equal(checkName(value), null, JSON.stringify(value));
});
test("suggested names also pass the server policy", () => {
  for (let i = 0; i < 150; i++) assert.ok(checkName(suggestName()));
});

import { DatabaseSync } from "node:sqlite";
import { Scoreboard, playerKey } from "./scoreboard.js";
test("only the top ten scores persist in the public view across restarts", async () => {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(sql, ...args) {
      return db.prepare(sql).all(...args);
    },
  };
  const board = new Scoreboard(sql);
  assert.equal(await playerKey(99), null);
  const key = crypto.randomUUID();
  const p = {
    key: await playerKey(key),
    name: "SunnyFox",
    hoops: 1,
    points: 2,
  };
  assert.notEqual(p.key, key);
  board.save(p);
  for (let points = 3; points <= 12; points++) {
    board.save({
      key: await playerKey(crypto.randomUUID()),
      name: "",
      hoops: 0,
      points,
    });
  }
  const next = new Scoreboard(sql);
  assert.deepEqual(
    next.top.map((v) => v.points),
    [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
  );
  const returned = { key: await playerKey(key), name: "SunnyFox" };
  next.restore(returned);
  assert.deepEqual(returned, p);
  next.save({ ...p, points: 13 });
  assert.equal(next.top[0].number, p.number);
  next.forget(p);
  assert.equal(next.top[0].points, 12);
  db.close();
});

import { zoneAt, heightAt } from "./yard.js";
test("the guardrail blocks shortcuts and the back path reaches the garden and back", () => {
  const p = player(1, 0, 0);
  const run = (x, z, n) => {
    for (let i = 0; i < n; i++) step(p, x, z, 1 / 8);
  };
  run(1, 0, 45);
  assert.ok(p.x < 32);
  run(0, -1, 27);
  assert.ok(p.z > -16);
  run(-1, 0, 21);
  run(0, -1, 7);
  assert.equal(zoneAt(p.x, p.z), "Back path");
  run(1, 0, 39);
  assert.equal(zoneAt(p.x, p.z), "Lower yard");
  assert.equal(heightAt(p.x), -1.8);
  run(0, 1, 22);
  assert.equal(zoneAt(p.x, p.z), "Garden");
  run(0, -1, 22);
  run(-1, 0, 39);
  assert.equal(zoneAt(p.x, p.z), "Back path");
  run(0, 1, 40);
  assert.equal(zoneAt(p.x, p.z), "Wooden deck");
});

import { jump } from "./game.js";
test("jumping lands on the rail and fort, without a midair boost", () => {
  for (const [start, dest, z, landing] of [
    [28, 32, 2, 1.47],
    [11.6, 15.6, -5, 2.38],
  ]) {
    const p = player(1, 0, 0);
    p.x = start;
    p.z = z;
    jump(p);
    step(p, 1, 0, (dest - start) / 8.5);
    const before = p.vy;
    jump(p);
    assert.equal(p.vy, before);
    step(p, 0, 0, 0.75);
    assert.equal(p.y, landing);
    jump(p);
    step(p, 1, 0, 1.3);
    assert.ok(p.y < landing);
  }
});
test("the founder bonus follows one saved entry only and leaves earned totals intact", () => {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(q, ...a) {
      return db.prepare(q).all(...a);
    },
  };
  const board = new Scoreboard(sql, "1");
  const p = { key: "one", name: "Mazin", points: 3, hoops: 2 };
  board.save(p);
  board.save({ ...p, key: "two" });
  assert.equal(board.top[0].points, 20001);
  assert.equal(board.top[1].points, 3);
  assert.equal(new Scoreboard(sql).top[0].points, 3);
  board.restore({ ...p, name: "" });
  assert.ok(board.top.every((v) => v.points === 3));
  db.close();
});
