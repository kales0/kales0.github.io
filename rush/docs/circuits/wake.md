# Leviathan's Wake (id `wake`; world Boreas, the sea ice; a DAY circuit under a midnight sun)

## Now

Distilled on 14 December 2026 from every note about this circuit in the old log (all read, none left below). Edit this in
place when the circuit changes. The raw notes by day are in `../archive/`.

### The story of this place (every prop decision stems from it)
As last written, early December, under the name "Leviathan Sound"; names and details have moved since, so confirm with the owner before leaning on it, then rewrite this paragraph.
- World: Boreas, the sea ice.
- Look: midnight sun: rose and apricot light, lilac ice, painted timber.
- Signature: a tube through a berg, hops over open water with whales going over the top, a frozen breaking wave ridden inside the curl, an icebreaker's deck.
RULE (owner, 14 December): "every level needs a narritive and all prop decisions stem from it". Before adding, moving or dressing anything here, say what it adds to this story. If it adds nothing, it does not go in.

### What is on the lap
- THE STALWART, an icebreaker 270 m long that the road runs through: in at the bow under a raised bow door on hinge towers, out
  down the stern slipway (plated, framed, piped, lit). She faces the traffic. Containers on deck.
- THE BLUE ROOM: a tube through a berg. Clear blue ice.
- THE GREAT WAVE: a frozen breaking wave ridden as a quarter-pipe (inside edge flat, outside edge at 80 degrees).
- THE COLOSSUS: a serpent woven under the viaduct. Tail on the left, a coil under the road between piers, a sailed coil on the
  right, and a head beside the launch that follows the cars, lifts and gapes.
- BLACK ICE: the shortcut, a ribbon of lake ice (the road is 12 m over the sea there). THE BRINK opens 190 m before its bend.
- Whales breaching over the road, spouts and blowholes; whalers' camps with masts and pennants, lookout towers, crushed hulks;
  hoops of lashed rib; seals; bergs, hummocks of broken plate, the sawn berg.
- Lap about 9.85 km.

### Settled by the owner
- The tunnel is ICE, not glass, and it is clear from inside as it is from outside: "there is no glass they are both ice, but
  for some reason solid opaque ice was used on the interior". (The inner wall is now see-through and the solid blue patches that
  then showed, "cancerous blotches of blue", are hidden.)
- No road forced onto the pack ice: no lane, windrows, lines, dashes or studs. His rule for open areas on every circuit.
- The tunnel's road is dark, not lit up by a general fill ("the wake tunnel makes no sense ... it is weirdly super bright").
- The sawn berg stays: "ah how it is now is fine, the berg".

### Open, asked for by the owner (in his order: 1 is first next session)
1. THE SHIP'S BOW TIP: "has this weird really thin part and it flickers as I move.. the top used to look smoother it is the raised
   up front of the ship but it has liek weird jagged shapes now at the tip there"; "well used to as in dozens of revisions ago so
   who knows what did it, just need it fixed". Rebuild the tip smooth, with thickness. Do not hunt the cause.
2. THE SERPENT (the Colossus): "something is very wrong with his neck here"; "his body turns to abrutpy here,.. like it should be
   a more curvy transition"; "make it more smooth, curvy". He drew a red line over an overhead still. Each length of the body is
   laid as a straight run between points (`world/Colossus.js arch()`): it must be one sinuous curve. It is also an ANIMAL: it
   falls under the animal rule (`../shared/animals.md`).
3. THE WHALE: "thsi whale is not moving like.. at all.. just kinda bobbing, may as well be dead". Breaks the animal rule. Study
   footage of whales swimming and breaching, frame by frame, first.
4. Detail back in the clear tunnel ice: making it see-through removed the bubbles and fractures it had. Fine bright cracks and
   bubbles inside clear ice, not solid patches.
5. THE MOON: "am I crazy or does it look liek the clouds are physically wrapping around the moon?" Draw the moon behind the
   clouds. The sky code is shared: check each circuit that has a moon.

### Known faults nobody has asked about (found by reviews; the assistant's list, NOT his tasks)
- Stretches still sparse from the seat near 3900 m and 4450 m.
- A pale straight band beside the road from about 5000 m to 6750 m (not the shoulder; cause not found).
- The landing near 1150 m to 1200 m comes down on nothing.
- The open-water edge is stair-stepped in places.
- The chute banner lettering is too small to read from the seat.
- Never judged by anyone: the whalers' station, the hulk, the bone pile, the rollers in motion.

### How it is built (where to look)
- Scenery: `world/scenery/Leviathan.js` is the base and `Wake` extends it (the Blue Room is `_blue`, the wave `_wave`, the sea
  `_sea`, the ship `_stalwart`). The ship: `world/Stalwart.js` (`Shell.quad(..., out)` turns every quad outward, so nothing in
  her can be inside out; anything whose edge shows has an inner skin). The serpent: `world/Colossus.js`, ticked from `Wake.tick`.
  Props: `world/props/whalers.js`, `floemarks.js`, `pressridge.js`, `iceberg.js`, `bergstand.js`, `icepier.js`.
- The sea is under ice here: no contact foam (`contact: false`), no swell under the ice. Sky: `midnightsun`, few wide clouds.
- Ice takes the sun's shadows (since round 16). Its land has its own shader, not the shared surface texture.
- TWO SHARED-CODE TESTS BY THIS CIRCUIT'S NAME exist in `render/TrackMesh.js` (the tunnel road's fill). They should be values in
  this circuit's own file: see `../02-owner-rules.md`.
- Day headlamps currently switch on in the Blue Room because it is a tube. That is the rejected logic
  (`../../issues/headlamps-by-brightness.md`).

### Not verified on his card or in Firefox
The clear tunnel ice from inside in motion; the pack ice without road markings.
