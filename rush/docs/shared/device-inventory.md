# Device inventory (made by `node tools/device-inventory.mjs`; do not edit by hand)

Step 2 of `render-architecture-plan.md`: every place the game touches WebGL or three's renderer below drawing a scene,
read from the source with a parser, OUTSIDE the device (src/render/device/, where all of it is meant to end up). The device
layer (layer A) takes each of these; a row goes from this list when its site goes through the device, with the reference
pictures unchanged.

Totals: context 2, gl call 5, renderer internals 17, readback 2, timing 13, target 1, draw 0, compile 0, state 5, lifecycle 1, addon 6, tools (in page) 25. In 17 files: game/Prof.js 20, render/CardProf.js 17, render/GarageStage.js 6, render/Graphics.js 5, tools/console-check.mjs 5, tools/loss-card.mjs 5, tools/firefox-test.mjs 3, tools/shader-usage-card.mjs 3, tools/shader-usage.mjs 3, core/Determinism.js 2, tools/context-loss.mjs 2, world/props/softflame.js 1, Game.js 1, tools/base-card.mjs 1, tools/drive-watch.mjs 1, tools/meter-card.mjs 1, tools/warm-card.mjs 1.

## CONTEXT (2)
| file | line | in | what | code |
|---|---|---|---|---|
| src/game/Prof.js | 25 | installProf.hookUp | the renderer's own context | `r.getContext()` |
| src/render/CardProf.js | 87 | installGpuBy | the renderer's own context | `r.getContext()` |

## GL CALL (5)
| file | line | in | what | code |
|---|---|---|---|---|
| src/game/Prof.js | 26 | installProf.hookUp | gl.getExtension | `gl.getExtension('EXT_disjoint_timer_query_webgl2')` |
| src/game/Prof.js | 29 | installProf.hookUp | gl.bindBuffer | `gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)` |
| src/game/Prof.js | 46 | hookUp.disjoint | gl.getParameter | `gl.getParameter(ext.GPU_DISJOINT_EXT)` |
| src/render/CardProf.js | 88 | installGpuBy | gl.getExtension | `gl.getExtension('EXT_disjoint_timer_query_webgl2')` |
| src/render/CardProf.js | 92 | installGpuBy | gl.bindBuffer | `gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)` |

## RENDERER INTERNALS (17)
| file | line | in | what | code |
|---|---|---|---|---|
| src/core/Determinism.js | 76 | install | prototype patched: P.getExtension | `P.getExtension = function (name) { return name === 'KHR_parallel_shader_compile' ? null : ge.call(this, name);` |
| src/core/Determinism.js | 79 | install | prototype patched: P.getSupportedExtensions | `P.getSupportedExtensions = function () { return (gs.call(this) \|\| []).filter((n) => n !== 'KHR_parallel_shader` |
| src/game/Prof.js | 52 | installProf.hookUp | renderer.info | `r.info` |
| src/game/Prof.js | 53 | installProf.hookUp | renderer.info | `r.info` |
| src/game/Prof.js | 119 | installProf.hookUp | renderer.shadowMap | `r.shadowMap` |
| src/game/Prof.js | 121 | installProf.hookUp | renderer.shadowMap.render (written) | `sm.render = (...a) => { // (every render call asks for the shadows; only the first of a frame draws them) if (` |
| src/game/Prof.js | 132 | installProf.hookUp | method replaced: r.setRenderTarget | `r.setRenderTarget = (rt, ...a) => { // (each cascade begins by setting its own map as the target) if (rt && rt` |
| src/game/Prof.js | 310 | installProf.census | renderer.properties | `r.properties` |
| src/game/Prof.js | 319 | installProf | renderer method replaced: r.renderBufferDirect | `r.renderBufferDirect = function (cam, scene, geo, mat, ob) { census(ob, mat, geo); return rbd.apply(this, argu` |
| src/game/Prof.js | 327 | installProf | renderer method replaced: r.renderBufferDirect | `r.renderBufferDirect = rbd` |
| src/render/CardProf.js | 66 | installGpuBy | renderer.shadowMap | `r.shadowMap` |
| src/render/CardProf.js | 69 | installGpuBy | renderer.shadowMap.render (written) | `sm.render = function (...a) { inSh = true; try { return smR.apply(this, a); } finally { inSh = false; } }` |
| src/render/CardProf.js | 110 | installGpuBy | renderer method replaced: r.renderBufferDirect | `r.renderBufferDirect = function (cam, sc, geo, mat, ob) { const t = o.before(ob, mat); try { return rbd.apply(` |
| src/render/CardProf.js | 119 | installGpuBy | renderer method replaced: r.renderBufferDirect | `r.renderBufferDirect = rbd` |
| src/render/CardProf.js | 122 | installGpuBy | renderer.shadowMap.render (written) | `sm.render = smR` |
| src/render/CardProf.js | 148 | installGpuBy | renderer.shadowMap.render (written) | `sm.render = smR` |
| src/world/props/softflame.js | 326 | SoftFlames.constructor | renderer.state | `r.state` |

