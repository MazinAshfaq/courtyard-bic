import { test, expect } from "@playwright/test";
import WebSocket from "ws";
import { setTimeout as wait } from "node:timers/promises";

test("two public players can wave, pick up balls, score and leave", async ({
  baseURL,
}) => {
  function connect(a, name, key = crypto.randomUUID()) {
    const w = new WebSocket(
      baseURL.replace("http", "ws") + "/live?a=" + a + "&c=" + a,
      { origin: baseURL },
    );
    const p = {
      w,
      action: (x = 0, z = 0, shot = -1, e = 0) =>
        w.send(JSON.stringify([x, z, shot, e])),
    };
    w.on("open", () => w.send(JSON.stringify({ name, key })));
    w.on("message", (buf) => {
      const d = JSON.parse(buf);
      if (d.id) p.id = d.id;
      if (d.nameRejected) p.rejected = true;
      if (d.people) p.world = d;
      if (d.board) p.board = d.board;
      if (d.profile) p.profile = d.profile;
      if (d.forgotten) p.forgotten = true;
    });
    p.me = () => p.world?.people.find((v) => v[0] === p.id);
    p.run = async (x, z) => {
      for (let i = 0; i < 50; i++) {
        const [, , , X, Z] = p.me(),
          dx = x - X,
          dz = z - Z,
          s = Math.hypot(dx, dz);
        if (s < 0.7) break;
        p.action(dx / Math.max(2, s), dz / Math.max(2, s));
        await wait(105);
      }
      p.action();
      await wait(140);
    };
    return p;
  }
  const key = crypto.randomUUID();
  const a = connect(0, "SunnyOwl", key),
    b = connect(5, "AdMiN");
  try {
    await expect.poll(() => a.world?.people.length).toBe(2);
    await expect.poll(() => b.me()?.[10]).toBe("");
    expect(b.rejected).toBe(true);
    b.w.send(JSON.stringify({ name: "MidGame" }));
    a.w.send(JSON.stringify([0, 0, -1, 0, 1]));
    await expect
      .poll(() => b.world.people.find((row) => row[0] === a.id)?.[11])
      .toBeGreaterThan(0.8);
    await expect.poll(() => a.me()?.[11]).toBe(0);
    a.action(0, 0, -1, 1);
    await expect
      .poll(() => b.world.people.find((v) => v[0] === a.id)?.[8])
      .toBe(1);
    expect(b.world.people.find((v) => v[0] === a.id)[10]).toBe("SunnyOwl");
    await Promise.all([a.run(6, 1.6), b.run(-9, -2)]);
    expect(a.world.balls[0][3]).toBe(a.id);
    expect(b.world.balls[1][3]).toBe(b.id);
    await Promise.all([a.run(6, -2), b.run(-9, -15)]);
    a.action(0, 0, 0);
    b.action(0, 0, 0);
    await expect.poll(() => a.world.total).toEqual([1, 1]);
    await expect.poll(() => b.me()[9]).toBe(1);
    await expect.poll(() => a.me()[9]).toBe(1);
    expect(a.world.people.find((v) => v[0] === b.id)[10]).toBe("");
    await expect
      .poll(
        () => a.board?.find((row) => row.number === a.profile.number)?.hoops,
      )
      .toBe(1);
    expect(
      a.board.find((row) => row.number === b.profile.number)?.nickname,
    ).toBe("");
    expect(JSON.stringify(a.board)).not.toContain(key);
    expect(Object.keys(a.board[0]).sort()).toEqual([
      "hoops",
      "nickname",
      "number",
      "points",
    ]);
    a.w.close();
    await expect.poll(() => b.world.people.length).toBe(1);
    const rejoined = connect(1, "", key);
    try {
      await expect.poll(() => rejoined.me()?.[9]).toBe(1);
      expect(rejoined.profile).toEqual(a.profile);
      await expect
        .poll(
          () =>
            b.board.find((row) => row.number === a.profile.number)?.nickname,
        )
        .toBe("");
      rejoined.w.send(JSON.stringify({ forget: true }));
      await expect.poll(() => rejoined.forgotten).toBe(true);
      await expect
        .poll(() => b.board.some((row) => row.number === a.profile.number))
        .toBe(false);
      expect(
        b.board.find((row) => row.number === b.profile.number)?.points,
      ).toBe(1);
      b.w.send(JSON.stringify({ forget: true }));
      await expect.poll(() => b.forgotten).toBe(true);
    } finally {
      rejoined.w.close();
    }
  } finally {
    a.w.close();
    b.w.close();
  }
});

