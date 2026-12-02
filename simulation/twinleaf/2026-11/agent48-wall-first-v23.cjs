'use strict';
// v23: a visible Thorns-only board calls for a wall clock, not a Calyrex
// setup. The observation can change; disable immediately if it does.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
const WALL='Mimikyu PAL',V='Shadow Rider Calyrex V CRE';
const cards=x=>x?.cards??[],occupied=x=>!!pokemon(x);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function wallMode(active,bench){return active==='Iron Thorns ex'&&bench.every(n=>n==='Iron Thorns ex')}
function fundingNeed(stadium){return stadium==='Dimension Valley'?1:stadium?.startsWith('Wondrous Labyrinth')?3:2}
function allowNonwallBench({wallInPlay,otherBench,activeHP,oppEnergy}){
 return !wallInPlay&&otherBench===0&&activeHP<=150&&oppEnergy>=2;
}
function wallDiscardScore(c,n){
 if(['Psychic Energy','Mimikyu','Fog Crystal','Mysterious Treasure','Hisuian Heavy Ball','Float Stone','Night Stretcher','Penny','Guzma','Prime Catcher','Arven','VS Seeker','Field Blower','Temple of Sinnoh','Dimension Valley',"Lillie's Determination",'Iono','Forest Seal Stone'].includes(c.name))return n>1?5:-100;
 if(c.name==='Shadow Rider Calyrex VMAX')return 90;
 if(['Stealthy Hood','Sky Field','Battle Compressor','Raihan','Teammates',"Boss's Orders"].includes(c.name))return 60;
 // Don't voluntarily seed an opposing Echoing Horn with a Basic.
 return c.superType===1||c.stage===0?-100:10;
}
function installWallFirstV23(ai,seat,deckIds){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {TrainerType,SuperType,Stage}=engine('game/store/card/card-types');
 const {StateUtils}=engine('game/store/state-utils');
 const {arvenPair}=require('./agent48-connector-conversion-v16.cjs');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const enabled=deckIds.includes(WALL);
 const opp=(s,p)=>s.players.find(x=>x.id!==p.id);
 const on=(s,p)=>enabled&&wallMode(pokemon(opp(s,p)?.active)?.name,opp(s,p).bench.filter(occupied).map(x=>pokemon(x).name));
 const activeWall=p=>full(p.active)===WALL;
 const walls=p=>[p.active,...p.bench].filter(x=>full(x)===WALL);
 const free=p=>p.bench.findIndex(x=>!occupied(x)&&!cards(x).length);
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const tgt=i=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i});
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why,...extra});return a}}catch{}};
 const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName})};
 let turn=-1,pending=null,tried=new Set(),noWall=false,noEnergy=false,prizeCount=-1;
 const select=(s,q,wanted)=>{for(const n of wanted){const c=cards(q.cards).find(c=>(c.fullName===n||c.name===n)&&q.validate([c],s));if(c)return [c]}return q.validate([],s)?[]:null};
 const discardChoice=(s,p,q)=>cards(p.hand).filter(c=>c.superType!==SuperType.POKEMON||c.stage!==Stage.BASIC).map(c=>({c,score:wallDiscardScore(c,cards(p.hand).filter(x=>x.name===c.name).length)})).filter(x=>x.score>=0&&q.validate([x.c],s)).sort((a,b)=>b.score-a.score)[0]?.c;
 function resolve(s,p,q){
   if(!pending||!(q instanceof ChooseCardsPrompt))return;
   const k=pending.kind;
   if(k==='treasure'&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){const c=discardChoice(s,p,q);if(c)return new ResolvePromptAction(q.id,[c]);}
   if(['fog','treasure','stretcher'].includes(k)&&q.cards===(k==='stretcher'?p.discard:p.deck)&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const wanted=pending.wanted,selected=select(s,q,[wanted]);
     if(selected){if(!selected.length&&k!=='stretcher'){if(wanted===WALL)noWall=true;else noEnergy=true;}pending=null;audit.push({turn:s.turn,why:'v23-search-result',wanted,selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
   }
   if(k==='arven'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
     const xs=cards(q.cards),pair=arvenPair({items:xs.filter(c=>c.trainerType===TrainerType.ITEM),tools:xs.filter(c=>c.trainerType===TrainerType.TOOL),validate:a=>q.validate(a,s),itemNames:noWall?['Hisuian Heavy Ball','Night Stretcher','Fog Crystal']:['Fog Crystal','Hisuian Heavy Ball','Night Stretcher'],toolNames:['Float Stone','Forest Seal Stone','Stealthy Hood']});
     pending=null;if(pair){audit.push({turn:s.turn,why:'v23-arven-wall-route',cards:pair.map(c=>c.fullName)});return new ResolvePromptAction(q.id,pair);}
   }
 }
 function search(s,p,wanted){
   if(p.cannotPlayItemCards||tried.has(wanted))return;
   const choices=wanted===WALL?['Fog Crystal','Mysterious Treasure']:['Fog Crystal'];
   for(const n of choices){
     if(n==='Mysterious Treasure'&&!cards(p.hand).some(c=>c.name!==n&&(c.superType!==SuperType.POKEMON||c.stage!==Stage.BASIC)&&wallDiscardScore(c,cards(p.hand).filter(x=>x.name===c.name).length)>=0))continue;
     const a=play(s,p,n,'v23-search-wall-resource');if(a){tried.add(wanted);pending={kind:n==='Fog Crystal'?'fog':'treasure',wanted};return a}
   }
 }
 function recover(s,p,wanted){
   if(p.cannotPlayItemCards||!cards(p.discard).some(c=>c.fullName===wanted||c.name===wanted))return;
   const a=play(s,p,'Night Stretcher','v23-recover-wall-resource');if(a){pending={kind:'stretcher',wanted};return a}
 }
 function root(s,p){
   const o=opp(s,p),ws=walls(p),exposed=[p.active,...p.bench].filter(x=>occupied(x)&&full(x)!==WALL);
   if(!ws.length&&free(p)>=0){
     let a=play(s,p,WALL,'v23-deploy-first-wall',tgt(free(p)));if(a)return a;
     a=recover(s,p,WALL);if(a)return a;
     if(!noWall){a=search(s,p,WALL);if(a)return a}
     if(!p.cannotPlayItemCards&&!tried.has('heavy')&&get(p,'Hisuian Heavy Ball')){
       tried.add('heavy');a=play(s,p,'Hisuian Heavy Ball','v23-heavy-ball-wall-window');if(a)return a;
     }
     if(support(s,p)&&!tried.has('arven')&&get(p,'Arven')){
       tried.add('arven');a=play(s,p,'Arven','v23-find-wall-connector');if(a){pending={kind:'arven'};return a}
     }
     if(support(s,p)&&cards(p.hand).length<=7&&cards(p.deck).length>12){
       a=play(s,p,"Lillie's Determination",'v23-draw-for-wall')||play(s,p,'Iono','v23-draw-for-wall');if(a){noWall=false;noEnergy=false;return a}
     }
     if(full(p.active)===V&&manual(s,p)&&nP(p.active)===0){
       a=play(s,p,'Psychic Energy','v23-fund-shadow-mist',active);if(a)return a;
       if(!noEnergy){a=search(s,p,'Psychic Energy');if(a)return a}
     }
   }
   // A wall that is already Active must be funded regardless of
   // remaining bench liabilities. Energy on stranded VMAX is not a clock.
   if(activeWall(p)){
     const need=fundingNeed(st(s));
     if(nP(p.active)<need&&manual(s,p)){
       const a=play(s,p,'Psychic Energy','v23-fund-active-wall',active)||recover(s,p,'Psychic Energy')||(!noEnergy&&search(s,p,'Psychic Energy'));if(a)return a;
     }
     if(ws.length===1&&free(p)>=0&&exposed.length&&get(p,WALL)){
       const a=play(s,p,WALL,'v23-redundant-wall',tgt(free(p)));if(a)return a;
     }
     // Don't force Ghost Eye before an existing closure/pickup action.
     // The final boundary replaces only a pass or counterproductive setup.
   }
 }
 function vetoBench(s,p,c){
   if(c?.superType!==SuperType.POKEMON||c.stage!==Stage.BASIC||c.fullName===WALL)return false;
   const o=opp(s,p),e=cards(o.active.energies).reduce((n,c)=>n+(['Double Colorless Energy','Double Turbo Energy'].includes(c.name)?2:1),0);
   return !allowNonwallBench({wallInPlay:walls(p).length>0,otherBench:p.bench.filter(occupied).length,activeHP:(pokemon(p.active)?.hp??999)-(p.active.damage??0),oppEnergy:e});
 }
 for(const tactic of ai.tactics??[]){
   if(tactic.constructor.name!=='PlayBasicTactic')continue;
   const old=tactic.useTactic?.bind(tactic);if(!old)continue;
   tactic.useTactic=function(s,p){const a=old(s,p);return on(s,p)&&a&&vetoBench(s,p,p.hand.cards[a.handIndex])?undefined:a};
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id);if(!p)return original(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
   if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;noEnergy=false;}
   const pc=cards(p.prizes).length;if(pc!==prizeCount){prizeCount=pc;noWall=false}
   if(!on(s,p))return original(s);
   const a=root(s,p);if(a)return a;
   const fallback=original(s),kind=fallback?.constructor.name,c=kind==='PlayCardAction'?p.hand.cards[fallback.handIndex]:null;
   const badBasic=vetoBench(s,p,c),badEvolve=c?.superType===SuperType.POKEMON&&c.stage!==Stage.BASIC&&walls(p).length>0;
   const badAttach=activeWall(p)&&c?.name==='Psychic Energy'&&fallback.target?.slot!==SlotType.ACTIVE;
   if(badBasic||badEvolve||badAttach||kind==='PassTurnAction'){
     const attack=activeWall(p)?'Ghost Eye':full(p.active)===V?'Shadow Mist':null;
     const a=attack&&emit(s,new AttackAction(id,attack),'v23-clock-before-pass',{replaced:kind});if(a)return a;
     if(badBasic||badEvolve||badAttach)return new PassTurnAction(id);
   }
   return fallback;
 };
 return audit;
}
module.exports={installWallFirstV23,wallMode,fundingNeed,allowNonwallBench};