## READBACK (2)
| file | line | in | what | code |
|---|---|---|---|---|
| src/game/Prof.js | 30 | installProf.hookUp | readPixels | `gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)` |
| src/render/CardProf.js | 93 | installGpuBy | readPixels | `gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)` |

## TIMING (13)
| file | line | in | what | code |
|---|---|---|---|---|
| src/game/Prof.js | 34 | hookUp.begin | createQuery | `gl.createQuery()` |
| src/game/Prof.js | 35 | hookUp.begin | beginQuery | `gl.beginQuery(ext.TIME_ELAPSED_EXT, q)` |
| src/game/Prof.js | 38 | hookUp.end | endQuery | `gl.endQuery(ext.TIME_ELAPSED_EXT)` |
| src/game/Prof.js | 39 | hookUp.ready | getQueryParameter | `gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)` |
| src/game/Prof.js | 41 | hookUp.ms | getQueryParameter | `gl.getQueryParameter(q, gl.QUERY_RESULT)` |
| src/game/Prof.js | 42 | hookUp.ms | deleteQuery | `gl.deleteQuery(q)` |
| src/game/Prof.js | 45 | hookUp.drop | deleteQuery | `gl.deleteQuery(q)` |
| src/render/CardProf.js | 97 | installGpuBy.begin | createQuery | `gl.createQuery()` |
| src/render/CardProf.js | 98 | installGpuBy.begin | beginQuery | `gl.beginQuery(ext.TIME_ELAPSED_EXT, q)` |
| src/render/CardProf.js | 101 | installGpuBy.end | endQuery | `gl.endQuery(ext.TIME_ELAPSED_EXT)` |
| src/render/CardProf.js | 102 | installGpuBy.ready | getQueryParameter | `gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)` |
| src/render/CardProf.js | 104 | installGpuBy.ms | getQueryParameter | `gl.getQueryParameter(q, gl.QUERY_RESULT)` |
| src/render/CardProf.js | 105 | installGpuBy.ms | deleteQuery | `gl.deleteQuery(q)` |

## TARGET (1)
| file | line | in | what | code |
|---|---|---|---|---|
| src/render/GarageStage.js | 1285 | GarageStage._size | a target an addon owns, resized: this.floor.getRenderTarget() | `this.floor.getRenderTarget().setSize(Math.round(w * pr * 0.5 * s), Math.round(h * pr * 0.5 * s))` |

## DRAW (0)
| file | line | in | what | code |
|---|---|---|---|---|

## COMPILE (0)
| file | line | in | what | code |
|---|---|---|---|---|

## STATE (5)
| file | line | in | what | code |
|---|---|---|---|---|
| src/render/CardProf.js | 129 | installGpuBy.before | getRenderTarget | `r.getRenderTarget()` |
| src/render/Graphics.js | 123 | Graphics.constructor | setPixelRatio | `renderer.setPixelRatio(1)` |
| src/render/Graphics.js | 124 | Graphics.constructor | renderer.outputColorSpace | `renderer.outputColorSpace` |
| src/render/Graphics.js | 125 | Graphics.constructor | renderer.toneMapping | `renderer.toneMapping` |
| src/render/Graphics.js | 418 | Graphics.resize | setSize | `this.renderer.setSize(w, h, false)` |

## LIFECYCLE (1)
| file | line | in | what | code |
|---|---|---|---|---|
| src/Game.js | 1093 | Game._blackBox | webglcontextlost | `cv.addEventListener('webglcontextlost', () => (this._boxLost = (this._boxLost \|\| 0) + 1))` |

