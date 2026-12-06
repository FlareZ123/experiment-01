'use strict';
// Candidate-only actor-visible response to an isolated control wall.
// Native action/prompt validation is authoritative; no hidden zone inspection.
const path=require('node:path');
const WALL='Mimikyu PAL',MAX='Shadow Rider Calyrex VMAX CRE';
const {wallWindow,reserveWallSlot}=require('./agent45-safeguard-control-window.cjs');
function wallNeed(psychic,stadium){return Math.max(0,(stadium==='Dimension Valley'?1:2)-psychic);}
function wallNeedV2(psychic,stadium){return Math.max(0,2-(stadium==='Dimension Valley'?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0)-psychic);}
const RELEASE_ORDER=['Mimikyu GRI','Dialga-GX UPR','Tapu Lele-GX GRI','Marshadow UNB','Latias ex SSP'];
function wallBenchRelease({full,heldWall,stadium,sky,penny,deadBenched,psychicHand}){
 if(!full||!heldWall)return null;
 if(sky&&!['Sky Field','Chaotic Swell'].includes(stadium)&&(stadium!=='Dimension Valley'||psychicHand>=2))return 'sky';
 if(penny&&deadBenched>=0)return 'penny';
 return null;
}
function installWallResponse(ai,seat,{v2=false,electrike=false,reserve=false,wallCopies=0}={}){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction,PassTurnAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const {Stage}=engine('game/store/card/card-types');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
 const psych=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const find=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const own=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pokemon(r.x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 let turn=-1,pending=null,failed=new Set(),doors=new Set();
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'wall-response-'+why,...extra});return a;}}catch{}};
 const play=(s,p,n,why,t=board)=>{const c=find(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 function search(s,p,source,wanted){
  const key=source+'|'+wanted;if(failed.has(key)||p.cannotPlayItemCards)return;
  const a=play(s,p,source,'search');if(a){pending={kind:'search',source,wanted,key};return a;}failed.add(key);
 }
 function resolve(s,p,q){
  if(v2&&pending?.kind==='bench-penny'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.message===GameMessage.CHOOSE_POKEMON_TO_PICK_UP){
   const x=p.bench[pending.index];pending=null;if(x&&q.validate([x],s)){audit.push({turn:s.turn,why:'wall-response-bench-penny-target',selected:full(x)});return new ResolvePromptAction(q.id,[x]);}
  }
  if(pending?.kind==='search'&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.cards===(pending.source==='Night Stretcher'?p.discard:p.deck)){
   const k=pending;pending=null;const c=cards(q.cards).find(c=>(c.fullName===k.wanted||c.name===k.wanted)&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'wall-response-search-target',source:k.source,selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   failed.add(k.key);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(pending?.kind==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
   const t=pending.target;pending=null;for(const c of cards(p.hand).filter(c=>c.name==='Psychic Energy')){
    const value=[{to:t,card:c}];if(q.validate(value,s)){audit.push({turn:s.turn,why:'wall-response-door-target',index:t.index});return new ResolvePromptAction(q.id,value);}
   }
  }
 }
 function shouldReserve(s,p,o){
  if(!reserve)return false;
  const capacity=stadium(s)==='Sky Field'?8:5;
  return reserveWallSlot({opponentNames:[o.active,...o.bench].filter(pokemon).map(full),ownNames:own(p).map(r=>full(r.x)),occupied:p.bench.filter(pokemon).length,capacity,wallCopies,lostWalls:cards(p.lostzone).filter(c=>c.fullName===WALL).length,deckCount:cards(p.deck).length,heldWall:!!find(p,WALL),discardWall:cards(p.discard).some(c=>c.fullName===WALL),canRecover:!!find(p,'Night Stretcher')&&!p.cannotPlayItemCards});
 }
 function blocksLastSlot(s,p,o,a){
  if(!shouldReserve(s,p,o)||a?.constructor.name!=='PlayCardAction')return false;
  const c=cards(p.hand)[a.handIndex];
  return c?.stage===Stage.BASIC&&c.fullName!==WALL&&a.target?.slot===SlotType.BENCH;
 }
 // Let lower native tactics find a different action; do not turn one rejected
 // bench play into an unconditional premature pass.
 if(reserve)for(const tactic of ai.tactics??[]){
  const previous=tactic.useTactic?.bind(tactic);if(!previous)continue;
  tactic.useTactic=function(s,p){const a=previous(s,p),o=s.players.find(x=>x.id!==id);if(p.id===id&&o&&blocksLastSlot(s,p,o,a)){audit.push({turn:s.turn,why:'wall-response-reserve-slot',card:cards(p.hand)[a.handIndex]?.fullName});return undefined;}return a;};
 }
 function root(s,p,o,prepareOnly=false){
  const rows=own(p),wall=rows.filter(r=>full(r.x)===WALL).sort((a,b)=>psych(b.x)-psych(a.x)||Number(b.x===p.active)-Number(a.x===p.active))[0];
  const stNow=stadium(s),cap=stNow==='Sky Field'?8:5;
  const free=p.bench.findIndex((x,i)=>!pokemon(x)&&cards(x).length===0&&(!v2||i<cap));
  if(v2&&!wall&&free<0){
   const dead=RELEASE_ORDER.map(n=>p.bench.findIndex(x=>full(x)===n&&cards(x.energies).length===0)).find(i=>i>=0)??-1;
   const mode=wallBenchRelease({full:true,heldWall:!!find(p,WALL),stadium:stNow,sky:!!find(p,'Sky Field')&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,penny:!!find(p,'Penny')&&s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,deadBenched:dead,psychicHand:cards(p.hand).filter(c=>c.name==='Psychic Energy').length});
   if(mode==='sky'){const a=play(s,p,'Sky Field','release-sky');if(a)return a;}
   if(mode==='penny'||mode==='sky'&&dead>=0&&s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards){const a=play(s,p,'Penny','release-penny');if(a){pending={kind:'bench-penny',index:dead};return a;}}
  }
  if(!wall&&free>=0){
   const a=play(s,p,WALL,'deploy',target(SlotType.BENCH,free));if(a)return a;
   if(cards(p.discard).some(c=>c.fullName===WALL)){const n=search(s,p,'Night Stretcher',WALL);if(n)return n;}
   if(p.deck.cards.length>2){const n=search(s,p,'Fog Crystal',WALL);if(n)return n;}
   return;
  }
  if(!wall||prepareOnly)return;
  const {x,t}=wall,active=x===p.active,n=psych(x),st=stadium(s),need=v2?wallNeedV2(n,st):wallNeed(n,st);
  if(active&&s.turn>1&&!need){const a=emit(s,new AttackAction(id,'Ghost Eye'),'attack',{target:full(o.active)});if(a)return a;}
  // Play Valley only when its discount permits an immediate wall attack.
  // Never replace a live Temple against visible Dragon threats (excluded by window).
  if(s.turn>1&&n>=1&&need===1&&find(p,'Dimension Valley')&&(active||p.retreatedTurn!==s.turn)){
   const a=play(s,p,'Dimension Valley','valley');if(a)return a;
  }
  if(need){
   const held=find(p,'Psychic Energy');
   if(held&&!active&&p.deck.cards.length>4){
    for(const r of rows.filter(r=>full(r.x)===MAX)){
     const c=pokemon(r.x);if(doors.has(c)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',c)===true)continue;
     doors.add(c);const a=emit(s,new UseAbilityAction(id,'Underworld Door',r.t),'door',{index:t.index});if(a){pending={kind:'door',target:t};return a;}
    }
   }
   if(held&&manual(s,p)){const a=play(s,p,'Psychic Energy','manual',t);if(a)return a;}
   if(!held&&manual(s,p)&&p.deck.cards.length>2){const a=search(s,p,'Fog Crystal','Psychic Energy');if(a)return a;}
  }else if(!active&&s.turn>1&&p.retreatedTurn!==s.turn){
   const a=emit(s,new RetreatAction(id,t.index),'pivot',{index:t.index});if(a)return a;
   // Mobility tool is useful only if native retreat was not available.
   const tools=require('./agent48-control-mobility.cjs').toolCards;
   if(!tools(p.active).length){const a=play(s,p,'Float Stone','exit-tool',target(SlotType.ACTIVE));if(a)return a;}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();doors=new Set();}
  if(pending){if(pending.key)failed.add(pending.key);pending=null;}
  const activeWindow=wallWindow(full(o.active),o.bench.filter(pokemon).map(full),electrike);
  const preparing=shouldReserve(s,p,o);
  if(!activeWindow&&!preparing)return original(s);
  const a=root(s,p,o,!activeWindow);if(a)return a;
  const b=original(s);
  if(blocksLastSlot(s,p,o,b)){
   if(!activeWindow&&full(p.active)===MAX){const x=emit(s,new AttackAction(id,'Max Geist'),'reserve-attack');if(x)return x;}
   const x=emit(s,new PassTurnAction(id),'reserve-pass');if(x)return x;
  }
  // Retain already-funded single-prize answer rather than returning to a
  // rule-box attacker that cannot damage the wall. Other actions unchanged.
  if(full(p.active)===WALL&&b?.constructor.name==='RetreatAction'&&psych(p.active)>0){
   if(s.turn>1){const a=emit(s,new AttackAction(id,'Ghost Eye'),'retain-attack');if(a)return a;}
   const a=emit(s,new PassTurnAction(id),'retain-charge');if(a)return a;
  }
  return b;
 };
 return audit;
}
module.exports={wallWindow,wallNeed,wallNeedV2,wallBenchRelease,installWallResponse};
