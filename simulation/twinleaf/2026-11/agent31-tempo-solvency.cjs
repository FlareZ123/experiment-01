'use strict';
// A tempo guard at real root action selection, not a simulator state mutation.
// Uses only actor hand, public board, deck count, and printed attacks.
const path=require('node:path');
const SEARCH=new Set(['Arven','Fog Crystal','Mysterious Treasure','Ultra Ball','Quick Ball','Battle VIP Pass','Buddy-Buddy Poffin','Nest Ball','Professor\'s Letter','Energy Search','Energy Spinner','Hisuian Heavy Ball','Computer Search']);
const SWAP=new Set(['Prime Catcher','Guzma','Switch','Escape Rope']);
const STADIUM=new Set(['','Silent Lab','Sky Field','Dimension Valley','Temple of Sinnoh']);
function guard(x,mode='both'){
 if(!x.attack||!x.legal||!x.estimatedKO)return null;
 if((mode==='gust'||mode==='both')&&SWAP.has(x.card)&&x.retreatSpent&&!x.benchReady)return 'stranding-switch';
 if((mode==='stock'||mode==='both')&&x.deck>0&&x.deck<=2&&(SEARCH.has(x.card)||x.ability==='Underworld Door')&&x.prizes>x.targetPrizes)return 'last-draw-preservation';
 return null;
}
function readyPrinted(cost,psychic,energy,psychicType,colorlessType,valley){
 if(!Array.isArray(cost)||cost.some(c=>c!==psychicType&&c!==colorlessType))return false;
 const p=cost.filter(c=>c===psychicType).length,c=cost.length-p;
 return psychic>=p&&energy>=p+Math.max(0,c-valley);
}
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.();
function installSolvency(ai,seat,mode='both'){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {AttackAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {CardType}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {prizeValue}=require('./agent48-prize-tempo-pilot.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const rows=p=>[p.active,...p.bench].filter(pk);
 const pEnergy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const nEnergy=x=>cards(x?.energies).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true;}catch{return false;}};
 // Deliberately narrow: counters from Mimikyu or Max Geist with a
 // resistance cushion and no target tool. Unmodeled defenses are possible,
 // so report an estimate, not guaranteed game-rule proof.
 function attack(s,p,o){
  const stadium=StateUtils.getStadiumCard(s)?.name??'';
  if(!STADIUM.has(stadium)||!pk(o.active)||toolCards(o.active).length)return null;
  const target=pk(o.active),left=target.hp-(o.active.damage??0);
  if(left<=0)return null;
  let name,estimate;
  if(pk(p.active)?.fullName==='Mimikyu PAL'){name='Ghost Eye';estimate=70;}
  else if(pk(p.active)?.fullName==='Shadow Rider Calyrex VMAX CRE'&&target.fullName!=='Mimikyu PAL'){
   name='Max Geist';estimate=10+30*rows(p).reduce((a,r)=>a+pEnergy(r),0)-30;
  }else return null;
  if(estimate<left)return null;
  const a=new AttackAction(id,name);return valid(s,a)?{a,name,estimate,left,stadium}:null;
 }
 ai.decodeNextAction=function(s){
  const original=old(s);
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o||s.turn<2||s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original;
  const kind=original?.constructor.name;
  const card=kind==='PlayCardAction'?cards(p.hand)[original.handIndex]?.name:null;
  const ability=kind==='UseAbilityAction'?original.name:null;
  if(!SWAP.has(card)&&!SEARCH.has(card)&&ability!=='Underworld Door')return original;
  const ready=attack(s,p,o);if(!ready)return original;
  const valley=ready.stadium==='Dimension Valley'?1:0;
  // Conservatively treat any printed-cost-funded bench attack as a
  // possible continuation, including weaker/unmodeled attacks.
  const benchReady=p.bench.filter(pk).some(x=>(pk(x).attacks??[]).some(a=>readyPrinted(a.cost,pEnergy(x),nEnergy(x),CardType.PSYCHIC,CardType.COLORLESS,valley)));
  const x={attack:ready.name,legal:true,estimatedKO:true,card,ability,retreatSpent:p.retreatedTurn===s.turn,benchReady,deck:cards(p.deck).length,prizes:p.getPrizeLeft?.()??6,targetPrizes:prizeValue(pk(o.active))};
  const reason=guard(x,mode);if(!reason)return original;
  audit.push({turn:s.turn,why:reason,mode,proposed:card??ability,attack:ready.name,target:pk(o.active).fullName,damageEstimate:ready.estimate,targetHP:ready.left,stock:x.deck,prizes:x.prizes,targetPrizes:x.targetPrizes,retreatSpent:x.retreatSpent,benchReady});
  return ready.a;
 };
 return audit;
}
module.exports={guard,readyPrinted,installSolvency};
