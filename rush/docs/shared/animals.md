# Animals

## Now

THE RULE (owner, 14 December; `../02-owner-rules.md` Part A): animals must move as animals. "you cannot halfass animal animations
.. you keep giving me animals that are basically statues and it is pissing me off". "honestly like 90% of the animals fail that
ruel today you have basically not even tried to do them properly".

THE STANDARD AND THE METHOD, his words, 14 December: "they may 'move' a little, but look stiff as hell, and not like real
animals, you should be finding reference videos and doing proper movements, how do animal legs move, how do wings move, stop
giving me slop".
So moving a little is not passing. An animal is built FROM REFERENCE, every time, in this order:
1. REFERENCE FIRST, FROM VIDEO, FRAME BY FRAME. Before any code, get footage of the real animal (or, for an invented one,
   the nearest real animals) and go through it one frame at a time until the whole movement cycle is understood: where each
   foot, joint, wing and fin is on every frame of a stride, a wingbeat or a tail stroke. Name the sources in this file.
   THE ASSISTANT CAN DO THIS. On 14 December it told the owner it could not play video; he answered "find a way you say can't
   too much ... stop saying can't you are just being lazy" and "you could look at every single frame of a video and check the
   movement cycles, other ai models are looking at video just fine". He was right, and it was proved the same hour: a video
   was fetched into the workspace, `ffmpeg` cut it into frames, the frames were laid out in order as a sheet and read. How:
   - `ffmpeg -i clip.mp4 -vf "select='not(mod(n\,N))',scale=320:-1,tile=6x2" -frames:v 1 sheet.png` makes a sheet of every Nth
     frame; use N=1 over the span of one cycle to see every frame. Read the sheet with the image reader. Count frames per
     cycle against the frame rate (`ffprobe`) to get real timings.
   - Getting the clip: the shell reaches package registries and GitHub (`raw.githubusercontent.com` worked); look there first
     for footage and for motion-capture data (joint angles are better than footage). For anything else, open the footage in
     the browser on his PC and step it frame by frame (set the video's time, take a screenshot, repeat), or ask him to drop a
     clip in the project folder. Frame-sequence plates and gait diagrams are a supplement, not a substitute.
   NEVER answer "can't" about a means. Find the way, or say exactly what is needed from him to get it.
2. WRITE THE MOTION DOWN before building it: for a walker, the gait at each speed, the order the feet fall, how long each
   foot is on the ground, how the spine, shoulders, hips, head and tail move with it; for a flier, the wingbeat (downstroke,
   upstroke, how the wing folds and twists, where the body rises and sinks), gliding and banking; for a swimmer, the wave down
   the body, what the flukes or fins do, how it turns, surfaces and breathes.
3. BUILD THE BODY SO IT CAN DO THAT: joints where the animal has them. A rigid shape cannot pass, however it is moved.
4. SHOW IT MOVING, beside the reference, before calling it done: a strip of frames across one full cycle at least.
5. His eyes decide. Stiff means it failed.

WHERE THINGS STAND: his verdict is the one above, in his words: about nine in ten fail today. Most animals in the game are
rigid shapes that bob, slide, circle or sit still, as the inventory below shows from the code. Two he has judged himself and
both fail (Wake's whale, Frostbite's mammoths). NOT ONE has been looked at in motion against the rule and passed, by him or
by the assistant. So every animal is to be assumed failing until it has been looked at in motion and he has passed it.

WHAT MOVING AS AN ANIMAL HAS TO MEAN (the assistant's reading of his words; correct it if he says otherwise)
- The body does the moving: a swimmer bends along its length and drives with its tail or flukes; a walker has a gait, legs that
  plant and lift in order, weight that shifts, a head that carries; a flier beats, glides and banks, and its wings bend.
- It goes somewhere for a reason that fits the circuit's story, and turns by leaning into it, not by pivoting on the spot.
- It breathes, looks about, reacts. Standing still is a pose with life in it, not a frozen model.
- Judged in MOTION, not from a still. The cloud renderer's time is frozen in the still tool: an animal check needs several
  frames at different times, or his eyes.

WORK, WHEN HE SAYS GO (the order is the assistant's proposal, not his instruction)
1. The inventory is below (made 15 December from the code).
2. Each one judged against the rule, in motion. He expects about nine in ten to fail.
3. Rebuilt one at a time, worst first or in the order he gives, each shown to him moving before the next.
Already on his list (NEXT.md): Wake's whale ("may as well be dead"), Wake's serpent (body one smooth curve; the neck),
Frostbite's mammoths' walk.

## Inventory: every animal in the game, and how it moves today (from the code, 15 December 2026)

Made by searching `src/` for every creature and reading the code that builds and moves each one. It is a list of WHAT
EXISTS, not a list of tasks. Nothing here was looked at in motion for this list: how a thing moves is what the code does.
Counts marked "asked for" are what the code tries to place; how many end up standing was not counted.
EVERY ENTRY IS NOT YET JUDGED AGAINST THE RULE UNLESS IT SAYS HIS WORDS JUDGE IT. Only his words judge.

### The five ways an animal is moved today (so the entries can be short)
- A SHADER ANIMATION on a prop (`anim:` in its definition; the kinds are `LIFE` in `world/SceneryBase.js`). The model is
  rigid and every copy does the same thing out of step: `bob` (up and down 0.45 m and a slight rock), `waddle` (the whole body
  rocks side to side, hops 5 cm and turns on the spot), `swing` (the whole model turns and nods a few degrees about its
  origin, and what hangs below the origin swings a beat behind), `breathe` (swells by about one part in a hundred), `pulse`
  (bobs, and the lower half swells and shrinks), `leap` (under the surface, then out nose first on an arc 6.5 m high about
  once in five seconds).
- A MOVER (`SceneryBase._mover`): a rigid model whose place and turn are set by code each frame. No shader animation
  reaches a mover, whatever its definition says.
- A FLYER (`SceneryBase._flyer(body, wing, fn, { flap, amp, hinge })`): a rigid body on a path with two rigid wings hinged
  at the shoulder, each turned up and down by one sine. The wing does not bend, fold or twist.
- A RIG posed on the CPU each frame within 420 m of the camera (`world/Crabs.js`, `world/Creatures.js`): bones and feet
  solved from where the animal really is on the road. The only animals with legs or flippers that are driven by how far
  they have gone.
- A SHOW (`world/shows/<name>.js`): moved by the set piece's own code while the player is near.

### Solstice Circuit (`scenery/Solstice.js`, `world/Props.js`, `kits/solstice.js`)
- THE SERPENT OF THE SHOW (`shows/serpent.js`; the Harbour Slalom). One tube skinned each frame it is in the air along one
  arc, from under the sea, over the road and under again, a sail down its spine; a head with a jaw that opens as it comes
  over. Not yet judged.
- THE SERPENT RING IN EACH JUMP GAP (`x_hoop`, kit; `hoop()` in `world/Extras.js`): the serpent with its tail in its mouth,
  a rigid ring that turns in its own plane and swells when driven through. Not yet judged.
- THE HEAD BESIDE EACH JUMP'S TAKE-OFF (`x_head`, kit; placed by `gapsStep` in `Extras.js`): a ball of a head on a neck;
  shader `swing`. Not yet judged.
- SKY WHALES (`whale` in `Props.js`; `skyLife` in `Solstice.js`): up to three, each built of balls and boxes, a mover flying
  a circle 720 m and more up, rising and sinking on a sine and tipping a few degrees. Nothing in the body moves. Not yet judged.
- SKY JELLIES (`jelly` in `Props.js`; strewn by `Solstice.js`): shader `pulse`. Not yet judged.
- BIRDS (`skyLife`, `birdMat`): 360 at full density, each ONE dark triangle, in three flocks that each circle a fixed point;
  the two wingtips go up and down on a sine, all in the vertex shader. Not yet judged.
- THE LANTERN PARADE'S PAPER DRAGONS (two; `x_dragon`, `props/dragon.js`) AND LANTERN CARP (two; `x_koi`, kit), obstacles of
  kind `dragon` and `koi` in `layouts/solstice.js`: parade floats in the shape of animals, carried on poles and a cart.
  Movers: slid from side to side across the road on the race clock, turned to face the way they go; the dragon's body is one
  fixed weave. They are floats, not animals; whether the rule reaches them has not been asked. Not yet judged.

### Frostbite Peaks (`scenery/Frostbite.js`, `kits/frostbite.js`)
- THE MAMMOTHS OF MIRROR LAKE (four, one of them young; `x_mammoth`, `props/mammoth.js`; obstacles of kind `mammoth` in
  `layouts/frostbite.js`; moved by `extrasLife` in `Extras.js`). Movers: each is one rigid model slid across the lake on the
  race clock and turned to face the way it goes. Its six legs, trunk and head do not move (its definition says `waddle`,
  which does not reach a mover). HIS WORDS JUDGE IT, 14 December: "mammoths are animated like shit they are not even trying to
  walk ot move like animals.. don't do this now just log it as needed to be fixed". It fails. On his list in `NEXT.md`.
- PENGUINS (`penguin`; 220 asked for): shader `waddle`. Not yet judged.
- THE WYRMS OVER STORMCROWN (two; `wyrm`, `wyrmwing`; `skyLife`): flyers, each on a circle 520 m and more up, rising and
  sinking 40 m, the body tipping a little. Not yet judged.
- THE YETI (`yeti`, `yetiarm`; beside the Aurora Helix): built with the flyer's parts. It stays on its spot, hops, turns a
  quarter of a radian each way, and its two arms go up and down on the wing hinge. Not yet judged.
- FISH UNDER THE ICE (`x_fish`, kit: five glowing blobs, shader `bob`): NOT PLACED today. `Extras.js` puts them only under
  ice that is not open, and the lake's ice is open (clear).
- The skaters on the lake are figures, not animals: the crowd rule (`general.md`, `../circuits/frostbite.md`).

### Cinder Crown (`scenery/Cinder.js`, `kits/cinder.js`)
- MAGMA CRABS (rig `world/Crabs.js`; obstacles `crab` across Glowstone Deep's road). Rebuilt 16 December from footage (a
  ghost crab and a shore crab walking, a mud crab's threat display) and the literature: a crab's carapace with toothed
  edges and relief, eyes on stalks; walking legs of three segments (merus, carpus-propodus, dactyl), knees up and out;
  chelipeds of four (merus, carpus, palm with its fixed finger, the movable finger). Walks sideways in an alternating
  tetrapod, duty 0.58, a long stride (2.3 x half-width), feet planted from how far it has really gone, claws folded across
  the face. Standing: feeds, one claw then the other, to the mouth; resets a leg now and then; breathes. A car ahead within
  170 m: turns to face it, rises, claws up, out and open (meral spread), snapping; lunges when near. Five draws for all of
  them, 10.8 k triangles a crab, posed only within 420 m. Judged in motion by the assistant on his card (strips in
  issues/stills/a6-cinder/). Not yet judged by him.
- FIREBIRDS (`props/firebird.js`; `_firebird` and `tick` in `Cinder.js`). Volumes of fire, one draw for every bird. Since
  16 December each wing has a wrist (arm and hand, two sheets) and the beat is from a black stork's and a bald eagle's
  footage: downstroke 45 %, hand lagging and bending below the arm at the bottom, hand swept back and folded on the
  upstroke, twist; bursts of beats between glides (crater and far birds soar on the crater's heat, a beat or two every 7-14
  s; road birds cruise, 3-5 beats between 2.5-6 s glides); body heaves on the downstroke; the tail's fire swings out in a
  turn and lags each rise and fall; banking from their paths. Judged in motion by the assistant. Not yet judged by him.
- THE HEAD BESIDE EACH JUMP'S TAKE-OFF (`x_head`, kit): a stone idol (basalt head and neck, slits of fire for eyes, one of
  the Caldera's "watching idols"), not an animal. On Cinder it is never placed: both take-off spots are taken
  (`occ.free` false), so no jump has one. Left as it is.
- The dragon of the show (`shows/dragon.js`; props `ribs`, `skull`) is a skeleton: a ribcage that lights and a skull that
  lifts and breathes fire. Not a living animal; listed so that nobody goes looking for it.

### Obsidian Deeps (`scenery/Deeps.js`, `shows/deeps.js`)
- THE CINDERBACK (...props `tortshell`, `tortleg` (forearm), `tortfoot`, `torthead`, `tortjaw`, `tortneck` (neck, tail and
  the four upper legs); scenery `_titan`; posed by `world/cinderback-rig.js` for the show, state `st.ti`). REBUILT 16
  December from footage stepped frame by frame (Commons: "Common snapping turtle in Iowa.webm" 10-13 s, "African Spurred
  Tortoises (Geochelone sulcata).webm" 18.6-20.8 s, "Monster tortoise of galapagos video.webm" 3.4-7.2 s, "20150821 Aldabra
  giant tortoises mating in Tierpark Hellabrunn.webm", "Macrochelys temminckii baiting.webm"): each leg shoulder, elbow and
  wrist solved each frame to a foot planted on its rock; steps in diagonal pairs when a foot is out of place (rising,
  turning up to 13 degrees to face the car, bracing for the rear, lying down); rises front first; weight off a lifted foot;
  stamps with a forefoot from a bent wrist; rears as a Galapagos tortoise does in a height contest, neck up and mouth wide,
  the skull tipping up as the jaw drops, and snaps shut; head turns at most 0.8 rad on its neck; tail swung by the body;
  lying, it breathes with forelegs and head. Seen in motion by the assistant on his card (strips in
  issues/stills/a5-cinderback/). Not yet judged by him.
- The water drake (`x_drake` in the kit; rig `drake` in `Creatures.js`: six planted legs, a swinging spine, a head that
  watches cars) is NOT PLACED: no layout has a `drake` obstacle since the Deeps was rebuilt.
- Not animals: the Cinderback's eggs (`titanegg`), the obsidian mask beside each jump (`x_head`), the squid on the neon sign.

### Jade Rapids (`scenery/Rapids.js` on `scenery/Monsoon.js`, `kits/rapids.js`)
- RIVER TURTLES (rig `turtle` in `Creatures.js`; obstacles of kind `turtle`, two circles long, in the Floating Market in
  `layouts/rapids.js`). A turtle with a shrine on its back, swimming: four flippers rowing, the stroke driven by how far it
  has gone; the shell rides and rolls on the water; the neck reaches and the head turns to the cars; a wake pressed into the
  river's foam map. Not yet judged.
- FISH (`fish` in `Monsoon.js`; 26 asked for along The Rapids by `_rapids`): a ball and a cone; shader `leap`. Not yet judged.
- MACAWS (twelve; `macaw`, `macawwing` in `Monsoon.js`; `skyLife`): flyers built of balls and boxes. Each follows the
  road's line round the whole lap at one of four speeds and heights, worked out once so it clears hills and trees, rolling a
  little. Not yet judged.
- DRAGONFLIES (up to ten; `dragonfly`, `dragonwing` in `Rapids.js`; `skyLife` in `Monsoon.js`): flyers, each beating up and
  down a figure of eight over one stretch of the bank. Not yet judged.
- Not an animal: the stone frog beside each jump (`x_head`, a statue with a lamp in it).

### Leviathan's Wake (`scenery/Wake.js` on `scenery/Leviathan.js`, `kits/wake.js`)
- THE COLOSSUS, WHICH HE CALLS THE SEA SERPENT (`world/Colossus.js`, `buildColossus`; props `colfluke`, `coleye`). A third of a
  mile long, woven under and beside the road. Its body (three arches, the neck, the tail's length) is built once and does not
  move. The head turns and tips to follow a car within 700 m and the jaw opens as cars pass within 260 m; the tail's flukes
  lift, hold and come down about every eleven seconds; its lights brighten and dim together. HIS WORDS, 14 December, are
  about its SHAPE: "something is very wrong with his neck here", "his body turns to abrutpy here,.. like it should be a more
  curvy transition", "make it more smooth, curvy". The shape is on his list in `NEXT.md`; where the fault is in the code is
  in `../circuits/wake.md`. Its motion: not yet judged.
- THE WHALE AT THE SURFACE (`whaleback` in `Leviathan.js`: the back of a whale awash, with a spout from `_smoke`; one in
  the lead beside the ramp near 1200 m, placed by `Wake.js`, and more far out at sea from the base world's `_horizon`).
  Shader `bob`, and nothing else. HIS WORDS JUDGE IT, 14 December: "thsi whale is not moving like.. at all.. just kinda
  bobbing, may as well be dead". It fails. On his list in `NEXT.md`.
- LEVIATHANS IN THE LEADS (`leviathan`, the model of `world/Beasts.js`; `Wake.js` `skyLife`; up to sixteen at full density).
  Movers: each comes up along 150 m of its own open water, rising and sinking on a sine with its nose tipped up and then
  down, throws a burst of spray as it blows, and is out of sight for the rest of its round. The body is rigid. Not yet judged.
- THE LEVIATHANS OF THE SHOW (`shows/breach.js`, the same model; one beside each of Breach Bay's two gaps): each goes over
  its gap on one arc in three and a half seconds, tipping and rolling, with spray where it leaves and meets the sea. Rigid.
  Not yet judged.
- CALVES UNDER THE PACK ICE (rig `fin` in `world/Creatures.js`, the Wake-only part of that shared file; obstacles of kind
  `fin`, two circles long, on The Pack in `layouts/wake.js`). ONE body from nose to flukes (back, stock, fin and flukes in one
  mesh) bent in the vertex shader along the line it swims, from two numbers a copy written each frame. Its fin cuts along
  through the slot of open water it keeps (the slot is now the length of what you hit, centred between the two circles);
  once a crossing it ROLLS UP TO BREATHE as a killer whale does in a lead: the head breaks out climbing and the blow goes up
  (`Wake._calfBlow`), the body follows its own path up so the back and the fin come up as the head goes under, and the back
  rolls down and away behind the fin. As it slows at the end of its run it SOUNDS: the back arches, the stock and flukes come
  up at the far end of the slot and slide straight down; it turns under the ice. Reference: "Killer Whales (orcas) on the Ice
  Edge of McMurdo Sound, Antarctica" (YouTube, WhaleOfATime) 134.8-137.8 s at 0.2 s; the roll's 2 s scaled to 2.8 s by the
  root of the size; the sounding from the whale's (e2). Judged in motion by the assistant on his card (two strips of 16
  frames, 17 December; issues/reports/a9-wake.md). Not yet judged by him.
- SEALS (`seal` in `Leviathan.js`, `LIFE.sealhaul` in `scenery/WakeLife.js`; strewn by `Wake._seals`). The neck bends: each
  lies with its chin on the ice, breathing, and now and then (every 26-38 s, its own time) lifts its head on the neck (1.4 s),
  holds it up and looks about with quick turns and small nods, the shoulders rolling toward the side it looks, and puts it down
  again (1.2 s). The fore flippers stay on the ice. Reference: "Beautiful Weddell Seal Yawning and Eating Snow in Antarctica"
  (YouTube, WhaleOfATime) 22-31 s at 0.6 s. The yawn is not done (the head is one closed skin). Judged in motion by the
  assistant on his card (16 frames, 17 December). Not yet judged by him.
- TERNS (fourteen; `scenery/WakeTerns.js`, one instanced draw, `LIFE.ternfly`; placed by `Wake.skyLife` on the same circles and
  heights as before). A tern's body, black cap, red bill, forked tail with streamers, and long pointed wings that bend at the
  wrist. The beat from slow-motion reference: high V at the top, the wing spread wide and swept forward on the downstroke,
  folded at the wrist on the upstroke (the hand trailing back), flicked open at the top; short glides; now and then a hover
  (slowing to a stop on its circle, pitched up, the tail spread, a quicker beat). Reference: "Arctic Tern Slow Motion Flight"
  (YouTube, Hot Pocket Birding) 24-27.75 s at 0.25 s and "Arctic Tern Flying in Slow Motion" (YouTube, Art Villem Adojaan)
  18.6-21.6 s at 0.2 s. Judged in motion by the assistant on his card (two strips over a whole beat, 17 December). Not yet
  judged by him.
- A whole whale 66 m long (`whale` in `Leviathan.js`) is built and NOT PLACED on any circuit (its own comment says so).
- Not living: the skeleton over the grid and the Jawbone, the calf's skull beside each jump (`x_head`).

### Starfall Station and Dreadnought Run
No animal was found in either (`scenery/Starfall.js`, `Broadside.js`, `Dreadnought.js`, their kits and shows).

### Names that turn up in a search and are not animals in the game
Heron (Heron Bend, a place). Bear, walrus, yak, llama, camel (only words in the pattern `world/Declash.js` uses to rank
props by name; no such prop exists). Rays (light). Kites (gone from Wake; a word left in the base world). Gliders
(sailplanes on the Deeps, `props/glider.js`). The crowd's bird, slug and snout are spectators (`world/Crowd.js`).
`x_coil` (one coil of something long) is defined in several kits and placed by none: every kit has a ring for its gaps.

### What he has asked of one creature (the Cinderback, 10 and 11 December)
Said of that creature, before the rule of 14 December; not a rule for all. It is the fullest record of what he looks for,
and the whole of it is in `../circuits/deeps-cinderback.md`.
- "it better look big and intimidating, and lavay, spikey, very detailed and animated beautifully".
- Proportions of the real animal: "you cannot just give a turtle legs 10x longer than usual this needs to be a turtle ..
  normal head length and tail lengths .. I want it big, just proper proportions".
- Depth everywhere: "its underside looks weirdly flat .. turtle undersides have texture and more shell"; "that turtle needs
  more details .. no paper thin flat edges .. the open mouth .. ensure the turtle has depth".
- It minds the cars: "turtle should be reacting to cars not my free movement camera when in free roam".
- Faults of movement he caught: "the texture .. feels like it is rapidly spinning as he moves his head"; "he faces his head
  through his neck awkwardly".

### Not verified
- Nothing in this inventory was seen moving. Counts that depend on where things fit (firebirds, whalebacks, sky whales,
  dragonflies, strewn penguins, seals and fish) were not counted.
- Whether anything that is an animal was built without a name a search would find. The search was by every animal name the
  code uses and a long list of others; one-off meshes with no creature word near them would be missed.
- The assistant's and reviewers' older remarks on these models (the penguin and the seal weak; the mammoth's leg hair still
  the old locks) are about how they LOOK and are in the circuits' files. They are not his and are not judgements of motion.

- 16 December: Wake's whale swims (`wake.md` 3), the Colossus is one curve with a travelling wave (`wake.md` 2), Frostbite's
  mammoths walk on four legs (`frostbite.md` 2). All from reference footage stepped frame by frame; none yet seen by him.

- 16 December (a1, `issues/reports/a1-solstice.md`): Solstice's sky whales (a humpback, `props/skywhale.js`, `LIFE.skywhale`:
  up-and-down stroke growing to the flukes, flippers, banking), birds (jointed wings, flap-and-glide, flocks on routes clear of
  land and fliers, still one draw), sky jellies (bell pulse with jetting rise, threads taking the pulse late) and the paper
  dragons (moved as a dance troupe works one, humps head to tail, pearl ahead) built from footage stepped frame by frame
  (`scenery/SolsticeLife.js`). Not done: the show serpent, the serpent rings and heads by the jumps, the lantern carp. The paper
  dragons read nearly black at dusk from the roadside. None judged by him yet.

- 16 December (a2, a3: `issues/reports/a2-frostbite.md`, `a3-rapids.md`): Frostbite's penguins (world/Penguins.js: six bones
  in the shader, a 0.3-0.5 s step rolling on the planted foot, files that walk out and slide home on their bellies, standers that
  look about), the yeti (world/Yeti.js: skinned, weight shifts, a chest-beat display every 30 s from Wright et al. 2021), the
  wyrms (world/Wyrms.js: condor-like gliding, banked turns, rare wingbeat bouts; no wing footage reached: owed). Rapids' turtles
  (Creatures.js `turtle`: fore-flipper stroke 7.5 s, breath every 15-22 s), 27 leaping fish (props/leapfish.js), macaws in pairs
  and dragonflies (props/flyers.js, one draw a kind). Dragonflies built without stepped footage. None judged by him yet.

- 16 December (a7, `issues/reports/a7-solstice2.md`): Solstice's show serpent swims as a sea krait (the S nearly still over the
  water while the body slides through it, head leading and watching cars), the serpent rings swim round themselves head first
  with a new head (props/serpenthead.js), the lantern carp is a paper koi lantern on its float that swims like a koi
  (props/lanterncarp.js), the paper dragons glow from inside. The jump heads (`x_head`, moray-like breath and gape) are built
  but not placed on Solstice: Extras.js rejects both jumps' spots. The show serpent's head is still the old balls and cones.

- 16 December (a8, `issues/reports/a8-wings.md`): the wyrms' beat from flying foxes in slow motion (six poses: high V, hand
  lagging, fold to an arch, flick open), bouts of four beats from a condor's take-off, held 42-46 degree banks from a soaring
  condor, the body wave held in the air as a flying snake's, the head steady as a filmed pterosaur's; the dragonflies' wings
  and darts from four high-speed clips (hind pair a quarter beat ahead, flat down and edge-on up, roll before the dash, flare
  and stop). All YouTube, stepped frame by frame. The wyrm's arm has no elbow (its tuck reads square from behind).

- LEVIATHANS IN THE LEADS (`levswim`: the `leviathan` model of `world/Beasts.js` bent in the vertex shader, `LIFE.levswim` in
  `scenery/WakeLife.js`; placed by `Wake._sea`, up to sixteen; breath and water from `Wake._levTick`). They SWIM as great whales
  do at the surface: the head comes up at a shallow climb, the blow goes up as the blowholes clear, the back rolls forward over
  the surface (the hump and the spines come up as the head goes down), and it arches and slides under; on a sounding the stock
  lifts and the flukes stand nearly upright, water pouring off them, and slide straight down; under water an up-and-down stroke
  (8 s) grows toward the stock with the flukes a quarter beat behind, the flippers sculling; rounds of 93 s each (a breath, a
  sounding further on, back the other way 12 units to the side), every copy at a time of its own. Reference: the e2 whale clips
  (`Humpback whales in Boston.webm` 28.5-33.25 s, `Boston Whale Watch Aug 2009.ogv` 12-20.5 s, Commons, 0.25 s steps), times
  scaled x1.6 for the bigger animal. Judged in motion by the assistant on his card (two strips of 12 frames, 16 December). Not
  yet judged by him.
- THE LEVIATHANS OF THE SHOW (`shows/breach.js`, `LIFE.levbreach`): a BREACH, from "Best Breaching Humpback Whale Footage from
  Maui 2025" (YouTube, Domenic Biagini) 98.4-104.2 s stepped at 0.25 s: out steep with white water boiling round it, the flippers
  spreading wide as it rises, held up near 65 deg and rolling about its length, falling over on to its side and back, level on
  the water head end first, the crash run from head to tail; it goes as the car is 3.4-4.6 s out, so the car jumps through the
  crash. Judged in motion by the assistant (12 frames 0.36 s apart, 16 December). Not yet judged by him.

- 16 December, his answers: Wake's leviathan flippers (a sixth of the length, a humpback's a third), the calf's fin (two
  fifths of its length, an orca's a fifth) and the terns' size (wings 9.5 m) STAY: "these are alien versions of the animals
  so they can be a bit different" (said of these three; not a licence for every animal). The seal's yawn is SKIPPED by the
  assistant's decision (his: "if they have enough other animations it can be skipped, make a decision"): they breathe, lift
  and turn their heads; a mouth would mean a new head.

- THE HEADS BESIDE THE JUMPS (`x_head`, placed by `Extras.gapsStep` beside each jump's take-off where the spot is free):
  removed and PUT BACK the same day (16 December). He: "I rather just review these case by case". Never placed on Cinder or
  Solstice (the spot is always taken); on the other circuits not counted. To be shown to him circuit by circuit.
- The wing has an ELBOW (17 December, b2, `issues/reports/b2-wyrm-elbow.md`): `wyrmwing` is a humerus and a forearm with a
  knuckle between, and FOLD in `Wyrms.js` turns the forearm and hand about the elbow (forward in the wing's plane, and down),
  besides the shoulder and the wrist; the arm's skin follows by its nearness (`aWy.w`). The upstroke draws the wrists in and
  up at the elbows and hangs the hands outside them, as the flying foxes do (MbhFKcqNFUU 97.53-97.67 from behind, 75.40 and
  76.53 from in front): from behind the tucked wings are the bats' "M" of two triangles, not the square frame of arms straight
  up and hands straight down it was. Same draws (4 a wyrm), +87 triangles a wing. Not yet judged by him.
- A pale veil shows over a wyrm in an occasional frame (seen in a8's and b2's strips; not traced). The wing's bones are square
  boxes up close. Both on the list.
- MAGMA CRABS since 17 December (b3): fire in the seams, joints, tips and eyes (glow mesh, and `aHot` in the limbs by the
  crab's heat); lit by the world's `glowLights` (Cinder's crystals), two ways and an even glow, smooth as it walks. Still
  five draws; 16.2k triangles a crab.
- SOLSTICE'S SKY WHALES' FLIPPERS REBUILT (17 December): they were extruded planks of a sawtooth outline (the knobs); at a
  glance every tooth glinted (a dotted line down one edge) and the mirrored one was inside out (a black line down the other).
  His words: "they have a issue on the fines, seeing the black lines that mean something is broken". Now `flipperGeo` in
  props/skywhale.js: a streamlined section, thickest a third back, tapering to a rounded tip, smooth bumps (tubercles) on the
  leading edge, smooth normals, wound outward on both sides; 1680 triangles a flipper. Seen on his card from below, beside
  and above: clean. Size, place and motion unchanged. (The whales have flown over Solstice since before 15 December; until
  16 December as rigid blobs.)
- THE WYRMS' BANK ROLLS SMOOTHLY (17 December): it was the mean of nine samples of the path's curvature, which is nothing on
  a leg and all of it on a turn, so it jumped by a ninth each time a sample crossed over: measured on his card, steps of up
  to 6.5 degrees in one frame. Now from how far the heading turns across the window (`curv` in Wyrms.js, five overlapping
  windows): at most 0.07 degrees a frame on his card, the same banks (to about 46 degrees). His words: "the dragons in
  frostbite peaks are turning in the air by snapping to new bank angles immediately, making them look jittery and absurd,
  instead of smoothly transitioning". The body's bend into the turn takes the same smoothed curvature.
