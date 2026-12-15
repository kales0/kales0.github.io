# Menus, HUD, options, loading, sound and music

## Now

Distilled on 15 December 2026 from every note sorted into this file from the old log (all read, none left below), checked
against the code in `src/ui/`, `src/audio/`, `src/Game.js` and `src/game/`. Edit this in place when the subject changes. The
raw notes by day are in `../archive/`. Notes that were about one circuit (most of them Obsidian Deeps) are no longer here:
they belong in that circuit's file. The owner's taste for menus and copy is in `../02-owner-rules.md` ("UI and copy", "Menus").

### Where the code is
- `ui/UI.js`: every screen and the HUD, plain DOM over the canvas, built from item lists (`_menu`, `_addItem`). `ui.mode` is
  `pointer` or `keys`. `ui/styles.css`; `ui/index.html` (the shell); `ui/Fx.js` (flag and fireworks); `ui/thumbs.js` (pictures).
- `audio/Audio.js`: `AudioEngine` (everything synthesised, no samples) and `Music`. `audio/LavaSounds.js`: the lava's takes.
- `Game.js` plays what the world fires (`_boomDo`) and gates the car's sounds (`_tick`). `game/Flow.js`: menu, race, results.
- `core/Settings.js`: the saved settings and the four quality levels (`QUALITY`). `core/Input.js`: bindings.
- `render/Trophy.js`: the small second stage that draws trophies and cars for the menus. `ui/index.html` also carries the
  page's description for search (`<meta name="claude:search">`).

### The screens (what the code builds today)
- MAIN: Grand Prix, Select Course, Garage, Options, Controls. Under them the chosen car turning with its burners lit (a tap
  opens the garage) and the camera toggle (Cockpit, Chase, Hood). A race runs behind every menu.
- GRAND PRIX: a grid of cups, then one cup's screen: Start, Difficulty (Rookie, Pro, Legend), Laps (1 to 3), Back.
  CHOOSING A CUP (`Game.prepareCup`, `game/Warm.js`): if any of its circuits has not been prepared, or the circuit behind the
  menu is not one of its own, the ordinary loading screen goes up, those circuits are prepared at full speed, the cup's first
  circuit (or one of its circuits kept from an earlier visit) is put behind the menu, and only then does the cup's screen
  open. With nothing to do it opens at once.
- SELECT COURSE: a grid of pictures in rows by cup (`.coursepick`, `.ctile`; circuits in no cup get a "More circuits" row;
  the grid scrolls when there are more rows than fit), the chosen circuit's card, then Mode (Standard race, Time trial), Laps
  (1 to 5), Difficulty, Start, Back. A click or the arrow keys choose; confirm on a picture goes to Start; the chosen circuit
  comes up behind the menu a moment after the choice settles. The card shows names only.
