import { playerKey, Scoreboard } from "./scoreboard.js";
import { checkName } from "./nickname.js";
import { DurableObject } from "cloudflare:workers";
import { clamp, jump, player, ball, fire, step, updateBall } from "./game.js";
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (
      u.protocol === "http:" &&
      ["mazinashfaq.com", "www.mazinashfaq.com"].includes(u.hostname)
    ) {
      u.protocol = "https:";
      return Response.redirect(u.href, 308);
    }
    if (u.pathname != "/live" && u.pathname != "/count")
      return env.ASSETS.fetch(req);
    if (req.method !== "GET") return new Response(null, { status: 405 });
    if (
      u.pathname === "/live" &&
      (req.headers.get("Origin") !== u.origin ||
        req.headers.get("Upgrade")?.toLowerCase() !== "websocket")
    )
      return new Response(null, { status: 403 });
    return env.PARK.getByName("courtyard").fetch(req);
  },
};
export class Courtyard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.people = new Map();
    this.sockets = new Map();
    this.balls = [ball(0), ball(1)];
    this.total = [0, 0];
    this.next = 1;
    this.board = new Scoreboard(ctx.storage.sql, env.FOUNDER_ENTRY);
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/count")
      return Response.json(
        { count: this.people.size },
        { headers: { "Cache-Control": "no-store" } },
      );
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    if (this.people.size >= 28) {
      ws.close(4001, "Full");
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = this.next++,
      num = (key, n) => clamp(Number(url.searchParams.get(key)) | 0, 0, n);
    const p = player(id, num("a", 7), num("c", 5));
    const now = Date.now();
    p.last = now;
    p.window = now;
    p.n = 0;
    p.x = ((id % 5) - 2) * 0.86;
    p.z += 2.55 + (id % 3) * 0.55;
    this.people.set(id, p);
    this.sockets.set(id, ws);
    const leave = () => this.leave(id);
    ws.addEventListener("close", leave);
    ws.addEventListener("error", leave);
    ws.addEventListener("message", async (e) => {
      const now = Date.now();
      if (now - p.window > 1000) {
        p.n = 0;
        p.window = now;
      }
      if (++p.n > 60 || typeof e.data !== "string" || e.data.length > 90) {
        leave();
        return;
      }
      p.last = now;
      let d;
      try {
        d = JSON.parse(e.data);
      } catch {
        return;
      }
      // The first message may request a nickname. Late changes can't become chat.
      if (!p.introduced) {
        p.introduced = true;
        if (d && typeof d === "object" && !Array.isArray(d)) {
          const name = checkName(d.name);
          if (name === null) ws.send(JSON.stringify({ nameRejected: true }));
          else p.name = name;
          const key = await playerKey(d.key);
          if (!this.people.has(id)) return;
          let changed = false;
          if (
            key &&
            !Array.from(this.people.values()).some((q) => q.key === key)
          ) {
            p.key = key;
            changed = this.board.restore(p);
          }
          this.personalScore(p);
          if (changed) this.publish();
          else ws.send(JSON.stringify({ board: this.board.top }));
          return;
        }
      }
      if (d?.forget === true && p.key) {
        this.board.forget(p);
        ws.send(JSON.stringify({ forgotten: true }));
        this.leave(id);
        this.publish();
        return;
      }
      if (
        !Array.isArray(d) ||
        (d.length !== 4 && d.length !== 5) ||
        !d.every(Number.isFinite)
      )
        return;
      const [dx, dz, shot, emote, leap] = d;
      if (leap === 1) jump(p);
      p.dx = clamp(dx || 0, -1, 1);
      p.dz = clamp(dz || 0, -1, 1);
      if (shot >= 0 && shot <= 1) {
        const b = this.balls.find((b) => b.owner === id);
        if (b) fire(b, p, shot);
      }
      if (
        Number.isInteger(emote) &&
        emote > 0 &&
        emote < 5 &&
        now > p.emoteUntil
      ) {
        p.emote = emote;
        p.emoteUntil = now + 2200;
      }
    });
    ws.send(JSON.stringify({ id }));
    if (!this.timer) {
      this.last = now;
      this.timer = setInterval(() => this.tick(), 50);
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  personalScore(p) {
    const { number, points, hoops, bonus } = this.board.display(p);
    this.sockets.get(p.id)?.send(
      JSON.stringify({
        profile: { number, points, hoops, bonus, persistent: !!p.key },
      }),
    );
  }
  publish() {
    const msg = JSON.stringify({ board: this.board.top });
    for (const [id, socket] of this.sockets) {
      try {
        socket.send(msg);
      } catch {
        this.leave(id);
      }
    }
  }
  leave(id) {
    const ws = this.sockets.get(id);
    if (!ws) return;
    this.people.delete(id);
    this.sockets.delete(id);
    for (const b of this.balls) if (b.owner === id) Object.assign(b, ball(b.k));
    try {
      ws.close(1000);
    } catch {}
    if (!this.people.size) {
      clearInterval(this.timer);
      this.timer = null;
      this.balls = [ball(0), ball(1)];
      this.total = [0, 0];
    }
  }
  tick() {
    const now = Date.now(),
      dt = clamp((now - this.last) / 1000, 0.005, 0.12);
    this.last = now;
    const people = [];
    for (const p of this.people.values()) {
      if (now - p.last > 32000) {
        this.leave(p.id);
        continue;
      }
      if (now - p.last > 1700) p.dx = p.dz = 0;
      step(p, p.dx, p.dz, dt);
      p.cool = Math.max(0, p.cool - dt);
      people.push([
        p.id,
        p.style,
        p.color,
        p.x,
        p.z,
        p.yaw,
        p.dx,
        p.dz,
        now < p.emoteUntil ? p.emote : 0,
        this.board.display(p).points,
        p.name,
        p.y,
        p.vy,
      ]);
    }
    const balls = this.balls.map((b) => {
      updateBall(b, this.people, dt, (k, id) => {
        this.total[k]++;
        const p = this.people.get(id);
        if (!p) return;
        if (p.key) this.board.save(p);
        try {
          this.personalScore(p);
        } catch {
          this.leave(id);
        }
        if (p.key) this.publish();
      });
      return [b.x, b.y, b.z, b.owner, !!b.flight];
    });
    const data = JSON.stringify({ people, balls, total: this.total }, (k, v) =>
      typeof v === "number" ? Math.round(v * 100) / 100 : v,
    );
    for (const [id, socket] of this.sockets)
      try {
        socket.send(data);
      } catch {
        this.leave(id);
      }
  }
}
