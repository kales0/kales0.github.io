# Firefox: the browser the owner plays in

## Now

The owner plays and tests in Firefox on Windows. The cloud workspace has only Chrome, with a software renderer. For days the
assistant built against Chrome, and when he reported a fault it could not see, answered "cannot reproduce". His words, 14 December:
- "you should ALWAYS refer to firefox behavior when debugging, I am testing primairly on firefox"
- "to be clear I wanted you to reference firefox documentation and uniqu requirements ofr webgl instead of just igoring it
  exists, often you'ds be like oh surprise firefox works different, like why you neglecting such a vital part of the web?"
- "it si absurd when I have a issue and you keep saying cannot reproduce, but you just are not even thinking about firefox"

WHAT THIS MEANS IN PRACTICE. He set the balance himself on 15 December: "I know this may be confusing but you don't need to
explicitly check firefox for every change we do, I need it working in chrome too. Just, when we are debugging a issue firefox
must immediately be considered".
1. DEBUGGING A FAULT HE REPORTS: Firefox is considered at once. The first question is what Firefox does differently in the part
   of the web platform the fault touches. Look it up (MDN, Bugzilla, the WebGL and Web Audio specs) before testing, and say what
   was found. "Cannot reproduce in Chrome" is never an answer.
2. ORDINARY CHANGES do not each need a Firefox check. The game must work in Chrome as well as Firefox: build to the web
   standard, test where testing is possible (the cloud's Chrome; his own Chrome on his card, see `05-working-method.md`).
3. Say plainly when something was not checked in Firefox, without making a ritual of it.
4. His Firefox is a diagnostic tool when a fault needs it: it prints WebGL errors to the web console with a description;
   `about:support` (Graphics) names the compositor and driver; `about:crashes` lists crash reports.

## Known differences that touch this game (looked up 14 December 2026; re-check, browsers change)

SHADER COMPILING
- Firefox does not expose `KHR_parallel_shader_compile` (Bugzilla 1736076, open; caniuse lists Firefox as not supported
  through version 155; MDN's table says No). Chrome and Edge do.
- With it, a page can ask whether a shader has finished without waiting. Without it, MDN's own example notes that checking
  "will jank". So in Firefox, a shader that is first needed mid-race stalls the frame; Chrome hides this.
- Bears on: every first-use hitch he reports (the cockpit view on first switch; set pieces; anything first shown mid-race).
  The game warms shaders at load with three.js `compileAsync`; in Firefox that cannot be awaited the same way. NOT VERIFIED how
  much of the warm-up actually completes before the race in Firefox. A hitch he feels in Firefox that the cloud cannot see is
  to be expected, not doubted.

SOUND
- Firefox's default autoplay policy holds a new `AudioContext` suspended until the page has had a user gesture, and it does
  this by not running the context at all rather than by muting it (Bugzilla 2042862, 1540599).
- Bears on: the ear-splitting burst on the title screen, which he could only get in Firefox. Anything started while the
  context is held can sound at once when it is released. The cure made on 14 December (car sounds do not exist outside a race)
  fits this; it was reached by reading his recording, not by reading Firefox's policy, which should have been step one.

WEBGL ERRORS AND LIMITS
- Firefox reports WebGL errors as console warnings with a message (MDN, WebGL best practices). Ask him for the console.
- Firefox prefs exist to imitate weaker machines: `webgl.min_capability_mode`, `webgl.disable-extensions` (same page).

## Not yet looked up (do these before the next fault in each area, and move the answer above)
- How Firefox on Windows handles lost WebGL contexts and memory pressure (the whole-browser close in free camera on Deeps).
- Which depth buffer formats and precision his Firefox gives (far flicker).
- Non-blocking read-back (`fenceSync` + `getBufferSubData`) in Firefox: the planned brightness meter depends on it
  (`issues/headlamps-by-brightness.md`).
- Pointer and slider events (the options sliders were fixed for dragging; not checked in Firefox).
- Frame pacing at 165 Hz and `requestAnimationFrame` timing.

## Sources
- MDN, WebGL best practices: https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices
- Bugzilla 1736076 (KHR_parallel_shader_compile not exposed): https://bugzilla.mozilla.org/show_bug.cgi?id=1736076
- caniuse, KHR_parallel_shader_compile: https://caniuse.com/wf-khr-parallel-shader-compile
- Bugzilla 2042862 and 1540599 (Web Audio autoplay): https://bugzilla.mozilla.org/show_bug.cgi?id=2042862 , https://bugzilla.mozilla.org/show_bug.cgi?id=1540599
