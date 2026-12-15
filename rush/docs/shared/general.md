# Everything else that is not about one circuit

## Now

Distilled on 15 December 2026 from every note that the sorting script had put here (all read, none left below). Edit this in
place when something here changes. The raw notes by day are in `../archive/`.

This file had been the script's catch-all. Nine notes in ten did not belong in it: they were about Obsidian Deeps, about one
other circuit, or about a subject that has its own file. They were taken out and handed to those files. What is left is what
holds for every circuit and has no other home: how far a remark of the owner's reaches, the crowd, what every model is held
to, the rule about things in the air, what "legally distinct" means, the one model two circuits share, and the traps of the
prop kit that every model is built with.

### Where the other subjects are (look there, not here)
- Adding, moving and deleting circuits and cups; what a missing file does: `../03-circuits-and-cups.md`.
- The road mesh, routes, scenery machinery, background preparation, debugging switches: `../04-engine.md`. Set pieces:
  `../04b-set-pieces.md`.
- Tools and tests: `tools-and-testing.md` (the generated list, `../../tools/README.md`, is stale). Looking on his card, and
  helpers: `review-on-his-card.md`.
- Frame cost, far versions, build steps that must not hold a frame, worker threads: `performance.md`.
- Shaders, sky, clouds, fire: `rendering-and-shaders.md`. Water, lava, ice: `water-lava-ice.md`. The road's look, pads and
  pipes: `road-pads-pipes.md`. Menus, pictures of circuits, sound: `ui-hud-audio.md`. Animals: `animals.md`.
- The owner's folder, the git repository one level up and its `.gitignore`: `../05-working-method.md`.
- Older documents in the project folder, none of them current: `AUDIT.md` (the measured state of the code on 8 December),
  `REVIEW.md`, `NEXT-archive.md`, `review/` (helpers' logs and prop sheets).
- `REVIEW.md` is the record of the review he asked for on 11 December, six things in his order (as recorded there, not a
  quotation): coding and performance problems; props in places that make no sense for what they are; notes on where a lap
  flows oddly or is dull; every prop judged (a sketch or properly built, should it move, does it, is the movement any good)
  and the worst rebuilt; the menus on a phone and a tablet; and afterwards everything's position checked again, moving
  things especially. It is a first pass of that date and says what was left.

### How far a remark of his reaches
- "that was rules for this ship, stop mistaking things as a project rule" (13 December, of Starfall's freighter). What he says
  about one model, circuit or effect is about that one. Only what he states as general is general: `../02-owner-rules.md`
  says which is which, and when unsure it is feedback, not a rule.
- The same day he asked for the parked ship's engines to be darker and two other parts of her were dimmed with them. Do what
  was asked and no more (his words on it belong with that ship, in `../circuits/starfall.md`).

### The crowd (every circuit; `world/Crowd.js`, `SceneryBase._buildCrowd`)
His words, 12 December: "this is a scifi narritive, so the crowds of people and spectators in maps needs to include an
assortment of aliens too of various designs, humans are fine but their clothing needs to be scifiy .. the people I saw in the
stands looked too basic stick figury and all human"; then "maybe some short aliens too.. look at starwars for inspiration but
legally distinct". On 14 December he made it a rule that figures are never humans only (`../02-owner-rules.md`, Part A).
- Nine kinds of spectator, all the game's own designs, mixed seat by seat: a human in a flight suit (helmet with a lit visor
  or bare-headed, some with a pack), a tall grey, a four-armed brute in a breastplate, a robed one with a beard of tentacles,
  a machine, a slug with eye stalks, and three short ones: a snout (horns, goggles, trunk), a bird in a poncho, a cart (three
  wheels, an eye on a neck). `crowdKinds()` returns them.
- All are built on one frame so one shader moves them (feet at 0, facing +z, shoulders at (±0.2, 0.98), a second pair at
  0.76 for four arms). A corner's colour says what it is (cloth takes the seat's colour; hair, skin, lights, gear, metal and
  hide are coded) and its `aSurf` says what part it is (arms 1 to 4 swing, 5 stirs, 6 to 8 are worn by some). The shader
  pieces are `FIG_DECL`, `FIG_WEAR`, `FIG_CHEER`, `FIG_COLOUR`.
- Spectators face what their stand faces (`crowdYaw`) or the nearest road. Which shape each is drawn with goes by how tall
  he is on screen (`_crowdCull`): the full figure over about 20 pixels, a plain shape down to about 8, a speck under that,
  nothing when a person would be under a pixel. (An earlier note gave fixed distances, 100 m and 1200 m: the code no longer
  works that way.)
- STILL HUMAN ONLY: `skater()` in `Crowd.js` is the human, arms out, in a stride, and it is what skates on Frostbite. That
  breaks his rule; it is an open item of his in `../circuits/frostbite.md`. Other figure-makers have not been checked.

