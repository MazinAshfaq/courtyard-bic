# Backyard

[Play Backyard](https://mazinashfaq.com) · [Pick a first issue](https://github.com/MazinAshfaq/courtyard-bic/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) · [Contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md)

One public 3D playground with a basketball hoop, a soccer goal and space to hang out. Pick a look, run up to a ball and help the whole backyard score. A personal project by Mazin Ashfaq for the Bentonville Islamic Center youth community.

The game adapts the [BIC backyard site plan](https://bic-backyard.mangodev.io/). Play soccer in the long left field or shoot on the central pad. Run past the playhouse, follow the back path around the guardrail and explore the garden in the lower yard. The layout is a game concept with stylized dimensions.

![The sunset backyard with a basketball half court, a soccer goal and a jersey picker](docs/courtyard.jpg)

## Play with a friend

Open the game on two devices. Both players enter the same lobby. The live court fits 28 players, and there are no accounts or private rooms.

| Action           | Phone                         | Keyboard                     |
| ---------------- | ----------------------------- | ---------------------------- |
| Move             | Drag the left stick           | WASD or arrows               |
| Pick up a ball   | Walk to it                    | Walk to it                   |
| Shoot or kick    | Tap the right button up close | Tap Space up close           |
| Take a long shot | Hold, release in green        | Hold Space, release in green |
| Wave or cheer    | Tap a reaction                | 1–4                          |
| Jump             | Tap Jump                      | J or Space without a ball    |
| Backyard map     | Tap the map icon              | M                            |
| Leaderboard      | Tap the trophy                | L                            |

Aim is automatic. Keep the ball on its court. After ten seconds of possession it returns for someone else. Each basket or goal earns a point. The top bar shows the group's score for the current lobby. Tap it to see the all-time top ten and your own total. Personal scores stay when everyone leaves. A star on the founder’s leaderboard row marks a playful launch bonus. The database keeps earned points separate. Forks can omit `FOUNDER_ENTRY` to turn the bonus off.

Use the map to find friends. The gold marker shows your position. You can land on the guardrail, playhouse deck and slide.

![Backyard map with the tree bed, entry, deck, back path, lower lawn and garden](docs/map.jpg)

### Your first minute (on a phone)

1. **Pick a jersey.** A nickname is optional — tap to start and you're in the backyard.
2. **Head left.** The soccer pitch is the long field on the left; drag the left stick to run over.
3. **Grab a ball.** Just walk into one — pickup and aim are automatic.
4. **Score.** Carry it up to the goal and tap the right button to kick. Ball in the net? That's your first point. 🎉

## Play locally

Install Node.js 24 and npm. No Cloudflare credentials are needed for local play.

```sh
git clone https://github.com/MazinAshfaq/courtyard-bic.git
cd courtyard-bic
npm ci
npm run dev
```

Open the local address Wrangler prints in two WebGL 2 browser tabs. Rebuild after editing browser files. [The contribution guide](CONTRIBUTING.md) explains how to fork, test and submit a change.

## Where things live

| Files                             | Purpose                                                            |
| --------------------------------- | ------------------------------------------------------------------ |
| `yard.js` and `map.js`            | Yard layout, collision surfaces, terrain drawing and live map      |
| `art.js`                          | Three.js scene, original characters, balls and procedural textures |
| `public/` and `client.js`         | Interface, touch and keyboard controls, camera, networking         |
| `game.js` and `nickname.js`       | Shared physics and public name rules                               |
| `scoreboard.js`                   | Persistent ranking and public score fields                         |
| `server.js`                       | Cloudflare Worker and one Durable Object for the shared lobby      |
| `test.mjs` and `tests/`           | Unit, two-player and browser checks                                |
| `build.mjs`                       | Browser bundle, font files, notices and page assembly              |
| `local.json` and `wrangler.jsonc` | Local simulation and production routes respectively                |

## Player privacy

Use a number, shuffle a nickname or enter a short nickname. Other players can see it. Skip your full name and contact details. The server checks the first name request per connection. Names are unverified and English filtering is imperfect. Use **? → Hide other players’ nicknames** to see only numbers for others.

Positions are temporary. Cloudflare stores a public player number, the current nickname, total points, baskets and a digest of a random browser key for players who score. The top ten are visible after players leave. Rejoin without a name for a numbered entry, or use **Leaderboard → Delete my saved score** to remove it.

Your browser stores the key, nickname, avatar and hide-names preference. Other people using the same browser profile on this site share your score. Clearing site data or changing devices, browsers or hostnames loses access to that entry. One tab at a time can save a given score. Without storage, you can still play. Never share your browser key. No accounts, voice or open chat. Normal hosting network processing still applies. [Report a safety or security concern privately](SECURITY.md).

## Releases and reuse

GitHub checks pull requests. A maintainer reviews the change and merges it into `main`. Cloudflare builds from that branch. A release can briefly disconnect players. [Release notes for maintainers](docs/releases.md).

The game code and original game art are [MIT licensed](LICENSE). Third-party notices ship with the build. Personal campaign copy in `campaign/` is separate from the game license. Forks should replace the biography, branding, links and deployment routes before publishing elsewhere. Do not imply BIC or candidate endorsement.
