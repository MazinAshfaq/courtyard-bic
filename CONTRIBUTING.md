# Your first Courtyard contribution

Salam and welcome! Fixing an unclear instruction or improving one button is a great first contribution.

## 1. Choose something small

[Browse beginner issues](https://github.com/MazinAshfaq/courtyard-bic/labels/good%20first%20issue). Comment on an issue to avoid duplicate work. For larger changes, first describe the play experience, mobile controls and possible effects on the shared court. Read the [community rules](CODE_OF_CONDUCT.md).

## 2. Make a local copy

Fork the repo into your GitHub account. Replace YOUR-USERNAME below. Use Node.js 24 with npm.

```sh
git clone https://github.com/YOUR-USERNAME/courtyard-bic.git
cd courtyard-bic
git switch -c improve-court-hints
npm ci
npm run dev
```

Open the printed address twice. Join as two different players. Wrangler runs the lobby locally with `local.json`. No API tokens, production access or paid accounts are necessary. Run `npm run build` in a second terminal and refresh after editing browser assets.

## 3. Design for the whole courtyard

- Keep the public court welcoming and age-appropriate. Respect Islamic values, modest clothing and hijab options.
- Keep the joystick, action button and keyboard usable. Test a narrow phone in portrait and a desktop browser.
- Keep movement and reactions temporary. Never expose the private score key or its digest. Keep saved data limited to what the leaderboard needs. No new accounts, player contact details, unrestricted chat, ads, tracking, gambling or paid boosts.
- Treat the server as authoritative. Validate network input there even if the browser already checks it. Never interpret a nickname as HTML.
- Use your own assets or assets with documented permission and compatible licenses. Include a credit and license when required. Avoid new dependencies unless they solve a real problem.
- Keep PRs focused. Discuss changes to safety, deployments, dependencies, migrations and campaign copy with the maintainer first.

## 4. Check the change

```sh
npm run format
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

On Linux, Playwright may also need browser system libraries. The browser tests start their own local server on port 8795. If the game did not load, check WebGL 2 support. When changing behavior, add a test that would have caught the original issue.

## 5. Send a pull request

Review `git diff` and `git status`. Stage only intended files. Use GitHub's no-reply email if you want to keep your personal email out of public commits.

```sh
git add public/index.html
git commit -m "Clarify the long shot hint"
git push -u origin improve-court-hints
```

Open a PR into `MazinAshfaq/courtyard-bic:main`. Link the issue with `Closes #123`. Describe the before and after, tests and remaining limitations. Use fictional names in screenshots. Never post children’s photos, player details, tokens or real-world contact information. Report sensitive issues [privately](SECURITY.md).

A first-time contributor may need a maintainer to start the checks. Answer review comments on the same branch. New commits require a fresh review. Approved changes go live after merge and a successful production build. Submitting game code means you agree it can be distributed under the [MIT license](LICENSE).
