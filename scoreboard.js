import { checkName } from "./nickname.js";

// The random browser key is a bearer credential. Only store its digest.
// Never put it in URLs, logs, shared game state or public player numbers.
export async function playerKey(key) {
  if (
    typeof key !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(key)
  )
    return null;
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export class Scoreboard {
  constructor(sql) {
    this.sql = sql;
    sql.exec(`CREATE TABLE IF NOT EXISTS scores (
      number INTEGER PRIMARY KEY AUTOINCREMENT,
      player_key TEXT UNIQUE NOT NULL,
      nickname TEXT NOT NULL,
      points INTEGER NOT NULL,
      hoops INTEGER NOT NULL
    )`);
    sql.exec("CREATE INDEX IF NOT EXISTS best ON scores(points DESC, number)");
    this.refresh();
  }

  refresh() {
    // Recheck saved names when the moderation policy changes.
    this.top = Array.from(
      this.sql.exec(
        "SELECT number, nickname, points, hoops FROM scores ORDER BY points DESC, number LIMIT 10",
      ),
      (row) => ({ ...row, nickname: checkName(row.nickname) || "" }),
    );
  }

  restore(p) {
    const [row] = this.sql.exec(
      "SELECT number, points, hoops, nickname FROM scores WHERE player_key = ?",
      p.key,
    );
    if (!row) return false;
    p.number = row.number;
    p.points = row.points;
    p.hoops = row.hoops;
    if (row.nickname === p.name) return false;
    this.sql.exec(
      "UPDATE scores SET nickname=? WHERE player_key=?",
      p.name,
      p.key,
    );
    this.refresh();
    return true;
  }

  save(p) {
    // Only the simulation can award a point.
    const [row] = this.sql.exec(
      `INSERT INTO scores(player_key,nickname,points,hoops) VALUES(?,?,?,?)
       ON CONFLICT(player_key) DO UPDATE SET points=excluded.points, hoops=excluded.hoops
       RETURNING number`,
      p.key,
      p.name,
      p.points,
      p.hoops,
    );
    p.number = row.number;
    this.refresh();
  }

  forget(p) {
    this.sql.exec("DELETE FROM scores WHERE player_key=?", p.key);
    this.refresh();
  }
}
