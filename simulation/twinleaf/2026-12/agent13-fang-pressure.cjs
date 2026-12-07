'use strict';
// A prospective decision, never a peek at the opposing hand or hidden zones.
const DENIAL_STADIUM='Path to the Peak';
const DCE='Double Colorless Energy';
function threatFromPublic(cards){
 return cards.some(c=>c.ruleBox&&c.hasAbility)||cards.some(c=>/Regidrago V|Shadow Rider Calyrex V|Mew V|Genesect V|Lillie's Clefairy ex|Tapu Lele-GX|Dedenne-GX|Squawkabilly ex/.test(c.name));
}
function disruptHand({turn,opponentHand,ownHand,readyAttack,poisonReady,winningAttack,setupDebt,protectedPieces,hasBetterRefill,pathLive,threat}){
 if(turn<2||winningAttack||!threat||!pathLive)return false;
 // Do not exchange a known route to a KO for a speculative reset.
 if(readyAttack&&poisonReady)return opponentHand>=6&&ownHand<=4&&protectedPieces<=1;
 return opponentHand>=5&&ownHand<=3&&!hasBetterRefill&&protectedPieces===0&&setupDebt>0;
}
function completionEnergy(units,hand,temple=false){
 if(units>=3)return [];
 if(temple)return units===2?hand.filter(x=>['Psychic Energy','Blend Energy GRPD','Capture Energy','Jet Energy',DCE].includes(x)):[];
 return hand.filter(x=>x===DCE?units>=1:['Psychic Energy','Blend Energy GRPD','Capture Energy','Jet Energy'].includes(x)&&units>=2)
   .sort((a,b)=>(a===DCE?0:1)-(b===DCE?0:1));
}
function preloadScore({active,units,evolved,spreadThreat,protectedBench,opponentPowered,poisonReady,oneShotHeld}){
 if(units>=3)return -1;
 if(active&&opponentPowered&&!poisonReady)return -1;
 if(!active&&spreadThreat&&!protectedBench)return -1;
 if(active&&oneShotHeld&&poisonReady&&evolved)return -1;
 return (units===1||units===2?100:30)+(evolved?12:0)+(!active?20:0);
}
module.exports={DENIAL_STADIUM,DCE,threatFromPublic,disruptHand,completionEnergy,preloadScore};
