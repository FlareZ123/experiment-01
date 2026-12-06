'use strict';
// Actor-observable, deliberately conservative Claydol trade checks.
// The native action validator remains authoritative for attack payment.
const CHARM='Big Charm',DEW='Life Dew';
function psychicReady(attached,held,stadium,behind){
 const pays=n=>n==='Psychic Energy'||stadium!=='Temple of Sinnoh'&&(n==='Blend Energy GRPD'||n==='Reversal Energy'&&behind);
 return attached.some(pays)||held.some(pays);
}
function claydolTool({attached=[],held=[],damage=0,poisoned=false,burned=false,suppressed=false}={}){
 const no={mode:'sacrifice',tool:null};
 if(suppressed||!Number.isFinite(damage))return no;
 const survives=120+damage+(poisoned?10:0)+(burned?20:0)<150;
 if(attached.includes(CHARM)&&survives)return {mode:'survive',tool:null};
 if(attached.includes(DEW))return {mode:'zero-prize',tool:null};
 if(attached.length)return no;
 if(survives&&held.includes(CHARM))return {mode:'survive',tool:CHARM};
 if(held.includes(DEW))return {mode:'zero-prize',tool:DEW};
 return no;
}
function claydolTradeAllowed({protection,ownBench,ownPrizes,oppPrizes,targetName}){
 if(!protection||!targetName||!Number.isInteger(ownPrizes)||!Number.isInteger(oppPrizes))return false;
 const positive=/(?: (?:V|VMAX|VSTAR|V-UNION|GX|EX|ex))$/.test(targetName);
 if(protection.mode==='survive')return true;
 if(ownBench<1)return false;
 if(protection.mode==='zero-prize')return true;
 // Checkup follows the attack KO. Do not hand over the final opposing prize.
 return oppPrizes>1&&(positive||ownPrizes===1);
}
module.exports={psychicReady,claydolTool,claydolTradeAllowed};