## ADDON (6)
| file | line | in | what | code |
|---|---|---|---|---|
| src/render/GarageStage.js | 912 | GarageStage._build | new Reflector | `new Reflector(floorGeo, { shader: floorShader, textureWidth: 1024 * s, textureHeight: 1024 * s, multisample: h` |
| src/render/GarageStage.js | 1018 | GarageStage._build | new EffectComposer | `new EffectComposer(r)` |
| src/render/GarageStage.js | 1019 | GarageStage._build | new RenderPass | `new RenderPass(scene, this.camera)` |
| src/render/GarageStage.js | 1020 | GarageStage._build | new UnrealBloomPass | `new UnrealBloomPass(new Vector2(512, 512), 0.34, 0.45, 1.05)` |
| src/render/GarageStage.js | 1022 | GarageStage._build | new OutputPass | `new OutputPass()` |
| src/render/Graphics.js | 286 | Graphics._buildLights | new CSM | `new CSM({ camera: this.camera, parent: this.scene, cascades: q.shadowSize >= 4096 ? 4 : 3, maxFar: 1100, mode:` |

## TOOLS (in page) (25)
| file | line | in | what | code |
|---|---|---|---|---|
| tools/base-card.mjs | 68 |  | renderer.info | `changes.push(q + ':' + (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).length);` |
| tools/console-check.mjs | 28 |  | renderer.getContext | `gl = r.getContext(),` |
| tools/console-check.mjs | 29 |  | renderer.properties | `pr = r.properties.get(sh.fx.mat).currentProgram;` |
| tools/console-check.mjs | 31 |  | gl.getProgramParameter | `const out = ['link ' + gl.getProgramParameter(pr.program, gl.LINK_STATUS), (gl.getProgramInfoLog(pr.program) \|` |
| tools/console-check.mjs | 32 |  | gl.getAttachedShaders | `for (const s of gl.getAttachedShaders(pr.program) \|\| [])` |
| tools/console-check.mjs | 33 |  | gl.getShaderParameter | `out.push('shader ' + gl.getShaderParameter(s, gl.COMPILE_STATUS) + ' ' + (gl.getShaderInfoLog(s) \|\| '').slice(` |
| tools/context-loss.mjs | 34 |  | renderer.getContext | `const gl = window.__game.gfx.renderer.getContext();` |
| tools/context-loss.mjs | 35 |  | gl.getExtension | `window.__lose = gl.getExtension('WEBGL_lose_context');` |
| tools/drive-watch.mjs | 27 |  | renderer.getContext | `return { u: G.race.player.u % G.world.track.count, f: G.gfx.device.stats.frame, lost: r.getContext().isContext` |
| tools/firefox-test.mjs | 41 |  | renderer.getContext | `gl = R.getContext(),` |
| tools/firefox-test.mjs | 42 |  | gl.getExtension | `dbg = gl.getExtension('WEBGL_debug_renderer_info');` |
| tools/firefox-test.mjs | 47 |  | gl.getParameter | `renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),` |
| tools/loss-card.mjs | 46 |  | renderer.info | `const progs = (g) => (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs);` |
| tools/loss-card.mjs | 71 |  | renderer.domElement | `const c = g.gfx.renderer.domElement, W = c.width, H = c.height;` |
| tools/loss-card.mjs | 105 |  | renderer.getContext | `const gl = g.gfx.renderer.getContext(), lose = gl.getExtension('WEBGL_lose_context');` |
| tools/loss-card.mjs | 158 |  | renderer.domElement | `const gcv = st.renderer.domElement;` |
| tools/loss-card.mjs | 174 |  | renderer.getContext | `const gameGlLost = g.gfx.renderer.getContext().isContextLost();` |
| tools/meter-card.mjs | 44 |  | renderer.info | `const info = w.__game.gfx.renderer.info.render, waits = [], ms = [];` |
| tools/shader-usage-card.mjs | 169 |  | renderer.info | `return { ready: true, programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).le` |
| tools/shader-usage-card.mjs | 174 |  | renderer.info | `for (const q of ['ultra', 'medium']) { g.settings.set('quality', q); const r = await w.__det.until(() => g.app` |
| tools/shader-usage-card.mjs | 180 |  | renderer.info | `return { ready: !!up.ready, screens: opened.join(' '), programs: (g.gfx.device ? g.gfx.device.stats.programs :` |
| tools/shader-usage.mjs | 170 |  | renderer.info | `return { ready: true, programs: (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs).le` |
| tools/shader-usage.mjs | 182 |  | renderer.info | `out.push(q + ':' + (r.ok ? 'done' : 'NOT DONE') + ':' + (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.re` |
| tools/shader-usage.mjs | 203 |  | renderer.info | `return { ready: !!up.ready, screens: opened.join(' '), programs: (g.gfx.device ? g.gfx.device.stats.programs :` |
| tools/warm-card.mjs | 42 |  | renderer.info | `const progs = (g) => (g.gfx.device ? g.gfx.device.stats.programs : g.gfx.renderer.info.programs);` |
