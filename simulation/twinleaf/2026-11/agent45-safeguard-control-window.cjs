'use strict';
// Deliberately narrow extension: Electrike PRC has a 10-damage paralysis
// attack, but is a known support body in the control board family. A visible
// aggressive/unknown printing still excludes the window.
const WALL='Mimikyu PAL',MAX='Shadow Rider Calyrex VMAX CRE';
const CONTROL=new Set([WALL,'Snorlax PGO','Robo Substitute PHF',"Lillie's Poké Doll CEC",'Girafarig LOT','Wobbuffet PHF','Regirock XYP','Galarian Stunfisk SSH']);
function isControlBoard(names,extended=false){
 return Array.isArray(names)&&names.length>0&&names.every(n=>CONTROL.has(n)||(extended&&n==='Electrike PRC'));
}
function wallWindow(active,bench,extended=false){
 return active===WALL&&Array.isArray(bench)&&isControlBoard([active,...bench],extended);
}
function reserveWallSlot({opponentNames,ownNames,occupied,capacity,wallCopies,lostWalls,deckCount,heldWall,discardWall,canRecover}){
 return isControlBoard(opponentNames,true)&&opponentNames.includes(WALL)&&
  ownNames.includes(MAX)&&!ownNames.includes(WALL)&&Number.isSafeInteger(capacity)&&capacity>=5&&
  occupied===capacity-1&&wallCopies>lostWalls&&
  (heldWall||discardWall&&canRecover||deckCount>2);
}
function allowLabWallKO(stadium,extended=false){return !extended||stadium!=='Chaotic Swell';}
module.exports={isControlBoard,wallWindow,reserveWallSlot,allowLabWallKO};
