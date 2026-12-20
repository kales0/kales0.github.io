# What the owner has said: standing instructions, decisions, and feedback

NOT EVERYTHING HERE IS A RULE. The owner asked on 14 December: "are you absolutely certain these are rules, not just things I
said when giving feedback, but rules?" The honest answer was no: the first version of this file listed feedback as rules, the
same mistake he had already corrected twice that day ("not sure if that is a rule, it just made no sense here").

So this file has three parts, and they are used differently:
- PART A, standing instructions: he said always, never, all maps, or it is how he has told the assistant to work. Follow them.
- PART B, decisions about one thing: true of that thing. Do not carry them to anything else.
- PART C, feedback: what he said while reacting to something. It tells you his taste. It is NOT a rule. Use it to make a good
  guess about the thing he was talking about; for anything else, ask.
IF UNSURE WHICH PART A REMARK BELONGS IN, IT IS PART C. Never promote a remark to Part A on your own reading.
"(carried)" marks an item that reached this file through summaries of earlier chats: the substance is his, the wording is not.

## PART A. Standing instructions

How to talk to him
- "talk less". Never refer to him by the time of day, never mention the time of day. (His saved preferences.)
- "I do not like repeating myself."
- TESTS RUN ON HIS PC, IN CHROME, NOT IN THE CLOUD. 19 December: "stop doing cloud tests I have a pc right here!!!" and
  "fucking what the fuck I keep saying use chrome!!". The cloud builds; every check (pictures, timings, tools' runs) is
  done in his Chrome on his card. Keep Chrome busy: queue the next check before doing anything else, and look at a running
  check every minute or so (a finished run must not sit idle). SCALE IT: many tabs at once (one circuit a tab), and subagents for work that can
  go in parallel. 19 December: "also why not using multiple tabs, why not testing in parallal", "and you can use subagents",
  "spin up many tabs many agents, maximize your effort". And: "if I say do it you DO IT".
- NEVER WAIT BY SLEEPING. 19 December, after a `sleep 280` between checks: "why are you sleeping for 5 minutes at a time why
  are you wasting MY GOD DAMN TIME" and "when I said delegate, do a dozen agents and dozen tabs in parallel". While checks
  run, read every tab's state at once and keep working (the next build, the review, the commit, the docs); give helpers the
  independent pieces (a dozen if there are a dozen); a check that has finished is read and the next queued in the same step.
- Short replies, bottom line first. (carried)
- Do not bring him technical trade-offs he cannot see: decide them. His words when asked whether the dash should be drawn
  one way or another: "the cockpit is mine what does that even mean, you made this entire game.. just make a decision here".
- Do not send previewing HTML files into the chat. (carried)
- Subagents: USE THEM (15 December: "we got limitless tokens again, get back to work and cut no corners do your job, and use
  subagents, and you know I will reject work below our quality level"). The coordinator stays answerable for every line a helper
  writes: read it, check it, and look at the result before it reaches him. "do checkins so I can commit".
- CHECK IN PROPORTION TO THE CHANGE. "there is a balance, you were doing liek 30 min of testing for every change before when it could have been a simple check, not
  full regression checks every time.. when I said lean.. but decided lean meant NEVER CHECK ANYTHING".
  The assistant has been wrong in both directions, and then a third time by swinging to "full checks every time" when he
  objected. What he wants:
  - a small, local change: the simple check that fits it. Load the place, look, one still, the one test that covers it.
  - shared code that reaches every circuit, or a big batch before a check-in: the wider checks.
  - never nothing, and never "I did not look". Economy means no wasted testing, not less care.

How to work
- REVIEW BY ANOTHER AGENT before calling anything done, 18 December: "if you think you are done you have another agent review
  your work and judge you cause I frankly don't believe you won't cut corners any more, we do this right or not at all, and not
  doing this is not a fucking option you got that- don't get in a endless review loop, so iterate a few times, if it is still
  slop log the situation and check in".
- NO REGRESSIONS, 18 December: "also don't you dare regress functionality, you can improve but I better not receive something
  worse off".
- ASK HIM to open or reconnect Chrome when the extension is not there; do not quietly switch browsers. 18 December: "again you
  never asked for it, but chrome is open for you now, you keep forgetting to ask".
- THE STANDARD. "you are forbidden from being like that you are useless to me if you cut corners or take cheap paths, why would I
  want a junior dev when I said you are supposed to be a 10x high tier super engineer?" No cheap paths: not in code, not in
  checking, not in documentation, not in an answer. When there is a proper way and a quick way, the proper way is the job.
- "find a way you say can't too much ... stop saying can't you are just being lazy". Said when the assistant claimed it could not
  look at video; an hour later it had fetched one and read it frame by frame. Before saying something cannot be done, try the
  ways there are. If one truly is closed, say what was tried and what is needed, not "can't".
  The same fault, his words: "this is like when you kept saying you can't see changes cause you just blatently refused to load
  up and look at those maps, why you so dimissive latelyt?" If a place was changed, load it and look.
- "you do not come back to me with I don;t know, you trace that code through". And when a fault of the same family turns up
  while fixing one, it is fixed then, not noted: "so fix it? stop being like I saw my code was shit but I thought hey this is
  fun lets keep it".
- FIREFOX, WHEN DEBUGGING. "you should ALWAYS refer to firefox behavior when debugging, I am testing primairly on firefox"; "I
  wanted you to reference firefox documentation and uniqu requirements ofr webgl instead of just igoring it exists"; "it si absurd
  when I have a issue and you keep saying cannot reproduce, but you just are not even thinking about firefox". And the balance,
  15 December: "you don't need to explicitly check firefox for every change we do, I need it working in chrome too. Just, when
  we are debugging a issue firefox must immediately be considered". `docs/shared/firefox.md`.
- Take real stills before claiming a fix. (carried) And: "like, you could? would be easy for you", about looking at a place a change touched.
- Do what was asked and no more: "I only asked engine, you seem to have darkened other things" (13 December, of a parked
  ship). Notes must not list the assistant's ideas as his tasks. (carried)
- WHAT HE SAYS ABOUT ONE THING IS ABOUT THAT THING: "that was rules for this ship, stop mistaking things as a project rule"
  (13 December). This is why this file has three parts.
- "you said you would grey them": something the assistant offered and he did not refuse is expected to be done.
- "just be very careful you don't get confused and think the old sourse is our current code".
- "you are supposed to be keeping our documentation up to date it is equally there for you as it is for other agents".
- DECALS AND TEXTURES BEFORE GEOMETRY (13 December; the log of that day records it as said in general): "I expect decals and
  textures to be used to keep our models' performance good, if you have been using geometry when a decal would have looked the
  same if not better, you better fix that when we do our next passes". And its limit: "it is important the decal versions are
  of similar quality to the original, that we don't lose too much".
- "Performance is king." Frame rate must not change behaviour. (carried)

How the code is shaped
- "can you stop editing all pipes at ocne the maps are all different we cannot be fucking up unrelated maps doing changes like
  this". Said about pipes. THE ASSISTANT'S READING, which he has not
  contradicted: do not change a look on circuits he is not talking about.
- "why are we doing stupid logic by type of track section ... as bad as all the other bad implementation issue you keep making
  where you attach things to tracks that shouldn't be" / "section based logic is dumb what if I chose to move a thing to
  suddenly be in a cave, would you edit the rule for that seciton and it fucks over every map?"

The quality bar (carried, restated by him on 11 December; fuller wording in the earlier notes below)
- Near photo realism, not arcade; real textures; no basic polygonal shapes; nothing paper thin.
- No faces the wrong way, no seeing through objects, no parts floating or disconnected.
- Mechanical things look functional; subtle lighting.
- No fire, smoke or exhaust as polygons.
- 14 December: "we've been going for high quality closer to realism feeling for textures and surfaces".

Said of all maps
- "boost pads are a gamy thing and should be neon holograms not mechanical or inconsistent"; he then checked "so no maps will
  have stupid geometry in place of boost strips now right?"
- "none of the maps with big open areas should be forcing ugly roads down the middle like this itr defeats the whole point, it
  should feel like a open area to drive and chose your own path"; "it feels like all the open areas of maps got roads forced
  into them, when I explicitly wanted open areas with no obvious road". (This overturns the early-December notes further down
  that ask for the ideal line to be marked with studs in open areas.)
- "the fun of a night map is it being kind dark but there being lights in the level design making it bright in areas, a general
  ambient brightness is lazy and terrible game design". He added: "maybe there is am middle ground it it was too dark but we
  went too far".

Every circuit has a story, and the props come from it (he confirmed on 14 December that this IS a rule)
- "this is a rule, every level needs a narritive and all prop decisions stem from it". Of the painted bands in Frostbite's chute:
  "it added nothing narritively and it made this section not fit with the rest of the course". Earlier, 12 December, of a
  rocket standing under a road: "this rocket is positioned to launch up THROUGH the road, makes no sense logically, always
  consider narritives when choosing prop placements".
- Each circuit's story is the first thing in its file (`circuits/<id>.md`, "The story of this place"). Before adding, moving
  or dressing anything, say what it adds to that story; if nothing, it does not go in. If the story is not clear enough to
  decide by, ask him: do not invent one.

Animals and crowds (he confirmed on 14 December that these ARE rules, after the assistant had filed them as feedback)
- ANIMALS MUST MOVE AS ANIMALS. "these are rules, you cannot halfass animal animations .. you keep giving me animals that are
  basically statues and it is pissing me off". Of Wake's whale: "not moving like.. at all.. just kinda bobbing, may as well be
  dead". An animal that only bobs, slides or turns on the spot is not done: it swims, walks, flies or breathes with its body,
  to the same bar as any model.
  HOW MANY FAIL: "honestly like 90% of the animals fail that ruel today you have basically not even tried to do them properly".
  "they may 'move' a little, but look stiff as hell, and not like real animals, you should be finding reference videos and
  doing proper movements, how do animal legs move, how do wings move, stop giving me slop". Reference first, always.
  So assume an animal in the game fails until it has been looked at in motion and passes. The three he named (Wake's whale and
  serpent, Frostbite's mammoths) are examples, not the list. See `shared/animals.md`.
- CROWDS AND FIGURES ARE NOT HUMANS ONLY: this world's people are many species (he asked for aliens among Frostbite's skaters).
  Where it began, 12 December: "this is a scifi narritive, so the crowds of people and spectators in maps needs to include an
  assortment of aliens too of various designs, humans are fine but their clothing needs to be scifiy".

His call only, not to be changed unasked (carried: things he has said are his to decide)
The car's shape, colours and cockpit nose. Speed lines and motion blur. The boost flash. Deeps' shaft walls. The lava lake's
pattern. Solstice's ringed planet. The avalanche's design. The town street's width. Cinder's vents in the road. The design of
Starfall's freighter.

- HELPERS (subagents) RUN ON OPUS. Restated 15 December after nineteen helpers had run on Fable: "were the subagents used
  earlier opus or fable subagents, cause my prior instructions was to use opus subagents".
  And at once after: "well it can use a fable subagent if a task is complex enough it would need it but opus should be used
  generally". So: Opus by default; Fable only for a task hard enough to need it, and say which and why when launching it.

## PART B. Decisions about one thing (true of that thing only)

- HUD: remove trick popups, combo and score, the boost key reminder, the player list, the description under location names;
  put BOOST in the meter. "the code can stay at this time ... but these ui bits gotta go".
- Options screen: dynamic resolution on/off; super sampling on/off when dynamic is on; a render scale choice when it is off;
  a row the game labels "Lower quality to maintain performance"; blur, bloom and shake on/off; no speed units; an info box for what each quality does.
- Launch ramps: holograms with chevrons, as the old ramps had; he is open to better holograms ("I am open to ideas").
- Solstice: the monoliths go; the barrel's wall tinted, "forcefield or glass".
- Wake: tunnel ice is ice, not glass, and clear from inside.
- Frostbite's avalanche: the old build's style, then wispy, then the old fade; whiteout at the old strength; fog clears with
  the roof. Current state in `circuits/frostbite.md`.
- Headlamps by day follow "some measure of brightness for a area", not the kind of section. Baked or runtime: "you decide the
  best path". BUILT on 15 December as a runtime measure of the picture: `issues/headlamps-by-brightness.md`.
- Frostbite's whiteout and the lamps: "the headlamps would be hitting the snowy fog so visiblity will be bad regardless"
  (15 December, when told the day lamps light in the whiteout). And: "the avalance darkens the tunnel".
- Car wakes in water (15 December, when the assistant filed them under one circuit and then under rendering only): "car wakes
  in water is from Rapids", then "like other maps may get water so it is not rapids only". So: how the wakes work is a shared
  mechanism (`shared/water-lava-ice.md`); that Rapids uses them, and how they should look there, is in `circuits/rapids.md`.
- `rush-old.html`: a visual reference through his screenshots; he chose not to give its code: "I did not give you the code
  cause I was afraid you may get confused what is current code vs old"; "we maybe did asthetic changes for a reason, still it
  can be a good reference sometimes".
- Lettering is an invented alphabet. (carried; where he said it is not known here)

## PART C. Feedback (his taste; not rules)

- Arches and rings (said of Frostbite's great ice arch, but in general terms; ask before treating it as a rule for all maps):
  "it is fine as long as they are not floating arches, I do not like arches floating in mid air, and we overuse circles to jump
  through".
- Solstice barrel wall with a staggered lattice: "you made it feel liek brickwork with the grid".
- Dim rings: "I suspect these rings are much dimmer then they used to be ..we need to check for other rings and spots we likely
  dimmed too much". A request to check, not a rule that everything be bright.
- If the chute's walls were to show layered ice: "it needed much better graphics".
- The title sound burst: "it should be hard impossible for other sounds to occur by design in the code at that stage"; "why
  not just.. not play them, have them entirely off, not just muted".
- Countdown timers on set pieces "are dumb". Added lights in the avalanche "are bad, the point was the avalance reduces visiblity".
- The lake: "it should not have a secondary texture trying to force road visibility".
- An explanation that did not explain what he could see: "your explaination does not explain the bright rings".
- On a changelog as documentation: "full logs of every change is a dumb way to establish our core goals and functionality".
- "Not earth", softened (12 December): "don't force the 'not earth' too hard for everything, there can be some similarities -
  but like the fighter jets could be spacey".
- On designs that resemble something he showed (13 December, of the interceptor): "legally distinct means similar is allowed,
  just don't try to duplicate things".
- At 10 % of his tokens on 14 December: "just focus on priority things, and save checkpoints before working more". Overtaken on
  15 December ("we got limitless tokens again"); the habit of checking in often stands ("do checkins so I can commit").
- 10 December: "do a code cleanup and optimization pass once ALL other tasks are done". No note says it was closed; the review
  of 11 December had code and performance as its first part. Listed in `NEXT.md` as a question for him.

---

## Earlier preference notes (early December; notes, not laws)

WHERE THESE DISAGREE WITH PARTS A TO C ABOVE, THE PARTS ABOVE WIN: they are later and in his words. Known to be overturned or
out of date, checked on 15 December:
- "the ideal line marked on the ground" / "show the ideal line with studs" in OPEN AREAS: overturned by his open-areas words
  of 14 December (Part A). Guide studs elsewhere on the road stand.
- "Flames are particles (`FLAMES` in `Shows.js`)": fire on props is soft fire now (`world/props/softflame.js`); the rule that
  fire must look like fire stands. See `shared/rendering-and-shaders.md`.
- "a name and a one-line blurb" for sections: names only since 14 December (Part B, HUD).
- "No records on the main menu": the menu's records line now holds only the camera toggle (`UI._refreshRecords`).
- Guide studs on Mirror Lake: gone (his open-areas words). The strings of lanterns on masts still cross the lake road
  (`Frostbite.js _lake` calls `_garland`); he has not spoken of the strings.
- "The avalanche ... covers the whole chute": overturned by his three stretches of 14 December (`circuits/frostbite.md`).
- `tools/near-audit.mjs` (named below) does not exist in `tools/` today.
- "No network at runtime" (section 5): `src/ui/index.html` links two font families from Google Fonts, added with the
  fonts-first loading he asked for on 14 December; the game runs without them (ten-second fallback). Whether the faces should
  be carried inside the file instead has not been put to him.

## 4. Owner's preferences (notes, not laws)

**Circuits (from play-testing the Crossroads Cup)**
- Forks must be visible from a distance, with a straight before them, and the two roads must look joined.
- No solid white lines where roads merge (the walls are white). No gap at the tip of a merge.
- Open areas: wide, long, bending, with a story, and the ideal line marked on the ground.
- Moving obstacles: big, slow, obvious, and of the world they are in. These are alien worlds: nothing goofy or
  Earth-sporting (no curling stones on the ice; mammoths are right).
- Light beams must not pass through the road: a searchlight only stands where the whole beam has clear air.
- Nothing may float unexplained (strings of flags are held up by hover-buoys) and nothing may clip through the road.
- The edges of jumps need visible thickness.

**UI and copy**
- Don't state the obvious. Players are not stupid; explanatory lines get removed.
- Don't show things that don't exist. No "coming soon", no unbuilt items.
- Don't repeat information: two screens or two labels saying nearly the same thing is a flaw.
- Prefer pictures to text where a picture distinguishes things at a glance (car buttons).
- Things should feel present and animated: staggered entrances, slow pulses, live 3D.

**Tracks**
- Seen from above, a circuit should not look square. Real motorsport circuits are interestingly
  shaped; ours should be too, rather than four legs joined by right-angle corners.
- A circuit should not have long flat stretches. Bumps, banking, climbs up walls, upside-down
  runs, jumps, switches and flips throughout.
- Fantastical set pieces are the point: loops, corkscrews, wall and ceiling driving, pipes,
  launchers, big jumps.
- Nothing may clip. Scenery, terrain, supports and cloth must not pass through the road, and the
  road must clear itself. When something clips, removing or repositioning it is fine.
- Roadside scenery should not be a collection of statues (see "Life in the world").
- Each district should read as a place with a story, and the surroundings should be dense.

**Cars**
- Each should be clearly its own shape, but clean: similar overall dimensions, no thickets of
  spikes and antennae. Mechanically plausible (axles reach the wheels). Each needs something
  that glows at the rear so it can be seen on dark maps. Cockpit views must be unobstructed.

**Performance**
- Performance is king. What is on screen always has priority over anything being loaded.
- Hitches belong behind a loading screen, not in front of the player.
- Dense scenery and crowds are expected to be batched (instanced), not drawn one by one.
- The owner's PC is high-end and the game runs well there; the concern is lower-end players,
  so everything needs a cheaper tier.

**Cameras**
- Camera shake is a first-person speed effect. Cinematic cameras that watch the cars from
  outside (the menus) must not shake; it looks unnatural from the side.

**Working with the owner**
- Keep replies short and lead with the result.
- Be plain about what has not been tested on real hardware (section 8).
- Offer a view when asked "you're the expert", then just do it properly.

Added in the Crossroads play-test rounds (all from the owner, in their words where it matters):

- **Boost identity.** Nothing on the road may look like a boost strip unless it is one. No moving white arrows for guidance, no arrows on side roads. Guidance is small lights set in the road (`_buildStuds`), in the world's centre-line colour.
- **No road-car paint.** No double centre line and NO PAINTED LANE DASHES AT ALL (13 December, section 4bk: "more painted dashed lines are weird for a race track to have"); the centre is lights. "This is a race track."
- **Open areas** are wide, long, curved, have something going on in them, and show the ideal line with studs. Things that move in them are big, slow and belong to the world (dragons, mammoths, lava crabs, haulers). Nothing goofy, nothing borrowed from Earth sports, no pinball.
- **Splits and merges** look like one road: no median, no white line, the gap comes to a point, and a straight leads into every split so it can be read from a distance.
- **Slaloms sweep.** Wide curves for the speed, never cramped. **Corkscrews are rationed**: the first Crossroads circuit may have them, the others not.
- **Full pipes** carry boost strips on walls and roof only.
- **Jump lips and landings** have visible thickness. Strings of flags are held up by something.
- **Section names** appear small at the left edge, never mid-screen.
- **Menus:** on touch nothing is ever shown selected (a tap flashes the hover colour); with a pad or keys nothing is selected until the first move; Grand Prix is gold on load. No records on the main menu: best laps and scores belong to the circuit and cup screens. A cup's trophy is the one won at the difficulty currently chosen (`records.cupsBy[difficulty][cup]`).
- **No characters that a platform may draw as emoji** (arrows, ticks, triangles): CSS shapes only.
- **Results** carry a waving chequered flag; **the podium** has live cars, ribbons and fireworks (`ui/Fx.js`).
- **Headlights** are faint and soft, never a solid cone. **The cockpit must match the car** seen from outside: no pillars the body does not have.
- **Nothing in the road at the start.** Obstacles belong further round the lap, never in the first stretch after the grid.
- **Width should vary.** A cannon's barrel or a lift's track narrows to two cars; open areas are four times that. A lap at one width is dull.
- **If it is meant to be fire, it must look like fire.** No glowing cones. Flames are particles (`FLAMES` in `Shows.js`); the same goes for snow, smoke and water: no round blurred dots standing in for a material. Shapes are torn, stretched along their motion and uneven.
- **An open area can carry a real bend** (Mirror Lake turns ninety degrees and then forty-five back) with the hazard placed where going straight on takes you. One big, irregular hazard beats five small round ones.
- **Ice is ice:** translucent, textured, with thickness at a broken edge. Not a solid colour and not glass.
- **The geode cave keeps only its creatures.** No cones or pillars in the road there.
- **Bare grey structures get light:** neon, lamps, lit decks (the Gravity Lattice).
- **Menu rows must read over a dark scene.** The main menu shows the chosen car, turning, burners lit; tapping it opens the garage.
- **Score screens are quiet and calm.** Once the flag falls the car and everything round it fade to silence over a few seconds and the music comes up; menu sounds and the fanfare stay. Behind the scores the car is filmed (three camera set-ups, changed every seven seconds) with no HUD, section names or stunt call-outs. Escape does nothing there: it must never be possible to lose a score screen.
- **Background mountains are not cones** (the fire world has the pyramids), **not spikes, and not a few giant flat facets.** They are real terrain: large, organic, lopsided (a long back, a crest or table, a face that falls away), shaded with snow and banded rock like the hills near the road. Low-poly is the style; crude is not.
- **Nothing hangs in the air unexplained, and nothing is a half of something.** Rings in jump gaps are whole circles; strings of lights hang in their own curve from hover-lamps; a lit tip is built on the spike it belongs to. Repeated props come in several shapes (four kinds of ice spike).
- **Jump gaps move.** Each world's rings do something of their own (the serpent turning with its tail in its mouth, an ice ring that breathes, a hoop of basalt on fire, a station ring with a second tumbling inside it), and all of them flare and throw off sparks when you go through.
- **The avalanche starts once you are inside the chute**, never on the approach, and covers the whole chute.
- **Creatures behave like creatures.** They do not all face or move the same way, they stop sometimes, and they are animated properly (the cave's crabs walk on planted feet, turn to face a car and raise their claws). Fliers keep to believable speeds for their size, never hang motionless beside the car, and never pass through scenery. Nothing prototype-grade: if it moves, it is rigged.
- **The geode cave** has its crabs in the road and nothing else, and big geodes hanging from the middle of its roof.
- **What you drove through on the old lap, you still drive through on the new one.** Wider and higher roads push scenery out into the backdrop; bring it back to the road (the Gardens' mushrooms stand on drifting rocks beside the Crossroads lap with their caps over it; the cave's crystals hang low over the line now that its walls are forty metres off). `tools/near-audit.mjs <old> <new>` lists the districts where the new lap has lost what stood close.
- **Put the scenery worth looking at on a calm stretch**, not beside a loop where nobody has an eye to spare (the mushroom avenue runs from the Lantern Parade to the first Trinity loop and down the Serpent Run).
- **Searchlights lean, sweep slowly and fade out along their length.** Nothing in the sky stands dead vertical or stops at a hard end.
- **Decoration must sit in the world's light and palette.** A pure black line or anything that looks unlit reads as a glitch. Strings of lights are sparse (one every 60 m at most). **Do not swap a thing the owner asked to have improved for a different thing**: improve it.
- **Effects keyed on a prop name must check the world.** Prop names like `gantry` exist in every world; the fire table attached the lava gantry's brazier flames to all of them, so every other start line had two fires floating over it. `FLAMES` entries now take a fourth field naming a prop only the right world has.
- **The driver's-seat effects are for the driver's seat.** Speed blur, the boost's colour split and pinch, and the streaks are switched off whenever the film-crew camera has the picture after the flag (`seat` in `Game.js`): left on, the car being followed was drawn doubled.
- **One effect, one implementation.** A car shown with its fire lit (garage, main menu, winner's step) goes through `UI._burners`; the menu preview first had its own static version and the owner noticed at once.
- **Ground under everything that grows.** The mushroom avenue of Solstice Circuit II was first hung on drifting rocks in a row along the road over open sea; it is now two headlands (`_island`, in `Solstice._xeno`) that rise to carry the road, with the same scattered planting as the rest of the Gardens and big ones beside the road at irregular spacing.
- **Arches are rock, not bent tubes**: `archGeo` in `Geo.js` (thick flaring legs, thin crown, ledges, flat faces coloured by bed) makes the canyon arches of Solstice. The ice arches were changed with it unasked and put back (stone-looking arches on an ice map), then improved as *ice* at the owner's request: `Frostbite._iceArch` keeps the half ring but gives it the lake's translucency and frost texture (`frostTexture()` in `TrackMesh.js`, shared), a fresnel edge, fluting, heavier feet and icicles; one instanced draw. Lesson: **change only what was asked for, and ask before carrying a fix over to something similar.**
- **Mirror Lake's ice starts where the road runs onto it.** `TrackMesh._isLake` takes in every ice row joined to the lake, so the long approach and the run ashore are the same frosted, cracked sheet (they were plain polished ice, and the change part-way across looked like a mistake).
- **The ice world's sky has no cumulus** (`clouds: 0` in the `aurora` preset): only the soft high cloud and the lights. The owner found the heavy clouds grainy there; the other skies keep theirs.
- **Icicles hang point down and are part of the ice they hang from** (same mesh and material as the arch). The old ones were separate glowing cones, point up.
- **Nothing drivable goes below y = 0.** The world's ground sheet lies there and hides whatever is under it from above: the under-ice road ran at -3.5, so its ramp vanished as you looked down it and the hole in the lake showed ground, not road. It now runs at +1 (7 m under the lake). The space under the ice has side walls all the way up the ramp and a wall across its upstream end; drive every route **backwards** as well as forwards when checking it. The 'fish' down there were five glowing blobs and read as floating dots: gone under clear ice.
- **Per-circuit haze**: a theme may carry `haze: { color, density }`, which replaces the sky preset's fog (`Graphics.applyPreset(p, haze)`). Frostbite Peaks II has it (0.0013): the owner found the ice map too clear and sunny.
- **Flocks must not stack in one patch of sky** from where the player first sees them: three firebirds hold the crater a third of a turn apart, the rest have circuits elsewhere.
- **Nothing hangs over a run of bumps.** Rollers exist to throw a boosting car into the air, so no flags, lights, gates or arches go above them or above the landing after them. `SceneryBase.airborne(u)` answers the question; `_bunting` and `_garland` ask it. `tools/ray-audit.mjs <track> <u0> <u1> 2 -1 up` lists whatever is over a stretch of road and how low.
- **Nothing spins through the racing line.** A ring you fly through may turn in its own plane, never tumble: the space rings' inner ring used to swing end over end straight through the car.
- **Obstacles are props too.** At obstacle scale (5 to 9 times) two boxes read as two boxes. The freight stack and the tug are built from a detailed `container()` (ribs, frame, door bars, band, lit tag), with lift pods and rings of wash instead of glowing cones, and a thin ring of light showing the room they take.
- **Hanging things are never all plumb.** Every ceiling geode is turned about its own axis and leans; the biggest are a separate tiered design (`chandelier_a/b`: corolla, second ring, heart of three with budding shards), not the small spray scaled up.
- **Showmanship: one set piece per Crossroads circuit**, set off by the player's approach, thematic to that world, and never the same idea twice. The bar is "would a studio ship this", and fast: see section 6, *Set pieces*.

## 5. Hard constraints

- One self-contained HTML file. No external assets, no network at runtime.
- No copyrighted characters, music or branding.
- A circuit is not done until its autopilot laps all pass (`tools/sim-test.mjs`).
- Saved data must survive changes: migrate records rather than dropping them.

- A TASK TO TAKE DOWN GENERAL LIGHT IS NOT A TASK TO DIM LIGHT SOURCES (16 December). The 16 December lighting work asked for
  less fill and ambient and light from sources; n2 dimmed the lava and n3 lowered Dreadnought's exposure, the opposite of the
  instructions, and both were put back. Not a standing rule on the lights themselves: light levels are subjective and may be
  adjusted later. He: "lava is a light source, we got into this situation cause you lowered all the light sources and raised
  ambient light, why would you reduce the lava brightness?"; then "as a rule it is subjective we may need to adjust lights
  later, just for the task you were on dimming lights was the opposite of theinstructions".

## Added 16 December (his answers to the animal batch; full text in archive/owner-words-2026-12-14-and-15.md)
- REPOSITION, DON'T REMOVE: "we should not just be removing things that are poorly placed, we should reposition them to not
  be poorly placed" (said of Frostbite's floodlights, which a helper had cut out of the avalanche's path).
- THE CAR REFLECTS THE SAME EVERYWHERE: "same reflection setting for the car, we don't fuck with it just because lighting
  conditions are different". A world's lighting may change; the car's reflection strength does not.
- GOOD FROM EVERY ANGLE: "people may see these from angles other then driving including the cinematic chase cameras, so we
  just need it good from all angles" (said of the Cinderback; true of anything the chase cameras can see).
- BELIEVABILITY IS OURS TO DELIVER: "it is on you to make these look believable, if you know it should not be so square then
  do better don't ask" (said of the wyrm's wing). A known flaw in how something moves or looks is fixed, not asked about.
- TEST THE ACTUAL THING, ALWAYS. A check that only proves a page loaded is not a check: look at the change itself, on his
  card, from where it is seen (the moon glow means pointing at the moon behind cloud on each circuit it touches). His words
  (16 December), after a "quick" check that loaded eight circuits and looked at none: "if you took my 'be quick' as
  permission to do NOTHING you are way off, you must test the actual thing, just stop being quick be correct, be better then
  correct, be perfect, better then perfect, I expect to get excellence the like of which people have never seen, you must do
  good work". His card (RTX 3080 Ti) is the place to look; several tabs at once are fine ("or 8 tabs, just get it done").

### Fix the system, never add a special case (17 December)
"I hate when you don't implement the code properly"; "why do we even HAVE a always on flag, the code should just see it is dark
cause night and go on". When shared behaviour is wrong in one place, the shared code is fixed so it is right everywhere. A
flag, override or per-circuit exception that papers over it is not a fix, not even for now.

### Professional solutions, no corners cut (17 December)
"don't assume I need some shit solution my goals for this game are boundless, we will be pushing graphics far beyond what we
have now using every trick ever done for a multi million $ game ... need code to support it, but we also expect excellent
performance". "stop cutting corners". Design for the standard a large studio would ship, and for what will be built on top of it.
"you cannot go against my stated goal cause it is 'faster' to implement, I don't care if it takes you 6 months working non stop"
(17 December). Time and effort are never a reason to ship less than the proper solution.

### Think in modern technology (17 December)
"always be thinking of modern technologies and how they could add to our game". His list and the platform's limits are in
`shared/technology.md`; any system designed, rebuilt or fixed is checked against it.

### Assets will come from files too (17 December)
"know this is a real game, I may someday be using models, sounds, texture provided, we cannot assume only models represented
as code in future". Every system is built to take imported models, textures and sounds as readily as code-built ones
(`shared/render-architecture-plan.md` 2b).
