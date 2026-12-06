'use strict';
// A final, opt-in Thorns-only board closure guard. The original closure
// wrapper is nested inside newer policy layers; those layers can still
// introduce an exposed Basic. Enforce the constraint on returned actions.
const path=require('node:path');
const WALL='Mimikyu PAL',THORNS='Iron Thorns ex TWM';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
function decide({pureThorns,wallActive,action,card,benchBasic,stadium,exposed,funded,oppPrizes,ownDeck,handCount,canSupport,heldDraw,heldPickup,immediateKO}){
 if(!pureThorns)return null;
 // Preserve Temple against future special-energy attacks. Do not prohibit
 // a deliberate attack discount once our own board is actually closed.
 if(action==='PlayCardAction'&&stadium==='Temple of Sinnoh'&&card==='Sky Field')return 'veto-exposure';
 if(!wallActive)return null;
 if(benchBasic&&card!==WALL)return 'veto-exposure';
 if(!['PassTurnAction','AttackAction'].includes(action))return null;
 if(!exposed||!funded||oppPrizes>4||ownDeck<14||!canSupport||!heldDraw||heldPickup||immediateKO)return null;
 if(handCount>10)return null; // no speculative huge-hand refresh
 return 'refresh-for-closure';
}
function installWallFrontier(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {energyUnits}=require('./agent31-thorns-wall-clock.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 function emit(s,a,why,extra={}){if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}}
 ai.decodeNextAction=function(s){
  const a=old(s),kind=a?.constructor.name;
  if(s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.prompts.some(q=>q.result===undefined))return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return a;
  const h=cards(p.hand),card=kind==='PlayCardAction'?h[a.handIndex]:null;
  const stadium=st(s),enemy=rows(o),exposed=p.bench.filter(x=>pk(x)&&full(x)!==WALL).length;
  const supported=s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const draw=h.find(c=>c.name==='Iono')||h.find(c=>c.name==="Lillie's Determination");
  const immediateKO=(pk(o.active)?.hp??999)+(o.active.hpBonus??0)-(o.active.damage??0)<=70&&kind==='AttackAction';
  const need=stadium.startsWith('Thunder Mountain')?2:stadium.startsWith('Wondrous Labyrinth')?4:3;
  const d=decide({pureThorns:enemy.length>0&&enemy.every(x=>full(x)===THORNS),wallActive:full(p.active)===WALL,action:kind,card:card?.superType!==undefined&&card?.stage===Stage.BASIC?card.fullName:card?.name,benchBasic:card?.stage===Stage.BASIC&&a.target?.slot===SlotType.BENCH,stadium,exposed,funded:enemy.some(x=>energyUnits(cards(x.energies).map(c=>c.name),stadium)>=need),oppPrizes:o.getPrizeLeft?.()??6,ownDeck:cards(p.deck).length,handCount:h.length,canSupport:supported,heldDraw:!!draw,heldPickup:h.some(c=>c.name==='Penny')||h.some(c=>c.name==='VS Seeker')&&cards(p.discard).some(c=>c.name==='Penny'),immediateKO});
  if(d==='refresh-for-closure'&&draw){
   const b=emit(s,new PlayCardAction(id,h.indexOf(draw),{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}),'frontier-refresh',{card:draw.name,exposed});if(b)return b;
  }
  if(d==='veto-exposure'){
   // Prevent redundant bench exposure at end of turn, but retain a legal
   // attack. Other root actions would require a fresh policy evaluation.
   const b=full(p.active)===WALL?emit(s,new AttackAction(id,'Ghost Eye'),'frontier-veto-attack',{rejected:card?.fullName??card?.name}):full(p.active)==='Shadow Rider Calyrex V CRE'?emit(s,new AttackAction(id,'Shadow Mist'),'frontier-preserve-temple',{rejected:card?.name}):null;
   if(b)return b;
   // Stadium veto alone must never force a dead pass when another attacker
   // is active. Only an established Safeguard wall can deliberately pass.
   if(full(p.active)===WALL){const q=emit(s,new PassTurnAction(id),'frontier-veto-pass',{rejected:card?.fullName??card?.name});if(q)return q;}
  }
  return a;
 };
 return audit;
}
module.exports={decide,installWallFrontier};
