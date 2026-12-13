// What every part of Game shares: the step of the simulation, what the address bar asked for, and which circuits stand for which worlds.
import { TrackFrame } from '../track/Track.js';
import { TRACKS, TRACK_ORDER, retireCircuit } from '../track/tracks.js';
import { THEMES, themeFor } from '../world/themes.js';

export const DT = 1 / 120;
export const HASH = new URLSearchParams(location.hash.slice(1));
export const TF = new TrackFrame();

// A circuit whose world does not exist cannot be dressed: it is left out here, once, and nothing later has to wonder.
for (const id of Object.keys(TRACKS)) if (!THEMES[TRACKS[id].world]) retireCircuit(id, `no world '${TRACKS[id].world}' in world/themes.js`);
export const themeOf = (id) => themeFor(TRACKS[id]);
// Worlds to build once at boot for their shaders: one circuit from each, however many circuits share it.
export const WARM_ORDER = TRACK_ORDER.filter((id, i, a) => a.findIndex((x) => TRACKS[x].world === TRACKS[id].world) === i);
export const WARM_WHEN_IDLE = true,
  warmWhenIdle = () => WARM_WHEN_IDLE || !!globalThis.__warmIdle; // (`__warmIdle`: tools/warm-cost.mjs turns it on to measure)
/** The entry in that list that stands for a circuit's world. */
export const warmId = (t) => (TRACKS[t] ? WARM_ORDER.find((x) => TRACKS[x].world === TRACKS[t].world) : undefined);
