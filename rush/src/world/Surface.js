// WHAT A THING IS MADE OF. (The owner, 11 December: "basic polygonal shapes are not acceptable .. using TEXTURES on our
// objects and worlds .. near photo realism, high quality but game".) Every prop used to be flat colour: a wall, a plank
// and a steel plate differed in hue and in nothing else. Now every vertex of a prop also says which SURFACE it is, and the
// shared prop material (render/SurfaceTex.js) gives each surface its own grain: panel seams and rivets on plate, pitting
// and rust on iron, board marks and pores on concrete, planks with their grain and joints, coursed masonry with recessed
// mortar, the facets and strata of rock, weave on cloth, leaf on foliage, trowel marks and cracks on plaster, straw on
// thatch. It costs three texture samples a pixel and no triangles.
//
// A kit does not have to say anything: it hands its palette here once (`registerPalette(P)`), and each colour is given a
// surface by its NAME in the palette (`teak` is wood, `hull` is plate, `basalt` is rock). `over` puts right what a name
// gets wrong; `s.surf('metal')` in a prop's builder says it outright for what follows, until `s.surf(null)`.
// No three.js in here: the worker threads that build props import it too.
export const SURF = {
  paint: 0,
  metal: 1,
  iron: 2,
  concrete: 3,
  wood: 4,
  masonry: 5,
  rock: 6,
  cloth: 7,
  foliage: 8,
  plaster: 9,
  snow: 10,
  thatch: 11,
  ground: 12,
  tile: 13,
  hull: 14, // a ship's plating: fine panel lines, small vents, fasteners, faded lettering (render/SurfaceTex.js)
  grass: 15, // the land's grass: clumps, blades, gaps of soil; its fourth channel is the land's slow variation (render/SurfaceTex.js)
};
export const SURF_COUNT = 16;

const RULES = [
  [/^(d?wood|d?teak|d?timber|d?plank|bark|bamboo|char)$/, 'wood'],
  [/^(d?steel|d?hull|plate|panel|foil|gold|brass|copper|silver|grey|dark)$/, 'metal'],
  [/^(iron|rust|tar)$/, 'iron'],
  [/^(concrete|deck)$/, 'concrete'],
  [/^(d?stone|lash|d?slate|brick)$/, 'masonry'],
  [/^(d?basalt|obsidian|d?rock\d?|karst|ochre|ash|smoke)$/, 'rock'],
  [/^(d?leaf|lime|olive|pine\d?|moss|garden\d?|autumn)$/, 'foliage'],
  [/^(cream|sand|d?plaster|mauve|rose|d?bone|tusk)$/, 'plaster'],
  [/^(snow|shade)$/, 'snow'],
  [/^(thatch)$/, 'thatch'],
  [/^(rope)$/, 'cloth'],
];
const byHex = new Map();

/** A kit's palette, by name: every colour in it is given the surface its name stands for. `over`: { name: surface }. */
export function registerPalette(P, over = {}) {
  for (const k in P) {
    if (typeof P[k] !== 'number') continue;
    let name = over[k];
    if (!name) for (const [re, s] of RULES) if (re.test(k)) name = s;
    if (name && SURF[name] !== undefined) byHex.set(P[k], SURF[name]);
  }
}
/** One colour, said outright: `surface(0x8a5a44, 'wood')`. */
export const surface = (hex, name) => byHex.set(hex, SURF[name] ?? 0);
/** The surface of a colour as a prop's builder gives it (a number of the palette; anything else is paint). */
export const surfOf = (col, base = 0) => (typeof col === 'number' ? (byHex.get(col) ?? base) : base);

// DECALS (render/DecalTex.js draws them; world/Geo.js `decal` lays them). Each name is one cell of the decal sheet. The
// order is the cell's layer: add new cells at the END only (a cell's number is baked into every prop that uses it).
export const DECAL_NAMES = [
  'louvre',
  'grille',
  'ribs',
  'rivets',
  'boltring',
  'hatch',
  'panel',
  'fan',
  'window',
  'windowlit',
  'planks',
  'hazard',
  'chevron',
  'stencil1',
  'stencil2',
  'stencil3',
  'stencil4',
  'seam',
  'ladder',
  'lattice',
  'grasstuft',
  'solarcells',
  'chain',
  'helipad',
  'helih',
  'crackglow',
  'ashlar',
  'stud',
  'lamp',
  // (round 15, "render")
  'leafcard',
  'lancet',
  'lancetlit',
  'batten',
  'tuftgreen',
  'tuftstraw',
  // (round 17, "card", for "rapids")
  'frond',
  'frondDry',
  // (round 18, the cliff town)
  'stain',
  'brickpatch',
];
export const DECAL_COUNT = DECAL_NAMES.length;
export const DECAL = Object.fromEntries(DECAL_NAMES.map((n, i) => [n, i]));