### What every model is held to (his words, 12 December)
- "I saw the windmills had malformed geometry in motion .. things with animations need to be checked in motions and verify
  the model changes work with the animations".
- "a house had some overlapping bits that seemed to have the tris fighting and flickering.. you need to try to ensure we
  don't have issues like that".
- "ensure faces are projecting the correct way and we don't have see through sections on objects unintentionally".
What exists for each (details in `tools-and-testing.md`):
- In motion: `MOTION=1 node tools/prop-sheet.mjs <circuit>` draws every prop whose shape moves, four times 0.9 s apart.
  A shader animation such as `turn` moves whatever lies in a slab of space, so a part that strays into the slab goes round
  with it (the windmill's bracket ends did). A still does not show this.
- Fighting faces: `Geo._settle` runs when a prop is built and grows the later of two parts that share a plane by 1.4 to 3 cm.
  A prop made one unit long and then stretched is measured as stretched; `s._settled = true` opts a prop out. Glow is drawn a
  hair nearer than what it sits on. `tools/zfight.mjs` measures what is left (it compares one face's middle with the other
  face's plane).
- Faces the right way: `tools/inside-out.mjs`.
- Shapes that are easy to get wrong: a hip roof is `hipGeo(w, d, h, ridge)` in `world/Geo.js`; NEVER turn a shape 45 degrees
  and stretch it in one `add`, because scale is applied first, in the shape's own frame, and the result is a rhombus. Fire
  is never a cone, and since round 17 it is not polygons at all: a prop's fire is soft fire (`world/props/softflame.js`;
  the kit's `flameGeo` tongue is still in `Geo.js` and nothing calls it). More in `../../CLAUDE.md`, under its heading on
  building a model.
- `Geo._settle` IS NOT FREE OF SIDE EFFECTS. It finds faces of different parts in one plane, or under a centimetre apart,
  looking the same way, and grows the LATER part 1.4 to 3 cm on that side. On a thin part that is a big change:
  on Dreadnought 94 of 1,939 thin parts grow by over a quarter, up to 2.6 times (measured in round 17). `#settle=0` in the
  address switches it off, `1` is today's, `2` is a trial that moves a thin part out WHOLE (none grow). Making 2 the rule
  touches every model in the game: it needs a props sheet of each circuit before and after. In round 12 it was also seen to
  turn thin boxes inside out (by the notes; not re-checked).
- A far version of a prop is the near one's shape, simplified, not a different object. A prop over 30 m with 40 or fewer
  placements keeps its near shape out to nine times its size, at most 900 m (`lodAtOf` in `world/Scatter.js`).
  `FAR=1 node tools/prop-sheet.mjs <circuit>` shows near and far side by side.

### The prop kit: traps that have each cost a rebuild (`world/Geo.js`, `world/PropDef.js`; checked in the code)
- `s.box(w, h, d, x, y, z)` STANDS ON y: its foot is at y and its middle at y + h/2. `s.beam(w, h, d, x, y, z)` is the box
  centred on its own origin, for struts that are turned. Check this first whenever something sticks up or hangs low.
  (`s.cyl` stands on y too unless it is tilted.)
- A PART ADDED WITH ONE SCALE NEGATIVE is mirrored, which turns its triangles over. `Geo.add` turns them back itself now
  (`tools/inside-out.mjs` found Frostbite's trestle braces drawn from their far side only).
- A `glowAnim` IS A SECOND MATERIAL WITH ITS OWN MOTION: it does not move with the body. On a prop whose body bobs or spins
  (`anim: 'bob'`, `'spin'`) the lamps were left behind in the air or stood still while the shell tumbled. So Starfall's hauler
  and drone and Dreadnought's mine carry no `glowAnim`. Found on the motion sheet of 12 December.
- NO `anim` REACHES A MOVER. A thing moved by code (`SceneryBase._mover`, which every sliding obstacle goes through; the
  bodies and wings of `_flyer` the same) is drawn with the plain prop material, so the shader animation its definition
  names is not applied. Frostbite's `x_mammoth` says `anim: 'waddle'` and does not waddle.
- The kit's glow is OPAQUE: never use it for something meant to be seen through (`../04-engine.md`, section 8).
- A prop's NAME decides how the clash step treats it (`world/Declash.js`): a stand named with "berg" was ranked as rock.

### Nothing is in the air without a reason that can be seen
His words, 9 December, when the float check was being rewritten: "wouldn't you want to check the bottom of the prop is flush to
something? it could be other props or the road .. (unless the prop is narratively allowed to fly or hover, and since this is
alien planets some things can) (but then it needs visual cues and even some movement to explain it is flying or hovering.. it
needs a story)".
- So every solid thing touches something: ground, water, a road, a building, or another prop that itself touches something.
- The one way out is declared and visible: a prop definition says `air: 'lifters underneath'` (`world/PropDef.js`) and must
  then also have `anim`. What a show moves is listed for a person to judge.
- `node tools/float-audit.mjs <track>` holds every prop and every one-off mesh to this (about 3.5 minutes a circuit when it was
  written). Terrain meshes are tagged `userData.land` so the land is not taken for a thing standing on it.
- WHERE IT STANDS: clean on all eight circuits on 12 and 13 December, the big ones in strips (`tools/float-band.mjs`). Not
  run since the review rounds of 13 and 14 December changed and added props (`tools-and-testing.md`).

### Original designs: "legally distinct"
- "legally distinct means similar is allowed, just don't try to duplicate things" (13 December, of the interceptor).
- "don't force the 'not earth' too hard for everything, there can be some similarities - but like the fighter jets could be
  spacey" (12 December; from the day's raw log, where this file's notes only carried the heading). The helpers' brief after
  that read: things stay recognisable, quality first, light touches of this universe; craft that fly are space craft; original
  designs only. That brief is the assistant's wording, not his.

### The interceptor (one model, two circuits: `world/Interceptor.js`)
`interceptor(s, g, { far, gear, pal, flip })` builds Solstice's `jet` and `jetfly` (`world/Props.js`, palette `solstice`) and
the fleet's `fighter` and `fighterfly` on Dreadnought (`scenery/Broadside.js`, palette `fleet`, nose to +z: `flip`). `far`
is the same builder with less in it (2232 triangles near and 1060 far when it was built, by the notes). The palettes are
`INTERCEPTOR` in the same file; a palette carries the drive's colour too: blue on Solstice, magenta for the fleet.
`interceptorPlumes(pal, flip)` gives the drive and vernier plumes for a craft in flight, drawn by `render/Plume.js`. She is
12.8 m across and 14.5 m long. What the owner said of it, 13 December, is about THIS craft:
- of the first one, a white dart: it did not have the feel of the fighters he had shown (not a direct quotation);
- "I wanted forward swept wings";
- of a second try with a narrow body and tall shoulder fins: "design 1 was closer .. you simply changed too much";
- "the wings should be angled downward toward the ground";
- "the tails you added are way too big";
- "I intend to have these flying around later so consider how the landing gear can tick up clean too and how engines would
  look when on".
What is built: one broad blended skin lofted across the span, a spade nose, the leading edge running forward along each wing,
wings leaning down to their tips, a small canted fin over each tip, a slot drive with two verniers. Parked (`gear`), three
legs with skids fold out of bays; with `gear: false` the doors shut flush and the drive is alight. Both flying forms are
placed now: `fighterfly` patrols on Dreadnought and `jetfly` flies on Solstice (an earlier note said `jetfly` was not yet
placed; the code places it). The two rejected fighters are kept in `attic/` (`jet-dart-r7.js`, `fighter-r8.js`).

### Lessons from mistakes that can happen anywhere (the assistant's)
- EDITING A SOURCE FILE BY SCRIPT: anchor inside the function being changed. `const geo = yield* this._loftSteps(st, (i, s) => {`
  occurs twice in `scenery/Deeps.js`; an edit anchored on the first occurrence once deleted 980 lines.
- A replacement string that ends in a `//` comment, put into a one-line edit, comments out the rest of that line. Put comments
  on their own line.
- A failed build must not look like one that worked: `tools/build.mjs` ends in `BUILD FAILED`, removes the output and exits 1.
- LOOK CLOSELY, FROM THE SIDE, BEFORE SAYING A THING IS THERE. A trough built inside out once showed nothing at all and was
  reported as built from a small far still.

### Not verified
- Everything above about how the crowd and the interceptor look was judged from stills in the cloud renderer. None of it was
  re-looked at on 15 December; only the names and numbers were checked against `src/`.
- Whether the float check is still clean on any circuit: it has not been run since 13 December.

### Open, asked for by the owner
Nothing that is only here. His open work is in `../../NEXT.md`.

### Known faults nobody has asked about (the assistant's list, NOT his tasks; as noted on 13 December)
Checked against the code on 15 December only where it says so; the rest are as noted then.
- Whether `Geo._settle` should move thin parts whole (`#settle=2`, above): a change to every model, never put to him.
- `Occupancy.free` refuses every spot within 25 m to 48 m of a raised road, so it cannot be used to place things beside one
  (use what a ray straight down hits, and `Scatter.anyNear`).
- `__review.find` and `__review.props` (`game/Remote.js`) read only the near copies of a square that has been split.
- `grasstuft` is lit and has no straw colour (in the code: the cells `tuftgreen` and `tuftstraw` exist in
  `render/DecalTex.js`, and the tuft in `world/props/plants.js` still uses `grasstuft`). The stencil alphabet is crude.
- Every prop with a hand-made `far:` in a light batch is drawn far now, and nobody has looked at all of them.
- TAKEN OFF THIS LIST, cured in the code: landing trusses that did not reach their supports (a pier now stands under every
  landing that is high over open ground: `world/Extras.js`), and the decal kit's `stud` and `lamp` not being used on gantry
  feet and board lamps (they are).
