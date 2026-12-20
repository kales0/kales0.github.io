import './core/Determinism.js'; // (first of all: off unless the address asks for it, `det=`; see the file)
import { Game } from './Game.js';
import './jobs/index.js';
import { serveJobs } from './core/Jobs.js'; // (what the worker threads can do: the page knows the same jobs, for when there are no workers)
import './game/Remote.js'; // (the game can be looked at from the page that holds it: see the file)

// This one script is both the game and its worker threads (core/Jobs.js). Where there is no page, it is a worker.
if (typeof document === 'undefined') serveJobs();
else start();

function start() {
  const canvas = document.getElementById('game');
  const ui = document.getElementById('ui');
  try {
    const game = new Game(canvas, ui);
    game.boot();
  } catch (err) {
    console.error(err);
    ui.innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;font:600 20px sans-serif;color:#fff4e0;pointer-events:auto">Solstice Rush needs WebGL 2 and could not start on this device.<br><br><small style="opacity:.7">${String((err && err.message) || err)}</small></div>`;
  }
}
