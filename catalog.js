const GAMES = [
  {
    id: "coil", title: "Snakes of Wrath", genre: "1–4 players · Local & online", art: ["coil", "coil-table"],
    description: "Build and steal snakes in a duel, 2v2 or free-for-all. Play against the computer or bring friends and set your own table rules.",
    play: "games/coil/index.html", download: "downloads/coil.zip"
  },
  {
    id: "runner", title: "Runner", genre: "1–4 players", art: ["runner", "runner-four"],
    description: "Pick a color and play tag, race through checkpoints or steal the flag. Bring friends or add bots.",
    play: "runner-original.html", download: "runner-original.zip",
    remaster: { title: "Runner · Afterimage", genre: "1–4 players", art: ["afterimage"], description: "Take the chase into 3D or play a classic side-view match. Includes CPU opponents and experimental online rooms.", play: "runner.html", download: "runner.zip" }
  },
  {
    id: "sarx", title: "Sarx RPG", genre: "Forest prototype", art: ["forest", "fireball"],
    description: "Follow the paths through the trees. Face a Juju and press J to cast Fireball.",
    play: "juju-trial-original.html", download: "juju-trial-original.zip",
    remaster: { title: "The Juju Trial", genre: "Action RPG", art: ["trial"], description: "Clear the forest in a timed trial with new artwork, regenerating magic and a reworked fight.", play: "games/juju-trial/index.html", download: "downloads/juju-trial.zip" }
  },
  {
    id: "tower", title: "Tower", genre: "Tower defense", art: ["tower", "hill"],
    description: "Build artillery and machine guns on Decker’s Hill. Hold the road as long as you can.",
    play: "tower-original.html", download: "tower-original.zip",
    remaster: { title: "Tower · Decker’s Hill", genre: "Tower defense", art: ["siege"], description: "Defend your supply generator in a 12-wave campaign across two maps.", play: "games/tower/index.html", download: "downloads/tower.zip" }
  },
  {
    id: "range", title: "Sarx · Target Range", genre: "Shooting prototype", art: ["range", "platform"],
    description: "Jump the ravine and hit seven targets with rifle bursts and bouncing grenades.",
    play: "sarx-original.html", download: "sarx-original.zip"
  },
  {"id": "tanks", "title": "Tanks", "genre": "Tank builder", "year": "2011–2012", "added": true, "art": ["tanks", "tanks-alt"], "description": "Build a tank, try it on the range or defend the depot against three waves.", "play": "tanks.html", "download": "tanks.zip"},
  {"id": "sidelines", "title": "Sidelines", "genre": "Combat racing", "year": "2010", "added": true, "art": ["sidelines", "sidelines-alt"], "description": "Race three laps, collect item boxes and use the bumper, boost or cannon to overtake your rival.", "play": "sidelines.html", "download": "sidelines.zip"},
  {"id": "explorer", "title": "Explorer", "genre": "Dungeon adventure", "year": "2010", "added": true, "art": ["explorer", "explorer-alt"], "description": "Find three gem chests, a black key and a route past the ghosts and spinning fire.", "play": "explorer.html", "download": "explorer.zip"},
  {"id": "mazeman", "title": "MazeMan", "genre": "Maze escape", "year": "2013", "added": true, "art": ["mazeman"], "description": "Slip through two connected rooms, find the key and bring it back to the chest.", "play": "mazeman.html", "download": "mazeman.zip"},
  {"id": "id", "title": "ID", "genre": "Army simulator", "year": "2011", "added": true, "art": ["id"], "description": "Watch ten warriors or 183 fight over the field. Inspect units, deploy leaders and rewind the action.", "play": "id.html", "download": "id.zip"},
  {"id": "adventure", "title": "Adventure", "genre": "Digging platformer", "year": "2012", "added": true, "art": ["adventure"], "description": "Dig into the hillside, collect three buried gems and return to the surface.", "play": "adventure.html", "download": "adventure.zip"},
  {"id": "battlefield", "title": "Battlefield", "genre": "Real-time strategy", "year": "2012", "added": true, "art": ["battlefield"], "description": "Command the red squad across a river. Capture the enemy base before yours falls.", "play": "battlefield.html", "download": "battlefield.zip"},
  {"id": "unpong", "title": "unpong", "genre": "Paddle duel", "year": "2011", "added": true, "art": ["unpong"], "description": "Outsmart a paddle that predicts the ball’s next bounce. First to seven wins.", "play": "unpong.html", "download": "unpong.zip"},
  {"id": "platman", "title": "Platman", "genre": "Rocket platformer", "year": "2011", "added": true, "art": ["platman"], "description": "Run the slopes of Playground, collect three gems and use your launcher to rocket jump.", "play": "platman.html", "download": "platman.zip"},
  {"id": "fight", "title": "Fight", "genre": "Arena duel", "year": "2011", "added": true, "art": ["fight"], "description": "Dodge rockets on ramps and thin platforms. Challenge a bot or play a local duel.", "play": "fight.html", "download": "fight.zip"},
  {"id": "tetris", "title": "Tetris", "genre": "Falling blocks", "year": "2011", "added": true, "art": ["tetris"], "description": "Stack the original blue blocks and clear rows on a ten-wide board.", "play": "tetris.html", "download": "tetris.zip"},
  {"id": "pokemon", "title": "Pokémon", "genre": "Fan adventure", "year": "2013", "added": true, "art": ["pokemon", "pokemon-alt"], "description": "Leave your bedroom, visit Oak’s lab and meet your rival on Route 1.", "play": "pokemon.html", "download": "pokemon.zip"},
  {"id": "board", "title": "Pokémon Board Game", "genre": "2 players · Adult board art", "year": "2015", "added": true, "art": ["board"], "description": "Pass the controls and race around the original illustrated party board. Use points for prompts.", "play": "board.html", "download": "board.zip"},
  {"id": "racing", "title": "Racing", "genre": "Two-car slalom", "year": "2010", "added": true, "art": ["racing"], "description": "Race a second car around the traffic cones in the original Driving Test.", "play": "racing.html", "download": "racing.zip"},
  {"id": "galapagos", "title": "Galapagos", "genre": "Island platformer", "year": "2011", "added": true, "art": ["galapagos"], "description": "Climb the sand terraces, swim across the inlet and reach the last gem.", "play": "galapagos.html", "download": "galapagos.zip"},
  {"id": "vacuum", "title": "Hard Vacuum", "genre": "Top-down shooter", "year": "2012", "added": true, "art": ["vacuum"], "description": "Take cover behind crates and clear the warehouse with bullets and grenades.", "play": "vacuum.html", "download": "vacuum.zip"},
  {"id": "bulldozer", "title": "Bulldozer", "genre": "Block pushing", "year": "2010", "added": true, "art": ["bulldozer"], "description": "Use the blade to park three blocks in their marked bays.", "play": "bulldozer.html", "download": "bulldozer.zip"},
  {"id": "reverse", "title": "Reverse", "genre": "Time platformer", "year": "2010", "added": true, "art": ["reverse", "reverse-alt"], "description": "Turn back time to escape spikes, reverse a fall or bring an enemy back to life.", "play": "reverse.html", "download": "reverse.zip"},
  {"id": "reverse-time", "title": "Reverse_Time", "genre": "Recording experiment", "year": "2011", "added": true, "art": ["reverse-time"], "description": "Record the smiley’s path and rewind it through a sequence of rings.", "play": "reverse-time.html", "download": "reverse-time.zip"},
  {"id": "wolfman", "title": "Wolfman’s Teleportation Extravanganza", "genre": "Reflex game", "year": "2013", "added": true, "art": ["wolfman"], "description": "Teleport the blue ball and gold bar, then catch the bounce.", "play": "wolfman.html", "download": "wolfman.zip"},
  {"id": "crosshair", "title": "Crosshair", "genre": "Aim challenge", "year": "2010", "added": true, "art": ["crosshair"], "description": "Snap the original crosshair onto a moving target before time runs out.", "play": "crosshair.html", "download": "crosshair.zip"},
  {"id": "lost", "title": "Lost Island", "genre": "New game · Empty save", "year": "", "added": true, "art": ["lost"], "description": "Explore an island, find three hidden gems and open the gate. An original adventure for the empty Banjo Kazooie 3 save.", "play": "lost.html", "download": "lost.zip"}
];
