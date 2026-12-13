# PROGRESS (w-shows, r12, convoy show on starfall)

- start: no PROGRESS.md existed; src/ identical to main tree (diff -r clean). Reading brief, NEXT.md, issues. Next: read Plume/Interceptor, then baseline looks on PC.
- tab 535456722 (mine). Baseline unchanged build w-shows.html committed to PC (2783308 bytes).
- baseline (coordinator-equivalent unchanged build): start s0 2761167 tris / 663 calls; s5600 903195 / 472. Seat sheet 5340-5820 + close cam: ships = box hull, flat white-hot engine discs, plain boxes; ship 0 (home 2339,650,-774) also INTERSECTS a lattice cube. Next: write src/world/props/convoyship.js (new freighter) + convoy.js changes.
- wrote src/world/props/convoyship.js (freighter, 6026+1108 tris) and convoy.js (uses it; Plume exhaust per ship with uGain idle/lighting/full; placement clear of scatter props and other ships; fx at new nozzles). Built. Next: look on PC.
- looks r105: no white balls from the seat; ships read as freighters from road/below/behind. Found+fixed: plume blob (r 0.58 mouth, len 26, gain idle .12/full .6), collar caps hid throat (now open lathes), stern face plates+feeds, 7th ship slot rolled 90deg (now level, slots 1-6).
- r107-111: idle plume gain .07; hull/glow frustum-culled (plume not). Seat/drone sheets 5340-5820 clean (no white balls); close cam behind/below/side OK. Counts start: index 2766k/677 & 2900k/684 vs mine 2757k/655 & 2882k/659 (noise, ships asleep). s5600: index 870k/453, mine 972k-1004k/485-516 (6 ships ~7.4k tris each = 44k + noise). Medium up() errs []. Tab rested. Next: prettier check, locked errs.mjs.
- FINAL: prettier clean on my 2 files; build OK (staged to outputs/gpu/w-shows.html); locked errs.mjs starfall 90000: ready true, only the shared UniformsUtils warning. Tab 535456722 rested on idle.html. Done.
