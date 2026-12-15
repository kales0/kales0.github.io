// The Grand Prix cups, in the order the cup screen shows them. This is the only place a cup is written down.
//   id      what a player's results are saved under: keep it for as long as the cup is the same cup
//   trophy  which trophy design it is played for (render/Trophy.js: 'chalice', 'outlands', 'tworoads')
//   tracks  circuit ids (file names in track/layouts), in running order. Any number of them.
// A circuit that is not in any cup is still in Select Course. A cup naming a circuit that does not exist loses that round
// (with a warning in the console) and a cup left with none is not shown, so deleting a circuit's file never breaks the game.
export const CUP_LIST = [
  { id: 'crossroads-cup', name: 'Crossroads Cup', trophy: 'chalice', colors: ['#ff7a3a', '#4fd2ff'], tracks: ['solstice', 'frostbite', 'cinder', 'starfall'] },
  // The Frontier Cup: the second Grand Prix. (It replaced the Outlands Cup, whose four circuits were its first drafts and are
  // gone; their worlds live on as the parents of these four's worlds in world/scenery: Monsoon.js, Leviathan.js, Narrows.js
  // and Broadside.js, each the class its Frontier world extends. The 'outlands' trophy design is kept, unused.)
  { id: 'frontier-cup', name: 'Frontier Cup', trophy: 'tworoads', colors: ['#3fe0b0', '#ff5a4a'], tracks: ['rapids', 'wake', 'deeps', 'dreadnought'] },
];
