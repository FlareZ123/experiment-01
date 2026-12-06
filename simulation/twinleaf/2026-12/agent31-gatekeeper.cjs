'use strict';
// Candidate-side public lock bridge. No deck identities outside owner search
// prompts, no opponent hidden-zone reads, no rank/seed branch.
const path=require('node:path');
const WOB='Wobbuffet PHF',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',FL='Flittle PAR',ESP='Espathra ex PAF',AOR='Vileplume AOR';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const own=p=>[p.active,...p.bench].filter(pk);
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
function gateNeed({turn,threat,core,max,heldMax,free,hasWob,available}) {
 return threat&&turn<=8&&core>0&&max===0&&heldMax===0&&free>0&&!hasWob&&available;
}
function jacqGoal({matureV,matureF,heldMax,heldEsp,engine,fuel,threat,availableMax,availableEsp}) {
 const v=Math.max(0,Math.min(matureV-heldMax,availableMax));
 const e=Math.max(0,Math.min(matureF-heldEsp,availableEsp));
 if(!v&&!e)return [];
 if(!threat&&!fuel)return [];
 if(engine>=2&&!threat)return [];
 const wanted=[];
 // Preserve VMAX engine as primary; if just one core and Flittle is ready,
 // use the second choice on Espathra rather than a redundant VMAX.
 if(v)wanted.push(MAX);
 if(e)wanted.push(ESP);
 if(v>1)wanted.push(MAX);
 return wanted.slice(0,2);
}
function chooseWanted(pool,wanted,max,valid) {
 const selected=[];
 for(const n of wanted) {
  const x=pool.find(c=>c.fullName===n&&!selected.includes(c));
  if(x)selected.push(x);
 }
 for(let k=Math.min(max,selected.length);k>0;k--)for(let i=0;i+k<=selected.length;i++){
  const xs=selected.slice(i,i+k);if(valid(xs))return xs;
 }
 return valid([])?[]:null;
}
function createGatekeeper({seat,deckIds,mode='bridge'}) {
 const v2=mode.endsWith('-v2'),jacq=mode.startsWith('jacq');
 const audit=[];let store,bot,old,last=null,pending=null,turn=-1,attempted=new Set();
 const id=seat===0?101:202;
 function attachStore(s){store=s;}
 function onDispatched(s,a,ordinal,actor,turnBefore){
  if(last&&actor===seat){audit.push({...last.row,ordinal,dispatched:a===last.action,actual:a.constructor.name});last=null;}
 }
 function attachAgent(ai) {
  if(!store)throw Error('gatekeeper missing root store');bot=ai;old=ai.decodeNextAction;
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const target=(p,x)=>x===p.active?tgt(SlotType.ACTIVE):tgt(SlotType.BENCH,p.bench.indexOf(x));
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  const held=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
  const unseen=(p,n)=>{
   const vis=new Set([...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...cards(p.stadium),...cards(p.supporter),...own(p).flatMap(x=>[...cards(x),...cards(x.energies),...toolCards(x)])]);
   return Math.max(0,deckIds.filter(x=>x===n).length-[...vis].filter(c=>c.fullName===n).length);
  };
  const emit=(s,a,why,extra={})=>{
   try{if(!a||ai.isValidAction(s,a)!==true)return null;}catch{return null;}
   last={action:a,row:{turn:s.turn,why,...extra}};return a;
  };
  const play=(s,p,c,t,why,extra={})=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName,...extra});
  const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const resolve=(s,q,x,why,extra={})=>{try{if(q.validate(x,s)){const a=new ResolvePromptAction(q.id,x);last={action:a,row:{turn:s.turn,why,...extra}};return a;}}catch{}return null;};
  const mature=(s,x)=>Number.isFinite(x.pokemonPlayedTurn)&&x.pokemonPlayedTurn<s.turn&&!x.cannotEvolveNextTurn;
  const lock=(s,o)=>own(o).find(x=>full(x)===AOR&&!toolCards(x).some(c=>c.name==='Stealthy Hood'));
  const threat=o=>own(o).some(x=>['Oddish','Gloom'].includes(pk(x)?.name)||full(x)===AOR);
  const basicAbilityOff=s=>['Silent Lab','Path to the Peak'].includes(st(s))&&st(s)==='Silent Lab';
  const maxNeed=s=>3-(st(s)==='Dimension Valley'?1:0)+(st(s).startsWith('Wondrous Labyrinth')?1:0);
  const remaining=x=>Math.max(0,(pk(x)?.hp??0)+(x.hpBonus??0)-(x.damage??0));
  const availableAttack=(s,p,x,y)=>full(x)===MAX&&energy(x)>=maxNeed(s)&&10+30*own(p).reduce((a,b)=>a+energy(b),0)>=remaining(y)&&remaining(y)>0;
  function rootPrompt(s,p,o,q){
   if(!pending)return null;
   const k=pending;
   if(k.kind==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return resolve(s,q,true,'confirm-wonder');
   if(k.kind==='wonder'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=cards(q.cards).find(x=>x.name==='Jacq');pending=null;
    return c?resolve(s,q,[c],'wonder-jacq'):resolve(s,q,[],'wonder-jacq-not-found');
   }
   if(k.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    return cards(q.cards).includes(k.cost)?resolve(s,q,[k.cost],'treasure-payment',{card:k.cost.fullName}):null;
   }
   if(['fog','jacq','treasure'].includes(k.kind)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const xs=chooseWanted(cards(q.cards),k.wanted,q.options?.max??1,x=>{try{return q.validate(x,s)}catch{return false}});
    pending=null;return xs?resolve(s,q,xs,k.kind+'-choice',{selected:xs.map(x=>x.fullName)}):null;
   }
   if(k.kind==='gust'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
    if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[k.oppIndex];return x?resolve(s,q,[x],'gate-gust-target',{target:full(x)}):null;}
    if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[k.ownIndex];return x?resolve(s,q,[x],'gate-gust-pivot',{target:full(x)}):null;}
   }
   return null;
  }
  function root(s,p,o) {
   const n=own(p),h=cards(p.hand),f=free(s,p),w=n.find(x=>full(x)===WOB),plume=lock(s,o),isThreat=threat(o);
   const max=n.filter(x=>full(x)===MAX),vs=n.filter(x=>full(x)===V),matureV=vs.filter(x=>mature(s,x)),matureF=n.filter(x=>full(x)===FL&&mature(s,x));
   const heldMax=h.filter(c=>c.fullName===MAX).length,heldEsp=h.filter(c=>c.fullName===ESP).length;
   // Direct manual evolution is cheaper than consuming a search/supporter.
   if((isThreat||jacq)&&s.turn>2&&p.canEvolve!==false&&!p.cannotEvolvePokemonCards)for(const x of matureV){
    const a=play(s,p,held(p,MAX),target(p,x),'evolve-held-core');if(a)return a;
   }
   if(isThreat&&f>=0&&vs.length>0&&max.length===0&&held(p,WOB)){
    const a=play(s,p,held(p,WOB),tgt(SlotType.BENCH,f),'bench-gate');if(a)return a;
   }
   if(!basicAbilityOff(s)&&gateNeed({turn:s.turn,threat:isThreat,core:vs.length,max:max.length,heldMax,free:f>=0?1:0,hasWob:!!w,available:unseen(p,WOB)>0})&&!plume&&!attempted.has('fog')){
    const a=play(s,p,held(p,'Fog Crystal'),board,'prefetch-gate');if(a){pending={kind:'fog',wanted:[WOB,V,'Psychic Energy CRE']};attempted.add('fog');return a;}
   }
   // While Wobbuffet is Active, the opponent's unhooded Grass Vileplume
   // has no Ability; our Psychic engines retain theirs.
   if(w===p.active&&plume&&s.turn>2&&matureV.length&&heldMax===0&&!attempted.has('treasure')&&unseen(p,MAX)>0){
    const fuel=h.filter(c=>c.name==='Psychic Energy');
    const spare=h.find(c=>h.filter(x=>x.fullName===c.fullName).length>=2&&c.name!=='Psychic Energy'&&![MAX,V].includes(c.fullName));
    const cost=fuel.length>=3?fuel[0]:(h.find(c=>c.name==='Fog Crystal'&&h.filter(x=>x.name===c.name).length>=2)??(v2?spare:null));
    if(cost){const a=play(s,p,held(p,'Mysterious Treasure'),board,'unlock-evolution-item');if(a){pending={kind:'treasure',cost,wanted:[MAX]};attempted.add('treasure');return a;}}
   }
   // Jacq does not use Item access; prioritize an actual evolution host
   // over indiscriminate draw, and preserve the once-per-turn supporter.
   if(jacq&&support(s,p)&&p.canEvolve!==false&&!p.cannotEvolvePokemonCards&&!attempted.has('jacq')){
    const wanted=jacqGoal({matureV:matureV.length,matureF:matureF.length,heldMax,heldEsp,engine:max.length,fuel:h.some(c=>c.name==='Psychic Energy'),threat:isThreat||p.cannotPlayItemCards,availableMax:unseen(p,MAX),availableEsp:unseen(p,ESP)});
    if(wanted.length){
     const a=play(s,p,held(p,'Jacq'),board,'direct-evolution-support',{wanted});if(a){pending={kind:'jacq',wanted};attempted.add('jacq');return a;}
     const lele=held(p,'Tapu Lele-GX');if(lele&&f>=0&&unseen(p,'Jacq SVI')>0&&!attempted.has('wonder')){
      const b=play(s,p,lele,tgt(SlotType.BENCH,f),'wonder-for-evolution',{wanted});if(b){pending={kind:'wonder'};attempted.add('wonder');return b;}
     }
    }
   }
   // Convert the current legal Supporter window before exposing Wobbuffet
   // or passing with a stranded engine and small hand.
   if(v2&&isThreat&&s.turn>2&&matureV.length&&max.length===0&&heldMax===0&&support(s,p)&&!attempted.has('gate-draw')){
    const draw=held(p,"Lillie's Determination");
    const fresh=cards(p.prizes).length===6?8:6;
    if(draw&&cards(p.deck).length>=fresh&&h.length-1<fresh&&(!held(p,'Jacq')||!jacq)){
      const a=play(s,p,draw,board,'convert-lock-draw',{hand:h.length,draw:fresh});if(a){attempted.add('gate-draw');return a;}
    }
    const iono=held(p,'Iono'),nPrize=cards(p.prizes).length;
    if(iono&&nPrize>=4&&h.length-1<nPrize&&cards(p.deck).length>=nPrize){
      const a=play(s,p,iono,board,'convert-lock-iono',{hand:h.length,draw:nPrize});if(a){attempted.add('gate-draw');return a;}
    }
   }
   if(v2&&w===p.active&&plume&&jacq&&max.length===0&&matureV.length&&support(s,p)&&f>=0&&!held(p,'Jacq')&&!held(p,'Tapu Lele-GX')&&unseen(p,'Jacq SVI')>0&&unseen(p,'Tapu Lele-GX GRI')>0&&!attempted.has('fog-lele')){
    const a=play(s,p,held(p,'Fog Crystal'),board,'unlocked-fog-wonder');if(a){pending={kind:'fog',wanted:['Tapu Lele-GX GRI']};attempted.add('fog-lele');return a;}
   }
   if(w&&plume&&!basicAbilityOff(s)){
    const wi=p.bench.indexOf(w);
    // Convert temporary unlock to an actual prize on the lock provider.
    if(w===p.active&&s.turn>1){
     const hit=max.find(x=>x!==p.active&&availableAttack(s,p,x,plume));
     if(hit){
      if(plume===o.active&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,p.bench.indexOf(hit)),'retreat-to-lock-ko');if(a)return a;}
      if(plume!==o.active&&!attempted.has('lock-ko')){
       for(const n of ['Prime Catcher','Guzma']){
        if(n==='Guzma'&&!support(s,p))continue;
        const a=play(s,p,held(p,n),board,'gust-lock-ko',{target:full(plume)});if(a){pending={kind:'gust',oppIndex:o.bench.indexOf(plume),ownIndex:p.bench.indexOf(hit)};attempted.add('lock-ko');return a;}
       }
      }
     }
    }
    if(full(p.active)===MAX&&o.active===plume&&availableAttack(s,p,p.active,plume)&&s.turn>1){
     const a=emit(s,new AttackAction(id,'Max Geist'),'finish-lock-ko');if(a)return a;
    }
    // Before the engine is online, pivot into the gate to restore Item
    // access and suppress Pidgeot. Never spend attached energy on a blind
    // retreat or replace a ready VMAX attack with a low-value wall.
    const stranded=vs.length>0&&max.length===0&&heldMax===0;
    if(wi>=0&&stranded&&h.some(c=>['Fog Crystal','Mysterious Treasure','Hisuian Heavy Ball','Evolution Incense','VS Seeker','Night Stretcher'].includes(c.name))){
     if(!toolCards(w).length){const a=play(s,p,held(p,'Float Stone'),target(p,w),'prepare-gate-exit');if(a)return a;}
     if(p.retreatedTurn!==s.turn){
      const latias=n.some(x=>full(x)==='Latias ex SSP');
      const freeRetreat=pk(p.active)?.retreat?.length===0||toolCards(p.active).some(c=>c.name==='Float Stone')||(latias&&full(p.active)!==MAX);
      if(freeRetreat){const a=emit(s,new RetreatAction(id,wi),'pivot-into-gate');if(a)return a;}
      if(!toolCards(p.active).length){const a=play(s,p,held(p,'Float Stone'),tgt(SlotType.ACTIVE),'prepare-gate-entry');if(a)return a;}
     }
     if(support(s,p)&&!attempted.has('gate-guzma')){
      const candidates=o.bench.map((x,i)=>({x,i})).filter(a=>pk(a.x)).sort((a,b)=>Number(b.x===plume)-Number(a.x===plume)||energy(a.x)-energy(b.x));
      if(candidates.length){
       const a=play(s,p,held(p,'Guzma'),board,'guzma-into-gate',{target:full(candidates[0].x)});if(a){pending={kind:'gust',oppIndex:candidates[0].i,ownIndex:wi};attempted.add('gate-guzma');return a;}
      }
     }
    }
   }
   return null;
  }
  ai.decodeNextAction=function(s){
   if(s!==store.state)return old.call(ai,s);
   if(last){audit.push({...last.row,dispatched:false,reason:'superseded'});last=null;}
   const p=s.players[seat],o=s.players[1-seat];if(!p||!o)return old.call(ai,s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return rootPrompt(s,p,o,q)||old.call(ai,s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.activePlayer!==seat)return old.call(ai,s);
   if(turn!==s.turn){turn=s.turn;attempted=new Set();}
   pending=null;return root(s,p,o)||old.call(ai,s);
  };
 }
 function close(){if(bot)bot.decodeNextAction=old;}
 return {attachStore,attachAgent,onDispatched,close,audit,version:(v2?'gatekeeper-v2-':'gatekeeper-v1-')+mode};
}
module.exports={gateNeed,jacqGoal,chooseWanted,createGatekeeper};
