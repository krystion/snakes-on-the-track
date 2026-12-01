# Snakes on the Track

A free 3D typing game for kids who are just starting to type. You ride a mine cart through four worlds, and silly snakes pop up next to the rails carrying a letter or a word. Type it and the zapper on your cart poofs the snake into a cloud of stars.

**Play:** https://krystion.github.io/snakes-on-the-track/

Made for [poidh bounty #1573](https://poidh.xyz/base/bounty/1573), "Build a snake battle typing game for kids".

![A snake carrying a word in Snowy Peaks](screenshot.png)

## How it teaches

- **Starts with two keys.** Stop 1 is only F and J, the keys with the little bumps. Each stop adds one to three keys in touch-typing order: the home row, then the top row, the bottom row, whole words, the space bar and short sentences. Snakes only ever carry keys the child has already met.
- **24 stops in 4 worlds:** Jungle River (home row), Cactus Canyon (top row), Snowy Peaks (bottom row, long words) and Lava Temple (space bar, animal names, little sentences, tricky keys).
- **Adapts to the child.** The game times every key and counts every miss. Keys that need practice come up more often, and the snakes walk slower after a bump and a little faster after each zap, so the ride stays just hard enough. A grown-up can also pick Gentle, Normal or Zippy.
- **Finger guide.** The on-screen keyboard is coloured by finger, the next key glows and two cartoon gloves lift the finger to use ("Press k with your right middle finger").
- **Read aloud.** Each letter and word can be spoken as its snake arrives, so children who are still learning their letters can play.
- **Kind mistakes.** A wrong key costs nothing. The right key lights up, and after two misses the letter is read out again. Snakes that slip past only bump a shield, and the first world can't be lost.

## Things kids like

- A boss at the end of every world: Bo the Big Boa, Sandy the Sidewinder, Icicle Ida and Queen Cleo the Cobra. Each word knocks a gem off the boss's crown; halfway through it sends baby snakes. Beat a boss and it shrinks down and rides in your cart for the rest of the game.
- Golden snakes carry power-ups: **Freeze** (every snake stops for 5 seconds), **Extra shield** and **Rainbow zap** (poofs every snake on screen).
- Snakes drop from trees and burst out of the ground, wear cowboy hats in the canyon and beanies in the snow, blink, flick their tongues and keep their eyes on you.
- Rising zap notes for every letter, a poof and a cheer for every snake, streaks ("5 in a row!"), gems to spend on cart paint, 1 to 3 stars per stop and a little tune for each world.
- **Free ride:** endless snakes with every letter learned so far, through all four worlds.
- **My words:** a grown-up types this week's spelling words (or the child's name) and the snakes carry them. The list can be shared as a link, so a teacher can send one link to the whole class.

## For grown-ups

Behind a small times-table question: a progress page with a keyboard heat map (first-time accuracy and average time for every key), the keys that need practice, time practised, best speed and the last rides; settings for speed, read aloud, music, sounds, capital letters, keyboard, hands, "never run out of shields" and "open every stop"; the My words list; and several players on one computer.

No ads, no accounts, no tracking. Progress stays in the browser's localStorage and the game makes no network requests after the page loads.

## Tech

Plain HTML, CSS and JavaScript modules with no build step. The 3D world is [three.js](https://threejs.org/) (MIT, vendored in `js/`). Terrain, track, bridges, props and snakes are generated in code from a seed; snake bodies are a tube rebuilt every frame along a slithering spine. Sound and music are synthesised with WebAudio; read-aloud uses the browser's speech synthesis. Fonts: [Fredoka](https://github.com/hafontia/Fredoka-One) and [Andika](https://software.sil.org/andika/), a typeface designed for beginning readers (both SIL Open Font License).

```
index.html       page, screens and share tags
css/style.css    layout, HUD, keyboard, map
js/data.js       stops, worlds, bosses, word lists, finger map
js/learn.js      per-key stats, adaptive snake speed, picking letters and words
js/scene.js      terrain, track, bridges, props, cart, particles, camera
js/snake.js      snake bodies, faces, hats, boss crowns, pets
js/game.js       rides, typing, bosses, HUD, map, results, grown-ups page
js/audio.js      sound effects, music, read-aloud
js/store.js      players and settings (localStorage)
tests/shots.mjs  plays the game in headless Chromium and takes screenshots
```

Run it locally with any static server, for example `python3 -m http.server`, then open http://localhost:8000.

Every push to `main` is deployed by GitHub Actions. The build also plays through several stops (including a boss) in headless Chromium and publishes the screenshots and a log at [/proof/](https://krystion.github.io/snakes-on-the-track/proof/log.txt).

## Licence

Code: MIT. three.js: MIT. Fonts: SIL OFL 1.1 (`fonts/OFL-*.txt`).
