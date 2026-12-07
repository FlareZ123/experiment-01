'use strict';
function wallOpeningOrder(hand,goingSecond,base){
 const has=n=>hand.includes(n);
 const ratAccess=has('Alolan Rattata')||has('Buddy-Buddy Poffin')||has('Artazon');
 const mobility=has('Float Stone')||has('Jet Energy')||has('Capture Energy')||has('Psychic Energy')||has('Blend Energy GRPD');
 if(!has('Mimikyu')||!ratAccess||!mobility)return base;
 return ['Mimikyu',...base.filter(n=>n!=='Mimikyu')];
}
function earlyMachPriority({turn,spreadThreat,hasMachoke,hasMachop,ratPresent,freeBench}){
 if(turn>5||!spreadThreat||hasMachoke||hasMachop||!freeBench)return null;
 return ratPresent?125:85;
}
function shieldAxes({urgentSpread,poisonReady,ratMissing,garbMissing,machokeMissing}){
 return [
  ...(ratMissing?[{names:['Alolan Rattata'],weight:urgentSpread?210:150}]:[]),
  ...(garbMissing?[{names:['Trubbish'],weight:urgentSpread&&poisonReady?40:150}]:[]),
  ...(machokeMissing?[{names:['Machop'],weight:urgentSpread?260:100}]:[])
 ];
}
function adaptiveBallThreshold({turn,missingRat,eligibleRatHost,fuelReady,poisonReady,missingMachoke,eligibleMachHost,spreadThreat,benchCount,oppPowered,missingBasic,ownBoardCount}){
 if(turn>=3&&missingRat&&eligibleRatHost&&fuelReady&&poisonReady)return -75;
 if(turn<=6&&missingMachoke&&eligibleMachHost&&spreadThreat&&benchCount>=2&&oppPowered)return -75;
 if(turn<=4&&missingBasic&&ownBoardCount<=1&&oppPowered)return -60;
 return 0;
}
module.exports={wallOpeningOrder,earlyMachPriority,shieldAxes,adaptiveBallThreshold};