- GARAGE (rebuilt 15 December, his words in `render/GarageStage.js`): a hangar bay on the station where the four worlds meet,
  drawn on its own renderer (`GarageStage`); the race is NOT drawn while it is up (`UI.garageUp`, read in `Game._frameEnd`). The
  car turns on a lit pedestal over a polished floor (drag to turn it); through the bay's viewport hangs the chosen car's home
  world as that world's own sky shows it in the circuits (`SYSTEMS`, colours from `Sky.js` presets, sizes to one another:
  THE CIRCUITS' PLANETS ARE NOT REDESIGNED: the ringed giant, the moons and
  the storm giant are drawn with Sky.js's own planetBands and planet shading, copied word for word into `PLANET_FS`, in their
  presets' colours, each seen from the angle and under the sun its circuit gives it (`uToSky`, `uSkySun`); and the world in front of it lit by that same sun (one star per view: "should be lite
  from similar directions"); Boreas the exception: its view's sun is set in the bay (`bayLight`), from the upper left, the
  ice lit and its moon mostly lit, not Frostbite's back-lit sliver ("it feels less like ice being dark on top"); keep the two in step
  if the sky's code changes ("I never tasked you to redesign the planet, just include it.. the planet design was established in
  the starfall map already"). Halcyon a small ocean moon before its ringed giant, the giant far behind it ("the ringed planet
  feels a bit too close right now compaired to it's size in the sky"); the bay in orbit close over each world, the world filling the foot of the pane, High Orbit's giant (Maelor) a
  vast slanting limb across it with Starfall's own nebula behind it (`this.nebula`, Sky.js's `nebula` copied), everything turning very slowly ("if I said I wanted to be closer to each planet, in orbit, wanna
  try?", "it'd be nice if it felt like they were ever so slowly rotating, not perfectly still", "the big blue planet is massive,
  like neptune or something, so it can fill the window more"); no shell of air round any of them ("are you trying to force
  drawing a atmosphere layer on the panets? it is making thier shapes less crisp"); Boreas and Kessra each with a small moon far beyond them, banded as the
  skies draw moons; High Orbit's storm giant alone filling the foot of the pane (a ring-city band round it was "a weird strip"); his words: "the planets would be dif sizes also some have moons refer to what we
  did for skys in levelz"), and the bay's light takes that world's colours. Choosing another car changes the world AT ONCE, stars too (another part of the same field: "the stars should change.. they'd
  have a dif night sky") (a swing of the station between worlds was struck: "I hate the
  transition of the planets when I click between cars it is not good at all, we can try just instant swap for now.. if that
  doesn't feel right we can try a hyperspace jump ro something": the jump is his idea, not built). Down the left: sections (Car: four picture cards, pictures only, no names ("remove the car labels from the buttons"), on a strip of their world's colour, the chosen one framed by corner
  brackets, no box of gradient; Paint: eight round chips, the name beside the heading; the cards' pictures are taken on the bay's own stage, lit as the
  pedestal's car is, `GarageStage.portrait`: "why do the car buttons look less vibrant then the car on the pedestal?"), built so more kinds of choice can be
  added as further sections. Bottom right (top right when upright, the menu being at the foot): the chosen CAR's name ("why planet name top right why not car name", then "move the bit car label top right to bottom right"), nothing more (he struck a line under it and a small planet
  beside it: "no bs like a world on fire, minimize descriptions", "the one on the right is redundant"). Tiers: high has the floor's reflection, the
  pedestal's shadow and bloom; medium the reflection smaller, no bloom; low none of them. Where a second WebGL context cannot be
  had, the old turntable over the race (`.showroom`). EVERY PICTURE OF A CAR IN ONE LIGHT (`render/CarLight.js`: the rig, the
  studio its paint reflects, exposure, each car in its own world's colours), used by the bay, its cards (`GarageStage.portrait`)
  and the menus' stage for the menu car, podium and results (`Trophy._light`, by `group.userData.car`): "I would expect the same
  colors for all examples, score screens, preview in menu, buttons, trophys". Their lit parts get the halo the bay's bloom
  gives (`renderGlow`, `addGlow`: "the tires are not glowing in the buttons but they are in the garage"), and the car's lit
  materials are tone-mapped like the rest of the picture (marked `userData.glow`; the race and the bay tone-map at the end, so
  only the pictures drawn straight to a canvas changed: "the headlamps are dif colors in the button and agrage"). The cards had been taken on the menus' stage all
  along (the bay could not size itself behind the loading screen), which is why the first fix did not show. THE VIEWPORT is a deep flat port across the wall's curve, round-cornered,
  thick frame and inner lip, a lit seal, bolts, two panes with only a faint sheen, no streaks ("these exaggerated lines can go"), a fainter seal and edge ("the window does not read as a window, it
  feels like I am looking at a tv or projected screen"). THE CAMERA STANDS STILL, and so do the stars and the port; only the
  planets turn, very slowly ("we should be stationary, stuff in distance should not move position", "just have us standing
  perfectly still in the room"). Paint gleam softened (`environmentIntensity` 0.55, bloom only above 1.05: "a bit much, tooo
  much"); the pedestal's running light goes round in about half a minute ("moving far too fast"). 7000 stars, most faint.
  MADE BEHIND THE FIRST LOADING SCREEN (`UI.warm` → `UI._bay`, `GarageStage.warm`: built, every program compiled, one frame
  drawn, the cards' pictures taken), so opening it only shows it ("clicking garage takes too long to load, add it to the main
  game loading before menu is shown"). Cloud figures (software rendering, so slow; `tools/garage-time.mjs`): build 380 ms of
  which the fittings 330, light bake 20, first frame 2000, cards 930; opening afterwards 3 ms. ON HIS LAPTOP (RTX 4070, Chrome, 15 December): opening 3 ms; the garage's share of the
  loading 0.5 s with the driver's cache warm, 2.7 s cold (4.8 s before the planet shader was split by kind). The bay follows every
  picture option as a race does (`GarageStage._dyn`, "it would respect our dynamic render, rende scale, all the options we
  have"): render scale, dynamic resolution (down to the quality level's `minScale` under load, by the race's own thresholds),
  super sampling, bloom (its strength; 0 is none; none on low), the quality level (ultra counts as high); never capped ("if
  someone has a 4k monitor they get a 4k game"). On his laptop with dynamic resolution off and scale 1: 4972 × 2526, 21.5 ms
  a frame on battery. Every screen shape ("this better work for pc but also mobile sizes, phone,
  tablet, portrait and landscape"): wide screens put the car right of the menu (a view offset); upright ones put the car in the
  upper half and the menu along the bottom (`@media (orientation: portrait)` in styles.css, the camera's own branch in
  `GarageStage._frame`). `tools/garage-shot.mjs` takes all six shapes.
  THE BAY'S FITTINGS (`render/garage/`: props.js, machines.js, arms.js, kit.js, screens.js; "the garage room needs alot more
  stuff should lool spacy and functional, tools, machines, hoses, glowy shit", then "some of those machines better animate a
  little, subtle, slow.. some lights on, some slow blinks, etc"): two six-joint service arms easing between poses (kept 0.22 m
  outside a 4.2 m cylinder round the car below 2.4 m, checked when built), an overhead crane with a drifting trolley and hook,
  charger and coolant units with gauges, fans, pump rods and screens, an energy-cell rack, tool walls, desks under the
  viewport, crates, drums, an engine on a stand, hoses to the pedestal, a hazard ring, 54 status lights (steady, slow blinks,
  breathing, some off), one shared screen texture redrawn a few times a second. Placed by measuring both framings (the near
  corners are off screen in both). Cost at 1600 × 900, props on minus off: high +39 draws +237k triangles, medium +39 / +181k,
  low +20 / +40k; on high and medium the floor's reflection draws them a second time (half of those figures). Stills: `tools/garage-look.mjs`, `tools/garage-shot.mjs`.
- OPTIONS and CONTROLS: below. PAUSE: Resume, Restart, Options, Controls, Quit to menu; it names the circuit and its world, and
  the cup with "Race n of m" when it is one. A paused race redraws 4 times a second.
- AFTER A RACE: single race, a results screen (Race again, Main menu). Cup race, the standings (two tabs, Next race; there is
  no way back out of it). End of a cup, the podium. Escape cannot lose a score screen (`scoreDue` reopens it every frame).
- THE CIRCUITS' PICTURES are generated, not drawn by hand: `node tools/thumbs.mjs` writes `ui/thumbs.js` and
  `tools/thumbs.json` records where each is taken and what it is of (`tools-and-testing.md`). They are staged shots. They are
  on Select Course and on the Grand Prix screens too: a cup's card is its circuits side by side with their outlines, and a
  round's card has the picture on top with its number and outline over it. A circuit without a picture gets a gradient in
  its colours. Run the tool for every new circuit and when a world's look changes, then build.
- PHONES AND TABLETS: one block of rules at the end of `ui/styles.css`; `#ui:has(#touch.on)` moves the speed and the meter
  when the touch controls are up. `tools/device-shot.mjs` photographs and measures every screen at four sizes. Measured on
  11 December: nothing off the glass, nothing out of reach. Left then: on a phone on its side the cup screen and course select
  scroll a little; buttons are 40 to 42 px high on a phone. NOT CHECKED on a real phone or tablet, nor touch itself.

### Settled by the owner: saying less (14 December)
"I need level descriptions cut, names only, and loading tips removed, and if prix have descriptions.. cut them too.. we are
aiming for say less, intuitive ui, obvious things are cluttering the screen".
- The circuit's blurb is gone from the course card and from the loading screen. The loading tips are gone (the list is
  deleted). Cups never had a description (a name and "N races").
- A district announced in a race shows its name only (`ui.announce(d.name, '', 3.0)` in `Game.js`).

### Settled by the owner: the options screen (14 December; `UI.js`, the `options` menu)
His layout: "dynamic resolution on/off; super sampling on/off <-- (when dynamic is on); and when off.. offer options to chose
your own scale". The rows, in order:
- Graphics quality (Low, Medium, High, Ultra). Choosing one turns the automatic lowering off.
- "Lower quality to maintain performance" (setting `autoQuality`).
- Dynamic resolution, On or Off. Super sampling (shown only while dynamic is on; off by default). Render scale (shown only
  while dynamic is off): 50, 67, 75, 90, 100, 125, 150, 200 %. A row that does not apply is hidden (`when:`), and the keys step
  over it. How the scale is used: `render/Graphics.js _topScale` (dynamic on: 1, or 2 with super sampling; off: the chosen
  scale). Above the screen's own size dynamic resolution only climbs while frames are under 6.5 ms and comes back at 8.5.
- Motion blur, Bloom, Camera shake: On or Off. "motion blur should be on/off not a slider.. bloom, shake.. just on/off, we
  keep our current presets as just the on value" (`ONOFF`: on is 1, the game's own strength).
- Field of view (60 to 95), Master volume, Music, Effects: the four sliders left. SLIDERS ARE DRAGGED: "these sliders suck on
  pc, I can't just click and drag ... was trying to lower effects volume and I just can't". A press on the bar sets the value
  there and it follows the pointer.
- Auto accelerate, Back.
- NO SPEED UNITS ROW: "speed units no one cares". The setting stays as saved (km/h by default) and the HUD still writes KM/H.
- THE QUALITY LEVEL NO LONGER SIZES THE PICTURE. "anything below high is a blurry mess" was two things, both gone: Low and
  Medium forced a smaller scale, and each level capped the picture's pixels (Low 1280x720, Medium 1920x1080) and stretched it.
  One ceiling for every level now, 4K (`Graphics.resize`). The `scale` and `maxPixels` numbers still sit in `QUALITY`, unused
  for this.
- LOW FORCES BLOOM AND MOTION BLUR OFF. His answer: "it can force them". On Low the two rows are greyed and show Off (`dim:`),
  cannot be changed there, and come back as he left them on any other level. ("you said you would grey them": an offer made
  is a thing to do.)
- THE INFO BOX: "list on the options screen what low, medium, and high are doing ... like a info box on the right side".
  `UI._qualityInfo` writes it from the level's own numbers in `core/Settings.js`: shadows, anti-aliasing, corner shading,
  surface relief, light rays, scenery, crowds, track detail, sky and clouds. Bloom and motion blur are not listed: they are
  his own rows.
- THE ARROWS OF A CHOICE NEVER MOVE: every option's label is laid in the same cell and only the current one shown, so the
  value is as wide as its widest option whichever is showing (`tools/arrows-test.mjs` checks it).
- A FAULT SHIPPED IN THE OPTIONS BUILD AND FOUND BY HIM: the red box read "frame: settings is not defined x240" on changing
  the quality level in a race (`_topScale(settings)`). Fixed. Only the scale had been tried, never a change of level.
- CONTROLS: on a keyboard, rebinding (two keys and one controller button an action; Restore defaults); on touch, a diagram.

### Settled by the owner: the HUD (14 December; `UI._buildHud`, one style rule)
- Hidden: the stunt feed in the middle (`#feed`), the score and the combo, the list of players (`#order`), the "BOOST · SHIFT"
  reminder, and the line under a place's name when it is announced (`#announce .s`). The meter carries the word BOOST.
  His words: "this ain't a trick game", "who cares about scores it is about placement", "people know thier controls", "the
  description in the location popups can go, the name is plenty".
- HIDDEN, NOT REMOVED: "the code can stay at this time". The code that fills them still runs (`popStunt`, the score, the
  order). Do not delete it unasked.
- What a race shows: position, lap, the clock, lap times, the district's name, the minimap, the slipstream note, speed, the
  boost meter, the drift meter, the countdown, WRONG WAY, the lap flash, and the touch controls on a touch screen.
- The clock stops on the line (`race.finishTime`); the race's own clock goes on for the cars still out.
- A place, a feature, a side road or a camera change is announced small at the left edge, never mid-screen (`#announce`). Two
  things are shown big in the middle (`big`): the circuit's name as a race starts, and the finishing place.
- After the flag `.scoring` on the root element hides the HUD, and the film camera has the picture.

### Loading
- TWO-STEP LOAD (`ui/index.html`). "load the fonts before showing the game loader, I hate seeing fonts pop in during loading..
  do not show any loading ui for the fonts". The interface (`#ui`) is held at `opacity: 0 !important` (`html.fw`) until the
  six faces of Barlow Condensed and Unbounded are in, or 10 s have passed, or they cannot be had; the game loads behind it.
  TRAP: the first try hid `#ui` with `visibility: hidden`, and a screen sets its own `visibility: visible` (`.screen.show`),
  which shows through a hidden parent. He saw it: "I said no ui before fonts why did I see the empty loading bar with no
  fonts". NOT SEEN on a cold load by the assistant: his eye is the test.
- The fonts come from Google Fonts by a link in the shell. The game still starts without them (the 10 s limit).
- THE CIRCUIT BEHIND THE MENU IS RANDOM at each start (`Game.boot`). SELECT COURSE OPENS ON WHAT THE MENU IS SHOWING: "when I
  click select course it takes extra long to load level previews … ensure it is not doing something dumb like loading level 1
  prix 1 every time THEN the selected level"; then "or we jsut have select course default to what thye menu is showing". The
  random circuit is written down as the chosen course at boot (`settings.set('track', first)`), so Select Course opens on it
  with nothing to load. (`#track=` in the address names the circuit for the tools and does not write it.)
- THE OTHER CIRCUITS ARE PREPARED AFTER BOOT, not behind the first loading screen (`game/Warm.js`: `_warmWorld`,
  `_bgWarmStep`, `_bgWarmAbort`), so the first load does not grow with the number of circuits. While a cup's screen or the
  course select is open that work is held (`_cupFocus`, `bw.hold`) and resumes on leaving. IN A BROWSER WITHOUT
  `KHR_parallel_shader_compile`, WHICH INCLUDES FIREFOX, nothing is prepared behind the menu at all (`_quietCompile`):
  circuits are prepared only behind loading screens (a cup's when it is chosen, any circuit when it is raced). How the work is
  sliced and what it costs is in `performance.md`.
- A toast (`ui.toast`) is a line along the bottom edge over menus and race alike: the quality chosen for the device, "Sound
  off · M", "Graphics restored", and the black box line below.

### Sound: how it is built (`audio/Audio.js`)
- Buses: `master` into a limiter; `sfxBus` and `musicBus` into `master`; a reverb. Everything of the race (the car, the wind,
  what it hits and passes, the world's sounds) leaves through `raceBus` and `raceVerb` by way of `worldBus` and `worldVerb`.
  Menu clicks (`ui()`) and the fanfare go direct.
- The car's loops: engine, wind, water, tyres, boost roar and whine, the nearest rival's engine. One-shots: pad, turbo, boost
  start, landing, wall, bump, countdown, cannon, respawn, lap, stunt, fanfare.
- WATER has its own layer (`waterGain`, driven by `player.wet`), and the wind is quieter while it plays. Before it there was
  no water sound: it was the wind.
- MIX: in a race the music sits a little forward (`raceMix`). After the flag (`finishMix`) the car and everything round it
  fade to nothing over a few seconds and the music comes up; menu sounds and the fanfare stay.
- MUSIC (`Music`): a step sequencer whose key, tempo and lead follow the world (`setTheme`). It always arrives by fading in
  from silence at its first note, and comes back in gently after any real gap. Nothing else fades in: the master opens at the
  set volume.
- M mutes and unmutes everything (`setMuted`; settings untouched; a toast says which).
- With the free camera up the car's sound falls away with the camera's distance from it (`heardFrom`).
- WORLD SOUNDS are asked for by the scenery as events and played in `Game._boomDo` by distance from the camera: a ship's horn
  (`horn`: loud, and it turns the engine down under it for about 4 s, `_duckT`), a quake, a roar (`roar`), a big gun
  (`big`: `broadside`), a plain `boom` (one at a time, 0.12 s apart), and the lava (below). Which circuit uses which is in the
  circuits' files.
- THE BIG GUN (`Audio.broadside`, Dreadnought's turrets): built to be heard on small speakers as well as felt (the first was
  nearly all below 60 Hz, and the owner did not feel or hear the guns: recorded, not a quotation). A crack, the bark behind
  it, a punch falling from 190 Hz, the weight under it, a roll away, and the report coming back off the hull twice. It goes
  out DRY on the effects bus, not through the world's (`_direct`, set and cleared round the call), at most one every 0.09 s,
  and it is told to be silent while the scores are up because the finish fade does not reach that bus. NOT HEARD by the
  assistant.
- THE ROAR (`Audio.roar`; the Cinderback's, on the Deeps). Of the first, which was six falling tones, he said: "the turtle
  roar is way too weak I need a deep guttural balrog, a demonic roar that digs into the bones". So it is built as a throat
  is, not as tones: a voice of five oscillators that scoops up and falls, the whole of it chopped 20 to 34 times a second
  (vocal fry: what makes a roar a growl), four moving formants with the chest under them, driven through a waveshaper until
  it tears, breath through the same rattle, a thump as it starts, two echoes. Then: "could you slow down the turtle roar and
  make it a bit more .. deeper?", so it is half as long again and deeper than first written (`SL` 1.5, `DP` 0.74: about
  5 s; the comment above it still says three and a half seconds and three formants). It is heard to 900 m (`Game._boomDo`)
  and not more than once in 1.2 s. When and how often the creature roars is the show's business:
  `../circuits/deeps-cinderback.md`.
  NOT HEARD by the assistant.

### Settled by the owner: nothing of the race can sound outside a race (the title sound burst, 14 December)
HIS WORDS, IN THE ORDER THEY CAME:
1. "like 40% times I get a sound burst when I click 'press any key' and it hurts my ears … why is sound not starting muted and
   coming in soft … I did complain about this days ago".
2. After a fade-in was put over it: "the sound burst is happening still it is just quieter and I hear it during the fade in,
   fix the … issue causing the burst".
3. When a second fault of the same family was found and only noted: "so fix it? stop being like I saw my code was shit but I
   thought hey this is fun lets keep it".
4. "I could not recreate it occuring in chrome, but it happens in firefox often".
5. "why are they set as 'playing' but volume 0 ... why not just.. not play them, have them entirely off, not just muted.. not
   mounted".
6. "it should be hard impossible for other sounds to occur by design in the code at that stage".
7. Of the fade-in, once the cause was gone: "since you fixed it it won't mute on click at first and fade in right, since that
   was defensive and not needed?".
WHAT IT WAS, two causes. (a) `Game._tick` runs behind the title and the menu (the attract race) with the player's car hidden
but simulated; dismissing the title drops that car on to the grid, and its landing, a pad, a launcher or a wall was PLAYED,
on the circuits whose start has one (the menu's circuit is random: hence about 40 % of the time). (b) In Firefox the car's
loops, made at the title at volume 0, opened at the node's built-in volume of 1 for about 0.4 s (measured from his
recording: the rival's engine at its built 110 Hz, the boost whine, the boost noise, the engine). WHY Firefox does that
with an assigned 0 is NOT PROVEN; Chrome never did it in three runs.
WHAT IS TRUE NOW, by construction:
- `Audio.world(on)` is called every frame by `Game.js` with `state === 'race'`. The car's loops EXIST ONLY DURING A RACE
  (`_buildLoops` at its start, `_dropLoops` at its end). `raceBus` and `raceVerb` are joined to nothing outside a race, and are
  joined half a second after the loops are made. A race sound asked for outside a race is refused before a node exists
  (`_worldOn`). Only the music and `ui()` clicks can sound on the menu.
- A volume that starts at nothing is made by `quiet()` (made at 0, first event 0), never made at 1 and assigned.
- In `Game._tick`, outside a race NONE of the car's events does anything: no sound, no rumble, no camera jolt, no flash, no
  sparks (`racing && …`), and race events (`_onEvent`: countdown, lap and stunt sounds, the fanfare, announcements) are not
  dispatched.
  (A do-nothing stand-in for the sound engine named `QUIET` was the first cure; it is not in the code now: the gate is it.)
- THE MASTER FADE-IN IS GONE. It was added as a cover (hold at nothing for 0.2 s, rise over 2 s), he heard the burst through
  it, and once the cause was cured it was taken out at his word (7 above). Only the music fades in. Do not put a fade back
  over a sound that should not be playing.
- He has not heard the title burst since, and has not said so in so many words. Checked by the assistant in Chrome only:
  the cloud has no Firefox.

### The lava's sounds (the mechanism; Obsidian Deeps is where it is used: `../circuits/deeps.md`)
What he asked for, in order:
- "lava explosions around the level don't seem to be doing explosiony sounds .. or fire sounds, kinda a mix of both".
- "you sure lava explosions are making sounds? not sure I hear them .. each lava explosion needs it's own sound, and a sound
  when the projectile lands back into the lava and splashes .. the initial launch sound is explosiony .. I need better sounds
  than what is there but I heard only 1 when many explosions were happening on screen".
- "it just sounds like drums and not believable .. it should be fwoosh sounds with a fire sound and an explosion on impact,
  deep boom realistic sounds, can you not try harder? also why am I hearing them happening at spawn / starting spot I am
  nowhere near the lava".
- "maybe a limit for amount of explosions playing at once but it needs to be based on distance .. since I am moving fast, I
  worry a limit would make all approaching things happening silent".
- "I don't want sounds to abruptly cut off".
- Lava audio "could be reduced slightly".
What there is now:
- A show pushes `{erupt: size}` for something going up and `{splash: size}` for something coming back down into lava.
  `Game._boomDo` plays `audio.eruption` or `audio.lavaSplash`. Every burst of the Deeps' show does so, and every rock that
  lands in lava; `erupt()` also books the fountain's own fall back as a splash (`st.backs`, after the time it takes to go up
  and come down). Cinder's crater uses the same `erupt()`, so it sounds the same way.
- NO OSCILLATOR IN ANY OF IT (falling tones are how a kick drum is made: that was the "drums"). `audio/LavaSounds.js` writes
  the sounds from noise only into buffers, four takes of each, made at the first burst anywhere on the map (`warmLava`;
  about 20 ms of work, one take between frames, by the notes).
  GOING UP (2.1 to 3 s): the boom of the crust (noise under a low-pass shutting from 745 Hz to 45 in a twentieth of a second),
  the ground (noise rung at 36 Hz), the fwoosh (a band of noise that swells, climbs and sinks as the fountain falls), the
  fire (a roar between 130 and 850 Hz that trembles), spatter snaps. COMING DOWN (1.7 to 2.4 s): a crack, the explosion (the
  same boom, harder), the ground at 33 Hz, splatter, two to four glops, the rumble after, hiss. (From the notes of 11
  December; the takes were not opened again for this file.)
  Each play: a take other than the last, a random speed made lower by size, a low-pass by distance
  (`17 kHz · e^(-d/85)`, never under 450 Hz), more echo with distance.
- HOW FAR IT IS HEARD (`Game._boomDo`): to `√size · 175 m` going up, `· 150` coming down, 330 m at most, falling as the square
  inside that. For one of ordinary size: full within 25 m, half at 70, nothing beyond 175.
- HOW MANY AT ONCE (`Audio._lavaPlay`): nothing that has started is ever stopped. Twelve of each kind are let in freely; past
  twelve a new one is played, beside the others, only if it is louder (nearer) than the faintest sounding; forty at most.
- `lavaBus`: everything the lava does is driven into a soft clip, so a crowd is no louder than one. Its output is 0.78 (two
  decibels down, his "reduced slightly").
- MEASURED on 11 December (software renderer, default volumes; numbers, not ears): an eruption is 30 to 40 % under 100 Hz in
  its first quarter second, then a quarter to a half over 2 kHz as the fire takes over; an impact stays two thirds under
  100 Hz. One eruption at full is about -10 dB alone and one impact about -9, where driving alone is -16 to -19. The most
  sounding at once on a lap was 24 of both kinds together. From the grid of the Deeps no lava is heard.
- Tools: `tools/lava-takes.mjs [dir]` (what is in each take; with a directory, WAVs to listen to), `lava-heard.mjs` (every
  lava sound asked for, with metres and volume), `lava-level.mjs` (how loud beside the driving), `lava-sound-test.mjs` (asked
  for against played). See `tools-and-testing.md`.

### When something throws, and when the browser dies
- THE RED BOX. `Game.frame` is a guard round `_frame`: whatever throws, the next frame is asked for, the picture is still
  drawn, and it is SAID in a box on the screen (`_fault`: what, where in the frame, the build's name, the first places in the
  code). Inside it the world's update, each event the scenery fires and the sound's update each fail on their own. It came
  from his report: "game broke when I hit this jump .. I was seeing text move on screen still and popups appear and hearing
  the engine .. but the car was stationary on my screen (render not updating?)". The HUD is written early in a frame and the
  picture drawn last, so anything that threw in between left exactly that. `_fault` reads Firefox's stacks as well as
  Chrome's. `node tools/where.mjs <build> <line>:<col>` turns the box's positions into source lines.
- A LOST GRAPHICS CONTEXT is said the same way, and the sky is baked again when the card comes back ("Graphics restored").
- THE BLACK BOX (`Game._blackBox`): every 2 s a line goes to localStorage `rush.box` (circuit, state, free camera, position,
  seconds in, geometries, textures, programs, draws, triangles, contexts lost, faults); a proper exit marks it clean. A start
  after a cut-off session shows "Last session was cut off: ..." as a toast on the menu for 45 s and keeps it in `rush.crash`.
  It is there for the Firefox crash in the free camera. ASKED OF HIM: a screenshot of that line after the next crash, and the
  top entry of `about:crashes`. Read `firefox.md` first.

### Traps and lessons
- THE HUD'S DISTRICT NAME STAYS UP UNTIL THE NEXT NAMED DISTRICT. A fault he reported under "SPITFIRE COILS" was at the
  Blowhole, a kilometre and a half later, and was looked for in the wrong place. Ask for the metres, or use the free
  camera's readout.
- When he reports a fault, trace it to its cause before shipping anything: a cover (the fade) is not a fix. A fault of the
  same family found while fixing one is fixed then, not noted.
- Test the thing the change touches: the options build shipped a fault on changing the quality level because only the scale
  had been tried.
- Nothing in `updateHud` touches the page unless what it shows has changed (it was a tenth of a frame's script before).
- The trophy stage's camera was pulled back because tall trophies lost their tops (early December; carried, not re-checked).

### Not heard, not seen
- NOBODY HAS HEARD the lava's sounds or the roar on the assistant's side: there is no sound in the tools. The numbers say where
  the weight of each sound is and how loud, not whether it is believable. That is for his ears; the WAVs from
  `lava-takes` are the quickest way to judge a change.
- The sound burst fix: not confirmed by him in Firefox in so many words; he has not heard it since.
- The two-step load on a cold load. The HUD in a race since the trim: that BOOST sits in the meter, and that nothing he needs
  was in the hidden feed. The info box (seen in one screenshot, moved since, not looked at again). The menus on a real
  phone or tablet.

### Open, asked for by the owner
Nothing in this subject is open in `../../NEXT.md` except the Firefox crash line he is to send (above).

### Offered and unanswered
- The turning car on a single race's results (the cup's podium has it; the rows of a single race and of a cup round are one
  piece of code with still pictures, `_carImg`).

### The assistant's list, NOT his tasks
- What else Medium and Low turn off that softens the picture (anti-aliasing kind, texture filtering, relief, post steps) has
  not been looked at: compare High and Medium stills at 100 %.
- The launch sound is chosen by the feature's NAME in `Game._tick` (`/Cannon|Eruption|Bow Gun|Updraft|Catapult/`): a test on a
  name in shared code, one of the three listed in `../04-engine.md`, 6.2b. Not to be changed unasked.
- The rule that hides the line under a place's name hides the second line of EVERY announcement, so the line under the
  circuit's name at the start (laps and cars) and under the finishing place (cup points) is hidden too. He asked about
  "location popups"; whether he wants the other two back has not been asked.
- The shell reaches Google Fonts at start, while `../02-owner-rules.md` section 5 says no network at runtime. Not raised with him.
