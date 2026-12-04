'use strict';
// Preserve an active engine's conversion to a playable attack. Actor-visible
// hand and board only; no deck/prize inspection or rank/seed-dependent choices.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function redirectFunding({turn,activeP,benchP,retreatCost,attackCost,freeEscape=false,lock=false,canRetreat=false}){
 // Only redirect a manual attachment which would make an inaccessible
 // bench VMAX ready while leaving the active VMAX one Energy short of retreat.
 // If an immediate switch exists, retain the original one-turn attack plan.
 return turn>=3&&turn<=8&&!lock&&!freeEscape&&!canRetreat&&
  attackCost===3&&retreatCost===2&&activeP===1&&benchP===2;
}
function reserveHood({turn,activeName,benchEngine,visibleMirror,lock,activeP}){
 return turn>=2&&turn<=6&&[V,MAX].includes(activeName)&&benchEngine&&visibleMirror&&!lock&&activeP>=1;
}
function installStrandedEngine(ai,seat,{fund=false,hood=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction,AttackAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {controlSeen}=require('./agent48-stall-resilience.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).some(c=>c.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const mirror=o=>rows(o).some(x=>[V,MAX].includes(full(x)));
 const lock=(s,p,o)=>controlSeen(s,p)||['Path to the Peak','Silent Lab','Jamming Tower','Wondrous Labyrinth Prism Star'].includes(st(s))||
  p.stadiumAndToolHaveNoEffectTurnsRemaining>0||rows(o).some(x=>['Iron Thorns ex','Galarian Weezing','Wobbuffet','Klefki','Alolan Muk','Mimikyu'].includes(pk(x)?.name)||
  pk(x)?.powers?.some(q=>['Garbotoxin','Power of Alchemy','Neutralizing Gas','Bide Barricade','Initialization'].includes(q.name))||
  toolCards(x).some(c=>c.name==='Tool Jammer'));
 const freeEscape=(s,p,o)=>{
  const items=!p.cannotPlayItemCards,oppBench=o.bench.some(pk),tools=toolCards(p.active);
  return (items&&(hand(p,'Switch')||hand(p,'Escape Rope')&&oppBench||hand(p,'Prime Catcher')&&oppBench))||
   (s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&oppBench&&hand(p,'Guzma'))||
   (hand(p,'Float Stone')&&(!tools.length||items&&hand(p,'Field Blower')));
 };
 if(hood)for(const tactic of ai.tactics??[]){
  if(tactic.constructor.name!=='AttachToolTactic')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p){
   const a=use(s,p),o=s.players.find(x=>x.id!==p.id);
   if(p.id!==id||!o||!a||a.target?.slot!==SlotType.ACTIVE||cards(p.hand)[a.handIndex]?.name!=='Stealthy Hood')return a;
   if(reserveHood({turn:s.turn,activeName:full(p.active),benchEngine:p.bench.some(x=>[V,MAX].includes(full(x))),visibleMirror:mirror(o),lock:lock(s,p,o),activeP:nP(p.active)})){
    audit.push({turn:s.turn,why:'stranded-hood-reserve',active:full(p.active),activeP:nP(p.active)});return undefined;
   }
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o||s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const a=old(s);
  if(!fund||a?.constructor.name!=='PlayCardAction'||a.target?.slot!==SlotType.BENCH||cards(p.hand)[a.handIndex]?.name!=='Psychic Energy'||full(p.active)!==MAX||!mirror(o))return a;
  const b=p.bench[a.target.index];if(full(b)!==MAX)return a;
  if(valid(s,new AttackAction(id,'Max Geist')))return a;
  if(!redirectFunding({turn:s.turn,activeP:nP(p.active),benchP:nP(b),retreatCost:pk(p.active)?.retreat?.length??99,attackCost:st(s)==='Dimension Valley'?2:3,freeEscape:freeEscape(s,p,o),lock:lock(s,p,o),canRetreat:valid(s,new RetreatAction(id,a.target.index))}))return a;
  const q=new PlayCardAction(id,a.handIndex,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0});
  if(valid(s,q)){audit.push({turn:s.turn,why:'stranded-active-funding',activeP:nP(p.active),benchP:nP(b),benchIndex:a.target.index});return q;}
  return a;
 };
 return audit;
}
module.exports={redirectFunding,reserveHood,installStrandedEngine};
