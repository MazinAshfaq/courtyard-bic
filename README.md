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
