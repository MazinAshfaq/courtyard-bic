import { build } from "esbuild";
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
const req = createRequire(import.meta.url);
mkdirSync("dist", { recursive: true });
const shell = readFileSync("public/index.html", "utf8");
const bio = readFileSync("campaign/meet-mazin.html", "utf8");
writeFileSync(
  "dist/index.html",
  shell.replace("<!-- CAMPAIGN -->", () => bio),
);
for (const file of ["style.css", "icon.svg", "_headers"])
  copyFileSync("public/" + file, "dist/" + file);
for (const [font, file] of [
  ["@fontsource/lilita-one", "lilita-one-latin-400-normal"],
  ["@fontsource-variable/nunito", "nunito-latin-wght-normal"],
]) {
  const root = dirname(req.resolve(font + "/package.json"));
  copyFileSync(
    join(root, "files", file + ".woff2"),
    "dist/" + file.split("-")[0] + ".woff2",
  );
  copyFileSync(
    join(root, "LICENSE"),
    "dist/" + file.split("-")[0] + "-LICENSE.txt",
  );
}
copyFileSync(
  join(dirname(req.resolve("three")), "../LICENSE"),
  "dist/THREE-LICENSE.txt",
);
copyFileSync(
  join(dirname(req.resolve("obscenity")), "../LICENSE.md"),
  "dist/obscenity-LICENSE.txt",
);
copyFileSync("LICENSE", "dist/LICENSE.txt");
await build({
  entryPoints: ["client.js"],
  outfile: "dist/play.js",
  format: "esm",
  target: "es2020",
  bundle: true,
  minify: true,
});
