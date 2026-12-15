# Animals

## Now

THE RULE (owner, 14 December; `02-owner-rules.md` Part A): animals must move as animals. "you cannot halfass animal animations
.. you keep giving me animals that are basically statues and it is pissing me off". "honestly like 90% of the animals fail that
ruel today you have basically not even tried to do them properly".

THE STANDARD AND THE METHOD, his words, 14 December: "they may 'move' a little, but look stiff as hell, and not like real
animals, you should be finding reference videos and doing proper movements, how do animal legs move, how do wings move, stop
giving me slop".
So moving a little is not passing. An animal is built FROM REFERENCE, every time, in this order:
1. REFERENCE FIRST, FROM VIDEO, FRAME BY FRAME. Before any code, get footage of the real animal (or, for an invented one,
   the nearest real animals) and go through it one frame at a time until the whole movement cycle is understood: where each
   foot, joint, wing and fin is on every frame of a stride, a wingbeat or a tail stroke. Name the sources in this file.
   THE ASSISTANT CAN DO THIS. On 14 December it told the owner "I can't play video"; he answered "find a way you say can't too
   much ... you are just being lazy" and "you could look at every single frame of a video and check the movement cycles". He
   was right, and it was proved the same hour: a video was fetched into the workspace, `ffmpeg` cut it into frames, the frames
   were laid out in order as a sheet and read. How:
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
5. His eyes decide. "Stiff" means it failed.

WHERE THINGS STAND: most animals in the game are shapes that bob, slide, circle or sit still. None has been checked against
the rule. There is NO INVENTORY yet: nobody has listed every animal, where it is, and how it moves.

WHAT "MOVES AS AN ANIMAL" HAS TO MEAN (the assistant's reading of his words; correct it if he says otherwise)
- The body does the moving: a swimmer bends along its length and drives with its tail or flukes; a walker has a gait, legs that
  plant and lift in order, weight that shifts, a head that carries; a flier beats, glides and banks, and its wings bend.
- It goes somewhere for a reason that fits the circuit's story, and turns by leaning into it, not by pivoting on the spot.
- It breathes, looks about, reacts. Standing still is a pose with life in it, not a frozen model.
- Judged in MOTION, not from a still. The cloud renderer's time is frozen in the still tool: an animal check needs several
  frames at different times, or his eyes.

WORK, WHEN HE SAYS GO (step 1 is the assistant's proposal, not his instruction)
1. Inventory: every animal on every circuit, with where it is, what code moves it, and how it moves now. Kinds that a search
   of the source turns up, NOT yet confirmed as a full list: whales, the serpent, mammoths, the Cinderback, the dragon,
   firebirds, turtles, rays, seals, penguins, crabs, fish, squid, terns, herons, macaws, dragonflies, bears, a walrus.
2. Each one judged against the rule, in motion. He expects about nine in ten to fail.
3. Rebuilt one at a time, worst first or in the order he gives, each shown to him moving before the next.
Already on his list (NEXT.md): Wake's whale ("may as well be dead"), Wake's serpent (body one smooth curve; the neck),
Frostbite's mammoths' walk.
