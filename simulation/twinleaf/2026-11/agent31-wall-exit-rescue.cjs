'use strict';
// A forced-gust escape / closure planner. Own hand, public zones and
// authorized search prompts only. Do not spend one-use resources while
// a free exit or an already-held usable pickup is available.
const path=require('node:path');
const WALL='Mimikyu PAL',PENNY='Penny',FSS='Forest Seal Stone',VS='VS Seeker',FLOAT='Float Stone';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function closureGoal({wallActive,wallBench,basicActive,basicBench,support,pennyHeld,pennyDiscard,pennyLost,vsHeld,vsPublicUnavailable,canItem,canRetreat,heldExit,activeTool,floatHeld,floatPublicUnavailable,opponentBench,primeHeld,primePublicUnavailable,sealAvailable}){
 if(!wallActive&&!wallBench)return null;
 const eligible=support&&(wallActive?basicBench:basicActive);
 if(eligible&&pennyHeld)return {kind:'pickup'};
 if(eligible&&pennyDiscard&&canItem&&vsHeld)return {kind:'recover'};
 // Search pickup only when stranded or already wall Active with a liability.
 if(eligible&&!pennyLost&&sealAvailable&&(wallActive||!canRetreat&&!heldExit)){
  if(!pennyDiscard)return {kind:'seal',wanted:PENNY};
  if(canItem&&!vsPublicUnavailable&&!vsHeld)return {kind:'seal',wanted:VS};
 }
 if(wallActive||canRetreat||heldExit||!sealAvailable)return null;
 if(!activeTool&&!floatHeld&&!floatPublicUnavailable)return {kind:'seal',wanted:FLOAT};
 if(canItem&&opponentBench&&!primeHeld&&!primePublicUnavailable)return {kind:'seal',wanted:'Prime Catcher'};
 return null;
}
function drawRescue({turn,wallBench,wallActive,canRetreat,activeAttackLegal,heldDraw,support,deckCount,handCount,ownPrizes,oppPrizes,action}){
 return turn>1&&wallBench&&!wallActive&&!canRetreat&&!activeAttackLegal&&heldDraw&&support&&deckCount>=12&&handCount>=2&&ownPrizes>=1&&oppPrizes>=1&&action==='PassTurnAction';
}
function installWallExitRescue(ai,seat,mode='combined'){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {pickupScore}=require('./agent48-wall-closure-pilot.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const inZone=(z,n)=>cards(z).some(c=>c.name===n);
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const basic=x=>pk(x)?.stage===Stage.BASIC;
 const sealHost=x=>/ V(?:MAX|STAR)?$/.test(pk(x)?.name??'');
 const on=o=>pk(o.active)?.name==='Iron Thorns ex'&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 const wallIndices=p=>p.bench.map((x,i)=>full(x)===WALL?i:-1).filter(i=>i>=0);
 const canRetreat=(s,p)=>p.retreatedTurn!==s.turn&&wallIndices(p).some(i=>valid(s,new RetreatAction(id,i)));
 const visibleUnavailable=(p,n)=>inZone(p.discard,n)||inZone(p.lostzone,n);
 let turn=-1,pending=null,failedSeal=false,attempted=new Set();
 function resolve(s,p,q){
   if(!pending)return;
   if(pending.kind==='seal'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const wanted=pending.wanted;pending=null;
    const c=cards(q.cards).find(c=>c.name===wanted&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'wall-exit-seal-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    failedSeal=true;
    // Unrestricted search fallback: choose only legal actual card; no invented availability.
   }
   if(pending?.kind==='recover'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard){
    pending=null;const c=cards(q.cards).find(c=>c.name===PENNY&&q.validate([c],s));if(c){audit.push({turn:s.turn,why:'wall-exit-vs-result'});return new ResolvePromptAction(q.id,[c]);}
   }
   if(pending?.kind==='pickup'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_PICK_UP){
    const targets=[...p.bench,...(wallIndices(p).length?[p.active]:[])].filter(x=>pk(x)&&full(x)!==WALL&&basic(x)&&q.validate([x],s));
    const x=targets.includes(pending.target)?pending.target:targets.sort((a,b)=>pickupScore(b)-pickupScore(a))[0];
    if(x){pending=null;audit.push({turn:s.turn,why:'wall-exit-pickup-target',card:full(x)});return new ResolvePromptAction(q.id,[x]);}
   }
 }
 function root(s,p,o){
  const wActive=full(p.active)===WALL,ws=wallIndices(p),canSupport=support(s,p),retreat=canRetreat(s,p),item=!p.cannotPlayItemCards,oppBench=o.bench.some(pk),activeTool=toolCards(p.active).length>0;
  if(!wActive&&!ws.length)return;
  const has=n=>!!hand(p,n);
  const heldExit=(has(FLOAT)&&!activeTool)||(item&&(has('Switch')||oppBench&&(has('Prime Catcher')||has('Escape Rope'))))||(canSupport&&oppBench&&has('Guzma'));
  const hosts=loc(p).filter(r=>sealHost(r.x));
  const sealAvailable=!failedSeal&&!p.usedVSTAR&&p.stadiumAndToolHaveNoEffectTurnsRemaining<=0&&st(s)!=='Jamming Tower'&&hosts.some(r=>toolCards(r.x).some(c=>c.name===FSS)||has(FSS)&&!toolCards(r.x).length);
  const target=wActive?p.bench.filter(x=>pk(x)&&full(x)!==WALL&&basic(x)).sort((a,b)=>pickupScore(b)-pickupScore(a))[0]:p.active;
  const goal=closureGoal({wallActive:wActive,wallBench:ws.length>0,basicActive:basic(p.active),basicBench:!!target&&wActive,support:canSupport,pennyHeld:has(PENNY),pennyDiscard:inZone(p.discard,PENNY),pennyLost:inZone(p.lostzone,PENNY),vsHeld:has(VS),vsPublicUnavailable:visibleUnavailable(p,VS),canItem:item,canRetreat:retreat,heldExit,activeTool,floatHeld:has(FLOAT),floatPublicUnavailable:cards(p.lostzone).filter(c=>c.name===FLOAT).length+cards(p.discard).filter(c=>c.name===FLOAT).length>=2,opponentBench:oppBench,primeHeld:has('Prime Catcher'),primePublicUnavailable:visibleUnavailable(p,'Prime Catcher'),sealAvailable});
  if(!goal)return;
  if(goal.kind==='pickup'&&mode==='combined'&&!attempted.has('pickup')){
    attempted.add('pickup');const a=play(s,p,PENNY,'wall-exit-prioritize-pickup');if(a){pending={kind:'pickup',target};return a;}
  }
  if(goal.kind==='recover'&&!attempted.has('recover')){
    attempted.add('recover');const a=play(s,p,VS,'wall-exit-recover-penny');if(a){pending={kind:'recover'};return a;}
  }
  if(goal.kind!=='seal'||attempted.has('seal'))return;
  for(const r of hosts.filter(r=>toolCards(r.x).some(c=>c.name===FSS))){
    const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'wall-exit-seal',{wanted:goal.wanted,host:full(r.x)});
    if(a){pending={kind:'seal',wanted:goal.wanted};attempted.add('seal');return a;}
  }
  if(!attempted.has('seal-attach')){
    attempted.add('seal-attach');
    // Do not occupy Active's Float Stone slot if that is the searched exit.
    for(const r of hosts.filter(r=>!toolCards(r.x).length&&!(goal.wanted===FLOAT&&r.x===p.active)).sort((a,b)=>Number(a.x===p.active)-Number(b.x===p.active))){
      const a=play(s,p,FSS,'wall-exit-seal-host',r.t);if(a)return a;
    }
  }
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
   if(turn!==s.turn){turn=s.turn;pending=null;failedSeal=false;attempted=new Set();}
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||!on(o))return old(s);
   if(pending){if(pending.kind==='seal')failedSeal=true;pending=null;}
   const b=root(s,p,o);if(b)return b;
   const a=old(s);
   const name=hand(p,"Lillie's Determination")?"Lillie's Determination":hand(p,'Iono')?'Iono':null;
   if(drawRescue({turn:s.turn,wallBench:wallIndices(p).length>0,wallActive:full(p.active)===WALL,canRetreat:canRetreat(s,p),activeAttackLegal:(pk(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),heldDraw:!!name,support:support(s,p),deckCount:cards(p.deck).length,handCount:cards(p.hand).length,ownPrizes:p.getPrizeLeft?.()??0,oppPrizes:o.getPrizeLeft?.()??0,action:a?.constructor.name})&&!attempted.has('draw')){
    attempted.add('draw');const x=play(s,p,name,'wall-exit-idle-draw');if(x)return x;
   }
   return a;
 };
 return audit;
}
module.exports={closureGoal,drawRescue,installWallExitRescue};
