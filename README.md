# The Final Screening

A first-person psychological horror game for the browser. You enter an abandoned cinema because you love films. It does not let its audience leave.

Solo play needs only a static host such as GitHub Pages. Co-op for two to four players uses the included Node server.

## Play it on GitHub Pages

There is no build step. In **Settings > Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.

The game opens at `https://<user>.github.io/<repo>/`.

## Install it

On the [live page](https://claudejatin1.github.io/obsession/), choose **Install app** or **Add to Home screen** in the browser menu. On an iPhone use Share, then *Add to Home Screen*. The game gets its own icon, opens full screen and works offline. Co-op still needs a connection.

`manifest.webmanifest`, `icons/` and `sw.js` in `client/` make this work. `sw.js` fetches new files whenever there is a connection, so it needs no change when the game is updated.

## Run it locally

Node 22.13 or newer.

```
npm install
npm start          # game and co-op server on http://localhost:8080
```

Open two browser windows to try co-op. Browser modules do not load from `file://`, so use the server or any static server started in the repository root.

## Put co-op online

GitHub Pages cannot run a server, so host `server/` separately. A page served over https needs a `wss://` address.

- **Render**: New > Blueprint, choose this repository. `render.yaml` does the rest. The free plan sleeps when idle and loses the database on redeploy.
- **Any Docker host**: `docker build -t screening . && docker run -p 8080:8080 -v screening:/data screening`
- **Any Node host**: `npm ci --omit=dev && npm start`

Then choose Multiplayer in the game and enter `wss://your-host`. Invite links carry the address, so friends do not need to type it. Settings are described in `.env.example`. No external database or credentials are needed.

## Controls

| | Desktop | Touch |
|---|---|---|
| Move, look | WASD, mouse | Left stick, drag on the right |
| Run, crouch, hop | Shift, Ctrl or C, Space | RUN, LOW, HOP |
| Use, flashlight | E, F (wheel focuses the beam) | USE, LIGHT |
| Bag, objectives, map, journal | Q, Tab, M, J | BAG |
| Drop, use item | G, 1 to 8 | In the bag |
| Mark a spot, chat, talk | X, T, V | CHAT, microphone setting |
| Pause | Esc | II |

Jumpscares arrive at random from chapter 1 on. Settings > Jumpscares sets how often: Off, Rare, Random or Frequent. They cost a little sanity, never health, and in co-op only the player being scared sees them.

Touch buttons can be moved and resized in Settings. Browsers reserve Ctrl+W, so crouch with C if your browser closes the tab.

## What is in it

- **Campaign**: a prologue, seven chapters and four endings across the Eclipse cinema, the film archive, Blackwood, the Voss house and the Negative.
- **Three films you walk into**: *Das letzte Licht* (1922, the monster moves only when nobody looks), *Crimson Sleep* (1971, she is blind to red light), *Camp Hollow* (1984, he hears you run).
- **Different every time**: item places, lockers, codes, puzzle answers, props and scares come from a seed. The director also remembers which scares you have seen and favours the others.
- **The room remembers**: where, how and by what you died is stored, and a later visit replays it with your real last steps.
- **Different truths in co-op**: the server decides who can see each apparition. One player gets the monster, another gets an empty corridor.
- **Seven puzzles**, nine reels, sanity, stealth and hiding, levels, outfits and achievements.

## How it is built

```
client/   Three.js renderer, input, audio, interface. All models, textures and sounds are generated in code.
shared/   Rules used by both sides: levels, movement, puzzles, story, and the simulation in shared/sim.
server/   Static files, lobbies, reconnection, SQLite profiles and campaigns.
tests/    Headless campaign bot, socket tests, browser tests.
```

One simulation runs everywhere. In solo it runs inside the page; in co-op it runs on the server and browsers only send intentions. Movement is predicted locally and corrected; teammates and monsters are interpolated. Enemy code is in `shared/sim/entities.js` and pacing in `shared/sim/director.js`, which is why there is no separate enemy manager in `server/`.

Dependencies: `ws` on the server. `three` 0.170 is vendored in `client/vendor` (`npm run vendor` refreshes it). SQLite ships with Node. Profiles have no passwords: the browser holds a random token and the database stores only its hash.

## Tests

```
npm test                  # campaign, any-order play, levels, enemies, jumpscares, deaths, saves, sockets
npm run test:browser      # needs: npm i -D playwright
```

**Checked**: a bot finishes the campaign with all nine reels, and again from a mid-game save, using real client messages with monsters active (the bot cannot die). Every object is reachable across several seeds. Viewer chase, attack, death and replay. Hiding, reviving, split visibility and speed-cheat limits. Hosting, joining, matchmaking, kicking, reconnecting and expired seats over real sockets. In Chromium with software rendering: menus, a new game, touch controls in a phone profile, all puzzle screens, and two browsers in one co-op session.

**Not checked**: physical iPhones and Android phones, Safari and Firefox, frame rate on real graphics hardware, a full playthrough by a person, difficulty balance, sound by ear, voice chat between real microphones, and the server under heavy load.

## Not finished

- **The Last Audience** (one player as the entity) is not playable. The simulation already separates entities from their brains and has a role list in `shared/game-types.js`, so it can be added there.
- **AI companions** in solo play.
- Room geometry is fixed. What changes between runs is everything placed inside it.
- Voice chat uses a public STUN server only, so strict networks may need a TURN server.

Contains flashing light, sudden loud sound and disturbing images.
