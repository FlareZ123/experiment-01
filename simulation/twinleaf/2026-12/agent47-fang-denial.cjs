'use strict';
// A single Supporter may create one real conversion or one plausible delay.
// No opponent hand/deck, rank labels, seeds or intended future draws.
const {dragoDeficit,thornsUnits}=require('../2026-11/agent45-resource-denial.cjs');
const DRAGO=/^Regidrago V(?:STAR)?$/;
const basic=n=>/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(n);
const normalized=xs=>xs.map(n=>n.replace(/^Basic /,''));
function deficit(t,stadium){
 const e=normalized(t.energies);
 if(DRAGO.test(t.name))return dragoDeficit(e,stadium==='Temple of Sinnoh');
 if(t.name==='Iron Thorns ex'){
   const lightning=e.some(n=>n==='Lightning Energy'||n==='Speed Lightning Energy'&&stadium!=='Temple of Sinnoh');
   return Math.max(0,3-thornsUnits(e,stadium==='Temple of Sinnoh'),lightning?0:1);
 }
 return Infinity;
}
function chooseFangDenial({targets,stadium,own}){
 const active=targets.find(t=>t.active), out=[];
 if(!active)return null;
 const fang=own.activeRat&&own.payableAfterUnlock;
 const unpoisoned=!own.targetPoisoned;
 const toolBlock=stadium!=='Jamming Tower'&&active.tools.some(n=>n==='Stealthy Hood'||n==='Ancient Booster Energy Capsule'&&active.ancient);
 const abilityPoison=own.abilityPoisonPotential&&!own.otherAbilityLock;
 const laser=own.laserLive;
 const garb=targets.filter(t=>t.garbotoxin&&t.tools.length);
 const newStadium=own.stadiumReplacement;
 for(const t of targets){
   for(const n of t.tools){
     if(stadium==='Jamming Tower')continue;
     if(fang&&unpoisoned&&t.active&&n==='Ancient Booster Energy Capsule'&&t.ancient&&(laser||abilityPoison&&!garb.length)&&!own.effectShield)
       out.push({kind:'tool',index:t.index,card:n,score:190,reason:'restore-poison-from-capsule'});
     if(fang&&unpoisoned&&t.active&&n==='Stealthy Hood'&&abilityPoison&&!garb.length&&!active.tools.includes('Ancient Booster Energy Capsule')&&!own.effectShield&&!laser&&!own.targetAlreadyPoisonable)
       out.push({kind:'tool',index:t.index,card:n,score:185,reason:'restore-ability-poison'});
     if(fang&&unpoisoned&&t.garbotoxin&&garb.length===1&&t.tools.length===1&&abilityPoison&&!toolBlock&&!own.effectShield&&!own.targetAlreadyPoisonable)
       out.push({kind:'tool',index:t.index,card:n,score:180,reason:'remove-only-garbotoxin'});
   }
   for(let i=0;i<t.energies.length;i++){
     const n=t.energies[i];if(basic(n))continue;
     if(fang&&t.active&&n==='Mist Energy'&&stadium!=='Temple of Sinnoh'&&t.energies.filter(x=>x===n).length===1&&own.nonSupporterPoison&&!own.otherEffectShield)
       out.push({kind:'energy',index:t.index,card:n,score:200,reason:'restore-counter-placement'});
     if(own.immediateKO||own.urgentSetup||!t.active)continue;
     if(!(DRAGO.test(t.name)&&n==='Double Dragon Energy'||t.name==='Iron Thorns ex'&&['Double Colorless Energy','Double Turbo Energy','Speed Lightning Energy'].includes(n)))continue;
     const before=deficit(t,stadium),after=deficit({...t,energies:t.energies.filter((_,j)=>j!==i)},stadium);
     const alternative=targets.some(u=>u!==t&&deficit(u,stadium)===0);
     if(!alternative&&before<=1&&after>=2&&after>before)
       out.push({kind:'energy',index:t.index,card:n,score:before===0?125:105,reason:'force-refunding'});
   }
 }
 // Faba does not put another Stadium into play. Require the existing poison
 // route to survive removal, or a separately held Stadium to follow it.
 if(fang&&!own.immediateKO&&stadium==='Temple of Sinnoh'&&!newStadium&&own.nonStadiumPoison&&!own.effectShield)
   out.push({kind:'stadium',score:170,reason:'restore-special-fuel'});
 if(fang&&unpoisoned&&stadium==='Jamming Tower'&&own.bonnetCapsuleReady&&!own.otherAbilityLock&&!garb.length&&!active.tools.includes('Stealthy Hood')&&!own.effectShield)
   out.push({kind:'stadium',score:170,reason:'restore-bonnet-tool'});
 return out.sort((a,b)=>b.score-a.score)[0]??null;
}
function rangerReason({itemLock,specialLock,stadiumLock,attackLockProven,budewSafe,opponentSafe,liveAbilityLock,heldUsefulItem,activeRat,canAttach,fuelInHand,nonSupporterPoison,stadiumReplacement,garbReady,alreadyKO}){
 if(!attackLockProven||!opponentSafe||alreadyKO)return null;
 if(itemLock&&budewSafe&&!liveAbilityLock&&heldUsefulItem)return 'unlock-real-item-line';
 if(activeRat&&specialLock&&canAttach&&fuelInHand&&nonSupporterPoison)return 'unlock-fang-fuel';
 if(activeRat&&stadiumLock&&stadiumReplacement&&garbReady&&canAttach&&fuelInHand)return 'unlock-stadium-poison';
 return null;
}
module.exports={chooseFangDenial,rangerReason,deficit};
