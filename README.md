# Classic Arcade

[Play the collection](https://cgreeff.github.io/classic-arcade/) in a browser or download a ZIP, extract it and open index.html. The collection includes 25 browser ports with embedded GameMaker artwork and a new adventure made with art from those projects. The Added tab collects the 22 latest games. The Remasters tab keeps the later interpretations separate.

## Restored games

- [Runner](runner-original.html) uses the animated title from the New Menu project and the more complete Old Menus multiplayer screens, character frames, tiles, preview screens and results. Early menu opens the older sign-in and level selector. Choose Players for local or CPU opponents. The game combines 15 layouts from several saves, including test rooms and two early levels. The browser version adapts the movement and collision code, recreates the heartbeat, and includes later additions such as bots, shared view, touch controls and optional afterimages. Adventure and Engineering make the early and practice rooms accessible. The browser fills in unfinished match rules.
- [Sarx RPG](juju-trial-original.html) keeps the existing address. The forest project contains one room, three Juju and a single implemented spell, Fireball. Its direction sprites, Sarx portrait, trees, tents, path tiles, enemies and spell artwork are restored. With six magic points and three enemies, the browser edition allows resting at tents. This can be disabled. The two HUD options reflect the archived snapshot and the later project.
- [Tower](tower-original.html) draws both playable maps with the saved tile layers, placement grid, shop panel, animated units and buildings. The game follows the four saved routes. Start lets players plan their defense before enemies arrive. Full map, touch panning and speed controls supplement the original inputs.
- [Sarx · Target Range](sarx-original.html) is a separate project with side-view movement, a rifle, bouncing grenades and seven targets. Tap to jump with the original impulse. The optional high jump helps reach the upper platforms.

## Added games

[Download the collection of 22 games](classic-arcade-22.zip). Extract the ZIP and open index.html. Each added game contains a recovered artwork viewer with an animation player and a frame slider.

The 21 additional browser ports preserve artwork from the GameMaker saves. The audio cues are newly synthesized. The archive also included one empty save. Its tribute, Lost Island, is an original game.

- [Tanks](tanks.html) — The original build panels, test range, hulls, turrets, tread marks and helicopter are restored. Equipment, streaks, colors, a combat mission and range objectives finish the unused menu slots.
- [Sidelines](sidelines.html) — The complete track, tunnels, HUD and power-ups use the recovered art. The rival, checkpoint logic, recovery and finish rules complete the race.
- [Explorer](explorer.html) — The saved dungeon and animated pickups are intact. Each chest restores a heart. The last door, enemy patrols and return objective complete the level.
- [MazeMan](mazeman.html) — Both rooms, travel triggers and character animations survive. The new key and chest objective uses Explorer artwork. The earlier test room is also available.
- [ID](id.html) — Both army layouts are playable. Unit stats, inspection and time controls follow the source. Command orders, recruitment budgets and victory conditions extend the simulation.
- [Adventure](adventure.html) — The original shovel, character, grass and dirt are restored. Collectibles from Explorer, a return goal, block placement and a full-room view make the digging test a game.
- [Battlefield](battlefield.html) — The original two bases, water, tanks, infantry and selection graphics are present. The opposing side uses a blue tint. Two crossings, combat, pathfinding and base capture are new.
- [unpong](unpong.html) — Restored the ball, walls, paddles and accelerated prediction from the original. Added points, serves, local versus play and selectable difficulty.
- [Platman](platman.html) — All 23 sprites and the original Playground are included. Gem markers from Explorer and rocket-assisted jumps give the course a finish.
- [Fight](fight.html) — The original blue body and Playground are restored. A second fighter, aiming support and match scoring complete the weapons test.
- [Tetris](tetris.html) — Uses the original tiles, 19 playable rows, floor and initial 15-step fall speed. Row clears, scoring, a preview and an optional seven-shape mode complete the test.
- [Pokémon](pokemon.html) — All six populated walking maps, the original character, rival and battle animations are restored. The unfinished battle scene now has a short quest and a turn-based duel.
- [Pokémon Board Game](board.html) — The original board contains adult drinking-game prompts. This edition scores in points and requires no alcohol. The save defined only three positions. The rest of the spiral, die rolls and finish are newly connected.
- [Racing](racing.html) — The cone placements, cars, steering and tire frames come from the two saves. Gates, a CPU opponent and timed laps give the test a finish.
- [Galapagos](galapagos.html) — The saved sand layout, stick figure, swimming and climbing poses survive. Water, ladders and collectible routes extend it. The 3D platform example credited thefrdeal.
- [Hard Vacuum](vacuum.html) — The saved soldier, two enemy types, 42 crates and warehouse maze are restored. Enemy navigation, ammo drops and the clear condition are adapted for a short mission.
- [Bulldozer](bulldozer.html) — The original rotating vehicle and three blocks start in their saved positions. Parking bays, an undo action and a challenge layout extend the pushing test.
- [Reverse](reverse.html) — Restores both tile sets and the three original levels. Recorded snapshots restore enemy movement and defeat states. One enemy resists time reversal.
- [Reverse_Time](reverse-time.html) — The saved acceleration, frame counter, recording and playback controls are present. A ring challenge and a free recording mode give the experiment a goal.
- [Wolfman’s Teleportation Extravanganza](wolfman.html) — The original press and hold teleport actions and both sprites are preserved. Gravity, steering and scoring are additions. Free play restores the two-object experiment.
- [Crosshair](crosshair.html) — Uses the original sight and room dimensions. The timed targets and accuracy score are additions. Free aim keeps the original movement test.
- [Lost Island](lost.html) — The archived file named Banjo Kazooie 3 had no rooms or art. This new game uses the Explorer adventurer and gems, Battlefield water and Adventure terrain. No original gameplay or characters were recoverable from the named project.

These ports reproduce the games in JavaScript. Some timing, collision handling, particles, fonts and unfinished features differ from the Windows builds. The originals use the browser's local storage for Runner settings and milestones. The remastered Runner has experimental peer-to-peer rooms.

Free for personal play.


## DualSense and local play

[Controller check](https://cgreeff.github.io/classic-arcade/#controllers) · [Two players](https://cgreeff.github.io/classic-arcade/#two)

The arcade polls the browser Gamepad API. Pair pads with the host device and press a button on each. The controller panel shows both inputs, player order and local button mapping. The left stick or D-pad browses the library. Cross plays, Triangle opens Two players, L1 and R1 switch tabs. In a game press Create or L1 and R1 together for its controls and settings. Options pauses during gameplay. Click R3 to fit the browser view. Runner Afterimage already fills the display. Use touch for browser permissions, typing and fullscreen if necessary.

Runner and Afterimage use their native local multiplayer logic. Fight, unpong and Racing accept separate pads for two simultaneous players. The illustrated board game alternates turns and contains adult drinking-game prompts. Other games are single-player and use P1. An input layout can be stored locally per controller model. No controller data is sent to a server.

A vehicle browser must expose the paired controllers to websites. Use the center display only while parked. The built-in vehicle arcade and the browser can have different controller support.
