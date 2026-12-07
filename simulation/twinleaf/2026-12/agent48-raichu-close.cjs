'use strict';
// Preserve an unconditional L after swinging ahead on prizes. Only uses public
// board, our own hand/attached cards, and native prompt validation.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {electroRainEntries,bestKnockouts}=require('../raichu-prize-allocation-resolver.cjs');
const {discardableLightningUnits}=require('../agent10-raichu-electro-rain-energy-count.cjs');
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return Math.sign(d);}return 0;};
const unconditional=n=>/^(Unit Energy LPM|Lightning Energy|Basic Lightning Energy)/.test(n);
const unit=(n,ctx)=>discardableLightningUnits(n,ctx)||0;
function chooseBurst(cards,entries,ctx,valid=()=>true){
 if(cards.length>12||!cards.length)return null;
 const supplies=cards.map(n=>unit(n,ctx));
 const total=supplies.reduce((a,b)=>a+b,0);
 const max=bestKnockouts(entries,total,ctx.ownerPrizes,true);
 if(!max||max.score[1]<1||max.score[0])return null;
 const primary=max.score.slice(0,4);
 // Preserve a physical card only if all four primary tactical objectives are
 // unchanged. Prefer an unconditional remaining L when the KO makes us tied/ahead.
 const post=ctx.ownerPrizes-primary[1];
 const nextCtx={...ctx,ownerPrizes:post};
 const needed=post<=ctx.opponentPrizes;
 let chosen=null,best=null;
 for(let mask=1;mask<(1<<cards.length);mask++){
  let packets=0;const indices=[],left=[];
  for(let i=0;i<cards.length;i++)if(mask&(1<<i)){if(!supplies[i]){packets=-1;break;}packets+=supplies[i];indices.push(i);}else left.push(i);
  if(packets<0||packets===total||!left.length)continue;
  const k=bestKnockouts(entries,packets,ctx.ownerPrizes,true);
  if(!k||compare(k.score.slice(0,4),primary)!==0||!valid(indices))continue;
  const future=left.reduce((s,i)=>s+unit(cards[i],nextCtx),0);
  if(!future)continue;
  const score=[needed?Number(left.some(i=>unconditional(cards[i]))):0,future,left.length,packets];
  if(!best||compare(score,best)>0){best=score;chosen={indices,packets,total,post,retained:left.map(i=>cards[i]),primary};}
 }
 return chosen;
}
function chooseBoost(attached,hand,entries,ctx){
 const total=attached.reduce((a,n)=>a+unit(n,ctx),0);
 const baseline=bestKnockouts(entries,total,ctx.ownerPrizes,true)?.score.slice(0,4)||[0,0,0,0];
 let chosen=null,best=null;
 for(let i=0;i<hand.length;i++){
  const n=unit(hand[i],ctx);if(!n)continue;
  const score=bestKnockouts(entries,total+n,ctx.ownerPrizes,true)?.score.slice(0,4);
  if(!score||compare(score,baseline)<=0)continue;
  // Do not spend the unconditional unit for an equivalent boost from
  // conditional Energy while currently behind.
  const value=[...score,Number(!unconditional(hand[i])),n];
  if(!best||compare(value,best)>0){best=value;chosen={index:i,before:baseline,after:score,packets:total+n};}
 }
 return chosen;
}
function installRaichuClose(agent,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=agent.decodeNextAction.bind(agent),audit=[];
 const codes={attackPhase:GamePhase.ATTACK,opponentSide:PlayerType.TOP_PLAYER,activeSlot:SlotType.ACTIVE,benchSlot:SlotType.BENCH,enginePriority:true};
 let rain=false;
 agent.decodeNextAction=function(state){
  const p=state.players.find(x=>x.id===id),o=state.players.find(x=>x.id!==id);
  if(!p||!o||p.active.getPokemonCard()?.fullName!=='Alolan Raichu UNM'){rain=false;return old(state);}
  const ctx={ownerPrizes:p.getPrizeLeft(),opponentPrizes:o.getPrizeLeft(),isEvolution:true,hasRuleBox:false,isPokemonGX:false,isPokemonEX:false,templeOfSinnoh:StateUtils.getStadiumCard(state)?.name==='Temple of Sinnoh'};
  const attached=p.active.energies.cards,q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   const pool=q.cards?.cards;
   if(rain&&state.phase===GamePhase.ATTACK&&q instanceof ChooseCardsPrompt&&pool?.length&&pool.every(c=>attached.includes(c))){
    const plan=chooseBurst(pool.map(c=>c.fullName),electroRainEntries(state,p,codes),ctx,ix=>{try{return q.validate(ix.map(i=>pool[i]),state);}catch{return false;}});
    if(plan){audit.push({kind:'reserve-burst-energy',turn:state.turn,...plan});return new ResolvePromptAction(q.id,plan.indices.map(i=>pool[i]));}
   }
   return old(state);
  }
  if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return old(state);
  rain=false;
  const a=old(state);
  // Only intervene at the actual attack/pass boundary; let setup, Temple
  // replacement, evolution, abilities and draw happen first.
  if(a?.constructor?.name==='AttackAction'&&(a.name==='Electro Rain'||a.attackName==='Electro Rain')||a?.constructor?.name==='PassTurnAction'){
   if(p.energyPlayedTurn!==state.turn){
    const plan=chooseBoost(attached.map(c=>c.fullName),p.hand.cards.map(c=>c.fullName),electroRainEntries(state,p,codes),ctx);
    if(plan){const b=new PlayCardAction(id,plan.index,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0});try{if(agent.isValidAction(state,b)){audit.push({kind:'manual-ko-breakpoint',turn:state.turn,card:p.hand.cards[plan.index].name,...plan});return b;}}catch{}}
   }
   if(a?.constructor?.name==='AttackAction')rain=true;
  }
  return a;
 };
 return audit;
}
module.exports={chooseBurst,chooseBoost,installRaichuClose};
