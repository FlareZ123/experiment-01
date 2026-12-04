'use strict';
// A bounded early, current-turn one-energy disruption route. No hidden zones
// before an authorized search, no actor-specific seed/deal knowledge.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",SH='Shuppet FLF',FR='Frillish WHT',JE='Jellicent ex WHT',P='Psychic Energy',DDE='Double Dragon Energy';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name===P).length,drago=x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'');
function disruptionChoice({turn,dragon,fullyPowered,attachedDDE,activeV,shadowReady,lethal,backup,shuppet,frillish}){
 if(turn<2||turn>4||!dragon||fullyPowered||lethal||!backup)return null;
 if(attachedDDE&&shuppet)return 'Shuppet';
 if(activeV&&shadowReady&&!attachedDDE)return null;
 if(frillish)return 'Frillish';
 return null;
}
function route({present,active,pivot,canFree,freeBench,held,searchHeld,canItem,manual,energyHeld,energy,toolHeld}){
 if(!active&&!pivot&&!canFree)return false;
 if(!present&&(!freeBench||(!held&&!(searchHeld&&canItem))))return false;
 if(!energy&&(!manual||!energyHeld))return false;
 if(!active&&!pivot&&!toolHeld&&!canFree)return false;
 return true;
}
function installEarlyDisrupt(ai,seat,mode){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const freeIndex=p=>p.bench.findIndex(x=>!pk(x)&&!cards(x).length);
 const hasEnergy=x=>cards(x?.energies).some(c=>c.name===DDE);
 let turn=-1,pending=null,tried=new Set(),committed=null;
 function ownLethal(s,p,o){
  if(full(p.active)!==CLEF||!valid(s,new AttackAction(id,'Full Moon Rondo')))return false;
  const n=pk(o.active)?.name;const b=p.bench.filter(pk).length+o.bench.filter(pk).length;
  // Do not redirect a potentially lethal Rondo, even if exact modifier uncertain.
  return (20+20*b)*(drago(o.active)?2:1)>=(pk(o.active)?.hp??Infinity)-(o.active.damage??0);
 }
 function plan(s,p,o){
  const ds=rows(o).filter(drago),stadium=st(s),temple=stadium==='Temple of Sinnoh';
  if(!ds.length||stadium.startsWith('Wondrous Labyrinth'))return null;
  const available=n=>loc(p).some(r=>full(r.x)===n)||!!hand(p,n)||(!p.cannotPlayItemCards&&!!hand(p,'Fog Crystal')&&!tried.has(n));
  const choice=disruptionChoice({turn:s.turn,dragon:true,fullyPowered:ds.some(x=>pk(x)?.name==='Regidrago VSTAR'&&apexMissing(cards(x.energies).map(c=>c.name),temple)===0),attachedDDE:!temple&&ds.some(hasEnergy),activeV:full(p.active)===V,shadowReady:nP(p.active)>0||manual(s,p)&&!!hand(p,P),lethal:ownLethal(s,p,o),backup:rows(p).some(x=>[V,MAX].includes(full(x))),shuppet:mode==='disrupt'&&available(SH),frillish:available(FR)});
  const n=choice==='Shuppet'?SH:choice==='Frillish'?FR:null;if(!n)return null;
  let r=loc(p).find(r=>full(r.x)===n);
  const slot=freeIndex(p);
  const freeTool=!!hand(p,'Float Stone')&&!toolCards(p.active).length&&p.retreatedTurn!==s.turn&&!(p.active.specialConditions?.length)&&!p.active.cannotRetreatNextTurn&&stadium!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0);
  // For a future bench slot, infer only an existing zero-cost mobility
  // entitlement; actual retreat is revalidated after the card is played.
  const nativeFree=toolCards(p.active).some(c=>c.name==='Float Stone')&&stadium!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0);
  const freeMove=p.retreatedTurn!==s.turn&&!(p.active.specialConditions?.length)&&!p.active.cannotRetreatNextTurn&&(nativeFree||pk(p.active)?.retreat?.length===0||freeTool);
  const pivot=r?.active||!!r&&p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,r.t.index));
  if(!route({present:!!r,active:!!r?.active,pivot,canFree:freeMove,freeBench:slot>=0,held:!!hand(p,n),searchHeld:!!hand(p,'Fog Crystal')&&!tried.has(n),canItem:!p.cannotPlayItemCards,manual:manual(s,p),energyHeld:!!hand(p,P),energy:r?nP(r.x):0,toolHeld:freeTool}))return null;
  return {n,r,slot,pivot,freeTool};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set();committed=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const n=pending.n;pending=null;const c=cards(q.cards).find(c=>c.fullName===n&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'disrupt-fog-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   if(committed===SH&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER){
    const x=rows(o).find(x=>drago(x)&&hasEnergy(x)&&q.validate([x],s));
    if(x){audit.push({turn:s.turn,why:'disrupt-dde-target',target:full(x)});return new ResolvePromptAction(q.id,[x]);}
   }
   if(committed===SH&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const x=cards(q.cards).find(c=>c.name===DDE&&q.validate([c],s));
    if(x){audit.push({turn:s.turn,why:'disrupt-dde-discard',card:x.fullName});return new ResolvePromptAction(q.id,[x]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  // Use native evolution only in the actual active lock position; never
  // evolve a benched two-prize target simply for a theoretical ability.
  if(mode==='jelly'&&s.turn>=3&&s.turn<=6&&full(p.active)===FR&&rows(o).some(drago)&&!rows(o).some(x=>pk(x)?.name==='Regidrago VSTAR'&&apexMissing(cards(x.energies).map(c=>c.name),st(s)==='Temple of Sinnoh')===0)){
   const a=play(s,p,JE,'disrupt-active-evolution',tgt(SlotType.ACTIVE));if(a)return a;
  }
  const r=plan(s,p,o);
  if(r){
   if(!r.r){
    if(hand(p,r.n)){const a=play(s,p,r.n,'disrupt-bench',tgt(SlotType.BENCH,r.slot));if(a)return a;}
    if(!tried.has(r.n)){tried.add(r.n);const a=play(s,p,'Fog Crystal','disrupt-fog');if(a){pending={kind:'fog',n:r.n};return a;}}
   }else{
    if(nP(r.r.x)<1){const a=play(s,p,P,'disrupt-fund',r.r.t);if(a)return a;}
    if(!r.r.active){
     if(!r.pivot&&r.freeTool){const a=play(s,p,'Float Stone','disrupt-float',tgt(SlotType.ACTIVE));if(a)return a;}
     const a=emit(s,new RetreatAction(id,r.r.t.index),'disrupt-pivot');if(a)return a;
    }else{
     const a=emit(s,new AttackAction(id,r.n===SH?'Bleh':'Oceanic Gloom'),'disrupt-attack',{tech:r.n});if(a){committed=r.n;return a;}
    }
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={disruptionChoice,route,installEarlyDisrupt};
