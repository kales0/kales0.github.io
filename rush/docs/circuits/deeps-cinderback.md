# Obsidian Deeps: the Cinderback (the lava turtle; part of `deeps.md`, read that first)

## Now

Everything about the creature in the lake: what the owner said of it, what stands, how it is built. Split from `deeps.md` only
for size; the circuit's story, its rule and everything else are there, and the market is in `deeps-market.md`. Edit in place;
nothing is appended by date. (This record sat for a time in the Cinder Crown file by mistake: it is the Deeps' animal, not
Cinder's.)

WHAT IT IS: a turtle the size of a hill, of black glass plate over fire, that lives on a rock of its own in the lake beside the
straight named The Cinderback (after the Sidewinder, before the Updraft), with a nest of eggs further on. When no car is near it
lies on its plastron, a hill of spikes with a crater smoking in it. When a car comes it stands, shakes itself, puts its head
over to the road's edge, rears and roars, breathes fire over the road above the cars, and stamps; the lake erupts all round its
rock. Nothing of it touches a car or the road. It replaced a Wyrm: the Wyrm's scenery, props and show are gone from the source;
only the layout's feature TYPE is still `wyrm`.

### Settled by the owner (his words; about THIS creature)
- WHY A TURTLE. Of the Wyrm that was here: "the wyrm launches too late I was passing him and barely saw his head rising up";
  then "we have wyrms on like 2 or 3 other maps already maybe you should be much more creative here? what about a demonic lava
  turtle .. it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully, really lively, and
  deep rumbling sounds, ground shake, the whole thing".
- A TURTLE'S PROPORTIONS. Of the first, which stood on legs 45 m long: "you cannot just give a turtle legs 10x longer than usual
  this needs to be a turtle .. normal head length and tail lengths .. I want it big, just proper proportions". "its underside
  looks weirdly flat .. turtle undersides have texture and more shell". "that turtle needs more details .. no paper thin flat
  edges .. the open mouth .. ensure the turtle has depth".
- THE RULE IT IS BUILT BY (the assistant's, drawn from those words): nothing of it is a sheet. Every plate is a bevelled block,
  every spike a faceted cone, every opening has something behind it, and it has a body between its two shells.
- ITS ROCK: "you could add lava rocks for it to stand on"; "this needs to look like it is part of the level and other terrain";
  of the first, a smooth low dome: "needs more cracks and lava and more craggy .. lava is pouring out in all directions along
  the surface of the rock, but in natural flowing lines so you can see the rock still"; and "ensure you give enough space for
  the turtle to fit, you could move the walls back". An island of the canyon's own rock in the land's colours, flat enough on
  top to stand on, ragged, craggy; seventeen rivulets of the one lava (`lavaFlowMaterial`) rise on its top and go down into the
  lake, the rock within 6 m of each red hot. It stands 66 m off the kerb on whichever side the lake is open, turned half to the
  road; the canyon is opened 110 m each side there; no flag lines are strung within 260 m of it.
- ITS EGGS: "a clutch of glowing lavay turtle eggs near it .. very big turtle very big eggs". Seven eggs 9 to 15 m tall
  (`titanegg`) on a rock of their own right beside the road, about a hundred metres on from where its head is.
- THE SHOW: "rise up, shake, roar .. and the whole time there is lava explosions all over, intensity goes up during the roar";
  "have lava erupting all around the turtle too"; and, in the show's own comment, "he roars as you near and pass". It lies until
  a car is 8.5 s off; stands (eight units higher: a turtle's stance, not stilts); from 6.5 s to 4 s shakes itself as a wet dog
  does, lava flung off its back; carries its head to the road's edge and watches the car; at 2.6 s rears and ROARS and breathes
  fire over the road; roars again, less, as the car goes under its head; stamps one leg after another; its tail wags and its
  crater erupts. The lake erupts round its rock throughout, harder from the roar until the car is by. It lies down again when
  the cars have gone.
- THE GROUND AND THE ROAD: "when the wyrm rises up can we add rumbling and the ground shakes, even visually looks like it is
  breaking up a little .. (but should not impact our driving at all) .. maybe have the track near his area more cracked
  looking"; "careful the cracks in the road don't look too deep and like something the car could actually crash into, the
  surface needs to break up but stay drivable .. but also lava and smoke coming up the cracks". So: hairline cracks, two sheets
  laid ON the surface, nothing a wheel can feel; out of the bright places spits of lava a metre high and wisps of smoke that
  stay under a driver's eyes; a `quake` boom shakes the camera and the pad and does nothing to any car.
- WHO IT MINDS: "turtle should be reacting to cars not my free movement camera when in free roam". In a race it minds the
  player's car. With the free camera up it minds EVERY car in the race, soonest first (`S.watchCars`, set by `Game.js`); its
  head follows that car, never the camera; its ground-shakes are made at it, so a watcher a kilometre off is not shaken.
- ITS GLOW AT REST: "the turtle could use some more emissive light on them while he is sitting on approach, a bit too dark". The
  `beast` material has a level (`beastGlow` on the scenery, uniform `uBeast`): lying, about 1.75 and breathing; standing, 1. Its
  crater spits while it lies.
- ITS LOOK: "too uniform as 1 texture .. add some more solid bits .. it would improve contrast and eye visibility at a
  distance"; then, of a first go that was cold for most of every spike: "it feels like you fully replaced the texture I liked".
  So its texture is as it was everywhere but: the last quarter of each spike, its brows and eye sockets, one scute boss in four,
  one marginal in four and a few plates on its skull, which are COLD GLASS (`SOL`: the one colour on it that never cracks or
  glows). Its eyes are a quarter bigger.
- THE SHAKE'S DEBRIS: "too much and it obscures seeing him .. less particles, but more varied sizes and some much larger". A
  quarter as many; four in five are spatter, one in six a gob of 3 to 6 m, one in twenty-five a slab of 8 to 14 m that goes
  slower.
- THE ROAR, IN THE PICTURE: "when it roars could it cause a brief chromatic blur distortion like it is shaking reality". For
  most of a second rings go out from where its head is on the screen, the picture is pushed along them and back, and the colours
  come apart (`b.roar` in `Game.js`, `uRoar` and `uRoarAt` in `render/PostFX.js`).
- THE ROAR, AS SOUND: "the turtle roar is way too weak I need a deep guttural balrog, a demonic roar that digs into the bones";
  then "slow down .. a bit more deeper". Built as a throat is, not as tones; about 5.25 s, voice and rattle at 0.74 of their
  first pitch (`roar` in `audio/Audio.js`: `SL` 1.5, `DP` 0.74). Heard and felt from 900 m: at racing speed the car is about 320
  m off when it roars. How the sound is made: `../shared/ui-hud-audio.md`.
- HOW OFTEN: "may roar too rapidly when many cars go by". A pair of roars (the approach, and the pass), then none for 45 s.
- ITS NECK: "the texture .. feels like it is rapidly spinning as he moves his head" (a joint's up is the body's own right
  squared against the joint now: it bends, it does not roll); and going back to rest, "he faces his head through his neck
  awkwardly" (with nothing coming it looks where its neck points and never looks back along its neck).
- ITS BROWS AND EYES: "look kinda silly .. a bit more angry" (thin slabs of cold glass set aslant, low at the inner corner of
  the eye); "the turtle's eyes are clipping through the top of his eyebrows" (the eye is lower and flatter: 2.9 m across, 1.9
  high, its middle 0.45 lower).
- THE CODE: "please review and optimize the code especially look at the work we did on the turtle". Its four legs are one
  instanced mesh (about 10 draws for all of it); the placing functions are made once; LYING STILL it is not posed again at all
  (`W.placed`), which is all but about fifteen seconds of a lap; what comes up out of the road's cracks is only made with the
  camera within 650 m.

### How it is built (where to look)
- SCENERY: `_titan` in `world/scenery/Deeps.js` finds the place (58 % of the way along the feature, on the open side), raises
  its rock and the nest's (`mound`, `this.mounds`, which `_hAt` and the float audit ask), lays the eggs, cracks the road, and
  leaves `this.titan` for the show. Props, all in `deepsProps`: `tortshell`, `tortleg`, `torthead`, `tortjaw` (its own prop so
  that it can open), `tortneck` (six joints make its neck and five its tail), `titanegg`. Helpers at the top of `deepsProps`:
  `facet`, `plate`, `spike`, `aim`, `column`, `crystal`, `bowl`.
- SIZE: everything of it and its rock goes by `SZ` (1.35). The shell is about 92 by 119 m at that (the code's own comment says
  95 by 120), with 66 scutes set out BY ARC LENGTH round each ring (by angle they bunched at the ends and left panels of bare
  fire down its sides). About 20,000 triangles by the note of 10 December.
- MATERIAL: `beast` (`world/SceneryBase.js`): `ember` plus red light from below on every face that looks down. `ember` is
  hottest LOW IN THE OBJECT, so the head, jaw and joints are drawn 10, 10 and 8 over their origins and the show allows for it.
- SHOW: state `st.ti` in `world/shows/deeps.js` (the block headed THE CINDERBACK). `W.fury` (how hard the lake goes off round
  it), `W.shk` (the shake), `W.gape`, `W.look`, `W.tg` (what its head follows), `W.placed`. It is not drawn when the camera is
  more than 2.4 km off.
- STILLS: `tools/titan-shot.mjs` (arguments: `e`, then camera and target as x,y,z:tx,ty,tz in its own frame) holds it in the
  pose it has with a car `e` seconds off (9 lying, 5 standing, 3 rearing, 2 roaring). The free camera of `free-shot` cannot show
  it: the show follows the race.
- 16 December (a5): LEGS: three parts each: upper arm (a `tortneck` joint, instances 11-14), forearm (`tortleg`, wrist
  3.2 and elbow 15.6 over the sole), foot (`tortfoot`); two-bone IK from the shoulder (body-local (+-23, 8.5, +-26)) to the
  planted foot; homes lying (39, 36)/(37, -35), standing (34, 34)/(33, -32), braced (31, 30)/(33, -31). THE RIG is
  `world/cinderback-rig.js` (`poseTitan`), outside `shows/` because every file there is a show. Instanced parts use
  `beastlimb` (the pattern fixed per instance: `beast` placed it by position, so it slid over moving parts). The show's
  stamp effects are passed in as `onStamp`. `globalThis.__titanW` is the show's W, for review tools. Draws 11.
- The show's sequence is unchanged since 16 December (a5): it rears up on straightened legs (front +5.5 units), stamps with
  its forefeet once the roar is done, and lies down hind first.
- 17 December (b5): ITS FEET, CHIN AND TAIL ARE ON ITS ROCK. The rig is given the rock (`W.rock`, the scenery's `mounds`
  entry; `W.gh(x, z)` its height). `onRock()` feels the rock under each pad (20 places turned with the foot, and the claw tips),
  puts the sole on the plane that fits and tips the foot to it (20 degrees at most), raised by anything that still comes
  through; done when a foot is put down and through a swing, never while it stands. Feet had been at one height and stood up
  to 2.6 m over the rock where it falls away to its rim. The toe limit is from the claws' real reach (19.6 from the wrist).
  Reared on the lower ground a foreleg came short: the body is let down by what the furthest leg lacks (`W.drop`, at most
  1.34 m in the rear). Lying, the head is kept 16 units over the rock (its jaw had been 12.9 m into the rock top, not in the
  lake); the tail's joints 3.4 x their thickness over it. Measured over whole shows on his card (agents\builds\b5-harness.js).

### Traps
- Legs 45 m long (not a turtle); a flat underside; a first rock that was a smooth low dome; a retexture that made most of every
  spike cold (he liked the old texture): all thrown out at his word.
- The first cracks in the road were set out by road sample, two metres apart, and came out as staircases: they are set out by
  distance.
- A big boom was only heard within 260 m and the car is 320 m off at the roar: for a while the roar did not sound at all.
- A shadowed name cost a build: inside its block the path array was once called `P`, which is also the show's view of the race.
- A grey frame in a still by the Cinderback is the white flash of the player's own boost pad or launch, not smoke.
- Game.js resets `scenery.watchCars` every frame (a harness that sets it is ignored); W.vz after posing is the
  tail's last joint (the breath once went along it); LIFE is not yet made when a module beside SceneryBase is read.
- `rock.h` returns -1e9 off the rock (W.gh falls back to W.yI); the 12 December audit's "chin in the lake" was the
  rock top.

### Not verified
- IT HAS NEVER BEEN SEEN IN MOTION OR HEARD BY THE ASSISTANT: the shake, the roar's sound, the picture's distortion, the neck,
  the eyes are judged from stills and from the code. Only his eyes and ears have.
- AGAINST THE ANIMAL RULE (`../02-owner-rules.md`, `../shared/animals.md`): not judged. It has joints (neck, tail, four legs, a
  jaw) and reacts to cars, and he shaped it closely himself; but by the rule an animal is assumed to fail until looked at in
  motion.
- Frame cost at the Cinderback on his card: never measured.
- Numbers above that come from the notes of 10 and 11 December and were not re-read line by line in the code: seventeen
  rivulets, the debris shares, the eye's sizes.
- Seen in motion by the assistant (strips in `issues/stills/a5-cinderback/`, 16 December); not by him. From the road at 250-300 m the rim and the rock hide most of the leg work: what moves for a driver is the shell, head, neck, jaw and the breath.
- 17 December (b5), seen by the assistant only: lying, the forearm's low side lies up to 7 m into the rock beside the pad
  (reads as a heavy limb resting); the tail's root joint up to 2 m under the shell's rear rim as the front rises; a tall dark
  slab stands by its rock on the lake side, not examined.

### Known faults nobody has asked about (the assistant's list, NOT his tasks)
- An audit of 12 December found its jaw 43 % in the ground and 9 % in the road. Judged intended the same day: at rest its chin
  lies in the lake.