for (const mobile of [true, false]) {
  test(
    (mobile ? "touch" : "desktop") + " lobby, nickname and game controls",
    async ({ browser, baseURL }) => {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1366, height: 768 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = async (selector) =>
        mobile ? page.locator(selector).tap() : page.click(selector);
      try {
        await page.goto(baseURL);
        await expect(page.locator("#play")).toBeEnabled({ timeout: 25000 });
        await expect(page.locator("h1")).toHaveText("Backyard");
        await button("#previewMap");
        await expect(page.locator("#map")).toBeVisible();
        await button("#closeMap");
        await button("#next");
        await button("#swatches button:nth-child(3)");
        await button("#editName");
        await page.fill("#nameInput", "ADMIN");
        await expect(page.locator("#saveName")).toBeDisabled();
        await button("#rollName");
        await expect(page.locator("#saveName")).toBeEnabled();
        await page.fill("#nameInput", "SunnyOwl");
        await button("#saveName");
        await expect(page.locator("#nameLabel")).toHaveText("SunnyOwl");
        const join = page.locator("#play");
        await expect(join).toBeInViewport();
        await button("#play");
        await expect(page.locator(".tag.me")).toHaveText("SunnyOwl", {
          timeout: 15000,
        });
        if (mobile) {
          await expect(page.locator("#stick")).toBeInViewport();
          await expect(page.locator("#shoot")).toHaveText("Wave");
          await button("#shoot");
        } else {
          await page.keyboard.press("1");
        }
        await expect(page.locator(".tag.react")).toHaveText("👋");
        await button("#openMap");
        await expect(page.locator("#location")).toContainText("You");
        await button("#closeMap");
        if (mobile) await button("#jump");
        else await page.keyboard.press("j");
        await button("#score");
        await expect(page.locator("#leaderboard")).toBeVisible();
        await expect(page.locator("#personal")).toContainText("0 points");
        await expect(page.locator("#remember")).toContainText("stays");
        await button("#close");
        await button("#guide");
        await button("#quiet");
        await button("#close");
        await button("#exit");
        await expect(join).toBeVisible();
        await button("#editName");
        await button("#guest");
        await expect(page.locator("#nameLabel")).toHaveText("Nickname");
        expect(errors).toEqual([]);
      } finally {
        await page.close();
      }
    },
  );
}

test("keyboard focus stays distinct from jersey selection", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#play")).toBeEnabled({ timeout: 25000 });
  const tab = async (target, key = "Tab") => {
    await page.keyboard.press(key);
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS("outline-style", "solid");
    await expect(target).toHaveCSS("outline-color", "rgb(255, 255, 255)");
    await expect(target).toHaveCSS("box-shadow", /rgb\(29, 20, 62\).*3px/);
  };
  await page.locator("#about").focus();
  await tab(page.locator("#prev"));
  await tab(page.locator("#next"));
  await tab(page.locator("#editName"));
  await page.keyboard.press("Enter");
  await expect(page.locator("#nameInput")).toBeFocused();
  await tab(page.locator("#close"), "Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator("#nameInput")).toBeFocused();
  await tab(page.locator("#rollName"));
  await page.keyboard.press("Escape");
  await expect(page.locator("#editName")).toBeFocused();

  const jerseys = page.locator("#swatches button");
  const selected = page.locator('#swatches [aria-pressed="true"]');
  for (const jersey of await jerseys.all()) {
    await tab(jersey);
    await expect(selected).toHaveCount(1);
    expect(
      await selected.evaluate((el) => getComputedStyle(el, "::after").content),
    ).not.toBe("none");
  }
  await tab(page.locator("#play"));
  await tab(jerseys.last(), "Shift+Tab");
});
