// The worlds: the sky, ground, road paint, scenery and districts a circuit is dressed in.
//   a world is ONE file in world/scenery that exports WORLD, found by the build without being listed anywhere (tools/registry.mjs
//   writes scenery/index.js from what is in that folder); its id is the file's name in lower case, and that is what a circuit's
//   `meta.world` names. Delete the file and the world is gone: a circuit that still asks for it is left out with a warning.
import { WORLDS } from './scenery/index.js';

export const THEMES = WORLDS;

/**
 * The theme a circuit is dressed in: its world's, with whatever the circuit's own `meta.theme` changes or adds (the extras its
 * roads need, its weather). `track` is an entry of TRACKS. Worked out once per circuit.
 */
const MADE = new Map();
export function themeFor(track) {
  let t = MADE.get(track.id);
  if (!t) {
    const base = THEMES[track.world];
    if (!base) throw new Error(`circuit '${track.id}' wants world '${track.world}', and there is none`);
    MADE.set(track.id, (t = { ...base, ...(track.theme || {}), world: track.world }));
  }
  return t;
}
