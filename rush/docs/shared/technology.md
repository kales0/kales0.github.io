# Modern technology: what the game could use

The owner, 17 December: "always be thinking of modern technologies and how they could add to our game, that we are
considering if any of the following should be utilized". His standard alongside it: "my goals for this game are boundless,
we will be pushing graphics far beyond what we have now using every trick ever done for a multi million $ game ... but we
also expect excellent performance".

STANDING INSTRUCTION: whenever a system is designed, rebuilt or fixed, check this list for what a modern engine would use
there, and either use it or say why not. When something new is adopted or ruled out, write it under its heading below with
the reason and the measurement.

## Where the game runs (what limits the choice)
- A browser: three.js r170 on WebGL2, one HTML file. The owner's card is an RTX 3080 Ti; Chrome and Firefox
  (`firefox.md`). The frame is bound by draw calls issued from script (`performance.md`), not by triangles or pixels.
- WebGL2 has no compute shaders, no hardware ray tracing, no mesh shaders, no variable rate shading, and no access to
  vendor upscalers (DLSS, XeSS, FSR 2/3 frame generation). WebGPU (Chrome and Edge since 113, 2023; Firefox since 141 on Windows, 22 July 2025: both of his browsers have it) has
  compute shaders,
  storage buffers and indirect drawing, and three.js has a WebGPU renderer and a node-based shader system (TSL). Moving to
  WebGPU is the door to much of the list below (GPU-driven culling and drawing, which attack our draw-call bound directly;
  compute-based GI and probes; GPU particles; clustered lights). Assessing that move is the first entry of the evaluation.

## The list, as he gave it (to be evaluated, each: fits / later / not on this platform, with reasons)

Rendering & Graphics: Ray Tracing; Path Tracing; Global Illumination; Lumen; Nanite; Virtual Shadow Maps; Physically
Based Rendering (PBR); Volumetric Fog; Subsurface Scattering; Screen Space Reflections (SSR); Ambient Occlusion (SSAO /
RTAO); DLSS; FSR; XeSS; Frame Generation; Temporal Anti-Aliasing (TAA); Mesh Shaders; Variable Rate Shading (VRS); High
Dynamic Range (HDR); Radiance Caching; Signed Distance Fields (SDF); MegaLights; Substrate.

Architecture & Core Systems: Entity Component System (ECS); Data-Oriented Design (DOD); Multi-threading; Job System;
Garbage Collection; Memory Pooling; Asset Streaming; World Partition; Level of Detail (LOD); Hierarchical Level of Detail
(HLOD); Occlusion Culling; Frustum Culling; Deterministic Lockstep; Rollback Netcode; Client-Side Prediction; Server
Reconciliation; Replication.

Physics & Simulation: Rigid Body Dynamics; Soft Body Physics; Cloth Simulation; Fluid Dynamics; Inverse Kinematics (IK);
Ragdoll Physics; Procedural Animation; Motion Matching; Control Rig; Chaos Physics; Havok; PhysX; Raycasting; Spatial
Partitioning; Octree; Bounding Volume Hierarchy (BVH).

AI & Procedural Generation: Behavior Trees; Finite State Machines (FSM); Utility AI; Goal-Oriented Action Planning (GOAP);
NavMesh; Pathfinding; A* Algorithm; Procedural Content Generation (PCG); Wave Function Collapse; Perlin Noise; Simplex
Noise; Neural Rendering; Machine Learning Deformers; Generative AI NPCs.

Audio: Spatial Audio; HRTF (Head-Related Transfer Function); Ray-Traced Audio; Convolution Reverb; Procedural Audio;
Dynamic Mixing; FMOD; Wwise; MetaSounds.

APIs, Shaders & Tooling: DirectX 12 Ultimate; Vulkan; Metal; HLSL; GLSL; Compute Shaders; Visual Scripting; Blueprints;
Node-Based Editors; Hot Reloading; Live Coding; Profiling; Frame Debugger; PIX; RenderDoc.

## WebGPU was never weighed (17 December)
The owner: "why would you not have implemented this in WebGPU from day 1 then ?" No decision was ever recorded: the game was
built on three's WebGL renderer by default, and WebGPU was not weighed against his standard, though both his browsers had it.
A move is not a switch: every shader of ours is GLSL put in through `onBeforeCompile` hooks and `ShaderMaterial`, and three's
WebGPU renderer takes its shaders through its node system (TSL), so the move means rewriting the game's shaders. The
evaluation (NEXT.md) is to weigh that cost against what it opens (GPU-driven drawing for the draw-call bound, compute).

## Decided so far
- WEBGPU: NOT NOW (17 December): "we'll not do the webgpu rewrite just yet, lets just keep focusing on developing this game
for now cause it will be a lot of tokens I'll decide when it is time". The game stays on WebGL2; new work is written so a later move is not made harder
(shader logic kept in few, shared places).
Nothing yet. (Already in the game, to be written up properly by the evaluation, not assumed adequate: PBR materials
(three's standard material), cascaded shadow maps, HDR rendering with tone mapping, camera motion blur by reprojection,
a temporal resolve for far pixels, bloom, LOD and far versions of props, frustum culling, worker threads for prop building,
noise (fbm) for terrain.)
