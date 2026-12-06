'use strict';
// A temporary CardList containing physical cards from the actor's hand is
// still an own-hand discard prompt; never infer a hidden zone from names.
function actorHandPool(source,hand){
 if(!Array.isArray(source)||!Array.isArray(hand)||!source.length)return false;
 const counts=new Map();for(const c of hand)counts.set(c,(counts.get(c)||0)+1);
 for(const c of source){if(!counts.get(c))return false;counts.set(c,counts.get(c)-1);}return true;
}
function safeDiscardPayment(scores,amount=2,emergency=false){
 return scores.length>=amount&&(emergency||scores.slice().sort((a,b)=>b-a).slice(0,amount).every(x=>x>=0));
}
function piersBeforeRefill({hasRefill,wanted,ratCanEvolve,garbCanEvolve,hasStadium,hasCapsule,readyRat,poisonReady,missingFuel,openingCapture,evolutionTM}){
 if(!hasRefill)return true;
 if(readyRat&&poisonReady&&missingFuel)return true;
 if(wanted==='Alolan Raticate'&&ratCanEvolve)return true;
 if(wanted==='Garbodor'&&garbCanEvolve&&hasStadium)return true;
 if(wanted==='Brute Bonnet'&&hasCapsule)return true;
 if(openingCapture||evolutionTM)return true;
 return false;
}
function tempoOpeningOrder(hand,goingSecond){
 const held=n=>hand.includes(n);
 const twoLine=hand.filter(n=>['Alolan Rattata','Trubbish','Machop','Baltoy','Poochyena'].includes(n)).length>=2||held('Buddy-Buddy Poffin');
 const tm=goingSecond&&twoLine&&held('Technical Machine: Evolution')&&hand.some(n=>['Capture Energy','Jet Energy','Psychic Energy','Blend Energy GRPD','Ignition Energy'].includes(n));
 if(tm)return ['Budew','Cleffa','Mimikyu','Alolan Rattata','Baltoy','Trubbish','Poochyena','Machop','Brute Bonnet'];
 return ['Budew','Cleffa','Alolan Rattata','Mimikyu','Baltoy','Trubbish','Poochyena','Machop','Brute Bonnet'];
}
module.exports={actorHandPool,safeDiscardPayment,piersBeforeRefill,tempoOpeningOrder};
