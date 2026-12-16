# Shadow Shift

**Survive your own past.** A neon browser arcade game for one or two players. Dodge your recorded movements, dash through danger and collect gems to customize Nova. Every three seconds, the game turns your last route into a new enemy that retraces it on a loop. Leave yourself room to escape.

## Run locally

Clone the project and serve the directory with any static web server:

```sh
git clone https://github.com/farismak/Shadow-Shift.git
cd Shadow-Shift
python3 -m http.server 4173 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:4173/) and choose **Play now**. No npm install, account, build step or external assets required. Stop the server with Ctrl+C.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | Mouse, WASD or arrow keys | Drag anywhere in the arena |
| Pause / resume | Space or Escape | Pause button / Resume |
| Dash | Shift | Double tap |
| Effects | M | Speaker button |
| Music | N | Note button |

## Playing your first round

- Earn 50 points per gem or close call. A close call counts only after escaping a dangerous pass. Dashes and shield hits do not count.
- Collect gold gems while moving. Standing still leaves a shadow on top of you.
- A colored ring previews each loop's starting point. Faded shadows are harmless for the first half-second.
- Dash in your current or last direction to pass through shadows for 0.2 seconds. The ring refills in 5 seconds.
- Pick up the green shield that appears every 15 seconds. It absorbs a single collision.
- After a collision, check the age of the shadow that caught you and retry with a different route.

## Development

The game uses Canvas 2D and a fixed 60 Hz simulation. Paths store normalized coordinates so resizing preserves the layout. Web Audio runs after user interaction. Personal bests and preferences stay in this browser. There is no server-side tracking.

- **index.html** — interface, controls and help
- **style.css** — responsive layout and overlays
- **game.js** — rendering, input, simulation and game states

For distribution, serve the static files over HTTPS. Challenge links contain a target time. They work across devices only when the page is hosted at a shared address. A localhost link points back to the recipient's own device.

## Audio and checks

**audio.js** plays a synthesized adaptation of the opening of Edvard Grieg’s *In the Hall of the Mountain King* from [Peer Gynt Suite No. 1, Op. 46, movement IV (1888)](https://imslp.org/wiki/Peer_Gynt_Suite_No.1,_Op.46_(Grieg,_Edvard)). It repeats and accelerates with the run. No external recording is used. Music and sound effects have separate mute controls.

Run `node test.cjs` for a dependency-free simulation smoke test. The test uses a mock canvas. Verify rendering, audio and input in a browser too.

## Modes

Choose **Classic** for a 60-second run or **Endless** for survival with a separate best time. Endless keeps the latest 32 paths to bound memory. Select Menu while paused or after a run to change modes.

## Survival ranks

The HUD shows your current rank and the gap to the next one. Bronze starts at 0s, Silver at 10s, Gold at 20s, Platinum at 30s, Diamond at 40s, Master at 50s and Grandmaster at 60s. Reach Legendary at 90s and Shadow God at 120s in Endless.

## Gem shop

Select the gold gem counter in the menu, while paused or after a run to buy and equip six cosmetic looks. Each gem goes into the local wallet immediately. The counter shows your wallet in the menu and the current run during play. Storage is per browser and origin, clearing site data resets progress. No real-money purchases.

## Local 2P

Choose **Local 2P** and select **Versus** (last survivor wins) or **Co-op** (both players must survive 60 seconds). A simultaneous defeat in Versus is a draw. No network connection or second account is required.

| Player | Move | Dash | Touch |
| --- | --- | --- | --- |
| P1 | WASD | F | Start a drag on the left half |
| P2 | Arrow keys | Enter or / | Start a drag on the right half |

Each finger keeps control of its player across the arena. Double tap your side to dash. Both players generate shadows that can catch either player. Shields and cooldowns are individual, the gem wallet is shared.

## Shadow types

Red **Classic** repeats a route exactly. Blue **Reverse** (↶) replays it backwards. Orange **Rush** (») covers 75% of the path in half a cycle. Violet **Phantom** (◌) fades in and out but keeps a visible collision outline. They enter the rotation at 3, 15, 30 and 45 seconds respectively. All loops share the same half-second grace period.
