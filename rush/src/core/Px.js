// ONE NUMBER FOR EVERYTHING SIZED IN PIXELS. Sparks, flakes, lanterns, embers and lamps drawn as points are given their size in
// pixels of the picture, and the picture is no longer always the size of the screen: with render scale at 200 % (or super
// sampling) each was half as big on the screen as at 100 %, a quarter of its area; at 50 %, twice. PX.value is the picture's
// scale against the screen (1 at 100 %), set by Graphics whenever the picture's size changes, and every such shader
// multiplies by it. (The owner, 14 December, at 200 %: the avalanche's snow was "just like nothing".)
export const PX = { value: 1 };
