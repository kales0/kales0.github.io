# Jade Rapids (id `rapids`; world Halcyon, inland; a DAY circuit)

## Now

Distilled on 14 December 2026 from every note about this circuit in the old log (all read, none left below). Edit this in
place when the circuit changes. The raw notes by day are in `../archive/`.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Monsoon Falls"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: Halcyon, inland.
- Look: the morning after rain: emerald, jade water, teak, coral blossom.
- Signature: the road runs in a river and goes straight up the waterfall; a log flume; a leap off a second falls; a wall ride behind a third.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### What is on the lap
- THE ROAD RUNS IN A RIVER. Cars drive in water for long stretches and leave foam wakes; sampans are moored in the strip of
  water by the kerb, because here the river IS the road.
- THE VEIL: a wall ride behind a waterfall. The Veil is five falls parted by rock horns, coming off a mountain: three cascades
  feed a pool on a shelf, the pool goes over the lip as the Veil, and it lands in a plunge lake that is the river itself made
  wide. Mist, spray near the camera, a rainbow seen from the east shore. Macaws fly out over the lake; dragonflies circle its
  far bank.
- THE SKYFALL climb (the road goes straight up a waterfall), a log flume, the Leap off a second falls, the Sluice, the weirs
  (spray breaks along both), the Cloud Tarn, the gorge, the Table straight (461 m, no set piece of its own), a lagoon.
- Karst towers, kapok trees, palms, ferns, mangroves, stilt houses, prayer lines, river piers and trestles, aqueduct arches.

### Settled by the owner
- CAR WAKES ON WATER: this is the circuit where cars drive in water today, but the mechanism is shared and any circuit given
  water gets it (`../shared/rendering-and-shaders.md`, WATER). They look the same at any frame rate: each stamp is drawn with MAX blending (two
  wakes crossing are no whiter than one) and weighted per metre driven, not per frame. This was fixed after a wake that looked
  right at 20 frames a second vanished at 165. Parked cars leave a small ring, moving cars a V.
- ANYTHING STANDING IN WATER HAS WHITE ROUND IT: every prop at the waterline gets a foam collar; shores have a surging swash.
  "ships are not special I want good foam lines on things in general".
- THE HILLS: "I see on some maps hills and area read as weirdly geometric with very visible triangles ... it could be ok if we
  were intentionally trying to make a sharp rock face but it is weird when it is a rolling hill ... this needs thought behind
  changes and intentionally upgrades". He said this for every circuit; it was first seen and first fixed here. Step one is
  done: gentle land is lit smoothly, cliffs stay faceted on purpose. The steps left are under Open.
- Palms and plants use painted leaf cut-outs, not built leaflets (his word on decals over geometry where it looks as good).

### Open, asked for by the owner
1. THE LAND, the rest of "geometric" (he wants it done with thought, a step at a time; these steps are the assistant's
   breakdown of his request, in the order proposed):
   - outlines: a hill's edge against the sky is still straight 11 m to 13 m segments;
   - colour: bands of height and slope still follow the grid;
   - surface: one flat green here (one flat white on Frostbite): give it a grain of grass and soil near the road;
   - the angle at which land turns from smooth to faceted is one guess for every circuit: a circuit may want its own.
   Step one has NOT been seen from the seat on Solstice, Frostbite, Cinder or Starfall.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- The Veil smears to a white wash at speed (that is motion blur, which is his call).
- A thin dark needle left of the Skyfall climb near 4110 m to 4150 m. Tan rail faces at the Skyfall, 4050 m to 4230 m.
- The flume shell's outside is drawn with the water texture.
- A plain stretch at 7300 m to 7440 m. A grey wash over the gorge from above near 5800 m, now and then.
- Never judged: the aqueduct arches and piers close up, trestles, the top of the Skyfall.
- Owed since early December: splash particles where the river meets its banks (only shader foam so far); a second set piece on
  the Table straight; a 0.4 m overlap at the Sluice.
- ANIMALS HERE: macaws and dragonflies. Under the animal rule, assume they fail until he passes them.

### How it is built (where to look)
- Scenery: `world/scenery/Rapids.js`, which extends `Monsoon.js`. The Veil's mountain is `world/VeilMountain.js`: everything
  there is laid out in the wall ride's own frame (metres along the wall, metres into the rock). The mountain is terrain up to
  about 40 m from the road; THE LAST FORTY METRES ARE A BUILT CLIFF, because the land grid cannot stand that close to a road
  without leaning through it.
- Water: river strips, `waterAt` / `waterNear` say where water is; `_contactFoam` cuts every prop at the waterline to make its
  collar (about 14,000 quads, one draw); `shoreMaterial`, `fallMaterial`, `plungeMaterial` in `render/Water.js`; waves cross the
  Veil lake (`render/Swell.js`, `thin`). Wakes: `game/Wakes.js` and `Water.js`.
- Land look: `world/props/hillskin.js` (turf skin and tufts), `cliffskin.js` (bedded cliff faces; Solstice's mesa uses it too,
  so a change here must be looked at there), `plants.js`.
- Cost: this is the heaviest circuit in triangles (about 2.1 M at the start, 520 draws). Its cull only re-tests a square of
  props when the camera has moved enough to change the answer (`_lazyCull`; `#debugcull` checks it, `#nolazycull` turns it off):
  that took script from 6.6 ms to 1.3 ms a frame in a back-to-back test. Shadows in the far cascades are cast from far shapes.
  The cloud machine's script timings for this circuit swing widely: compare only back to back.

### Not verified on his card or in Firefox
Smooth hills from the seat. Nothing here was changed on 14 December apart from shared code.
