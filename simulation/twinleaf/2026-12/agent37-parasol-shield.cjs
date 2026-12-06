'use strict';
// Preserve an active single-prize wall and its developing bench, not a hard lock.
const path=require('node:path');
const WALL='Mimikyu PAL',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',P='Big Parasol';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),tools=x=>cards(x?.tools),names=x=>x.map(c=>c.name);
function publicParasolLive({activeTools=[],sourceTools=[],stadium='',disabled=false}){
 return !disabled&&stadium!=='Jamming Tower'&&!sourceTools.includes('Tool Jammer')&&activeTools.includes(P);
}
function shieldOpportunity({threat,blocked,benchCount,toolEmpty,activeWall,hasCore,incumbent}){
 return !!(threat&&!blocked&&benchCount>0&&toolEmpty&&(activeWall||hasCore)&&['AttackAction','PassTurnAction'].includes(incumbent));
}
function installParasol(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,TrainerType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const blocked=(s,o)=>st(s)==='Jamming Tower'||s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)||tools(o.active).some(c=>c.name==='Tool Jammer');
 const threat=o=>rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')||(pk(x)?.attacks??[]).some(a=>/damage counters/i.test(a.text??'')&&/bench/i.test(a.text??'')));
 const wallLive=(s,o)=>st(s)!=='Silent Lab'&&!['Galarian Weezing','Klefki'].includes(pk(o.active)?.name)&&!s.players.flatMap(rows).some(x=>pk(x)?.powers?.some(q=>q.name==='Garbotoxin')&&tools(x).length)&&!rows(o).some(x=>pk(x)?.name==='Alolan Muk');
 const free=(s,p,o)=>!p.active?.specialConditions?.length&&p.retreatedTurn!==s.turn&&((pk(p.active)?.retreat?.length??99)===0||(!blocked(s,o)&&tools(p.active).some(c=>c.name==='Float Stone'))|| (pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Galarian Weezing','Wobbuffet','Klefki','Iron Thorns ex'].includes(pk(o.active)?.name)&&rows(p).some(x=>full(x)==='Latias ex SSP')));
 let turn=-1,tried=new Set();
 const emit=(s,a,key)=>{if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;audit.push({turn:s.turn,why:key});return a};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   const a=old(s);
   // Keep the incumbent Item; only substitute a non-engine Tool on the current wall.
   if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND&&full(p.active)===WALL&&!tools(p.active).length&&threat(o)&&!blocked(s,o)&&!hand(p,P)&&p.bench.some(pk)){
    const chosen=a?.result??a?.data??a?.value;
    if(Array.isArray(chosen)&&chosen.length===2){
     const isTool=c=>c?.trainerType===TrainerType.TOOL||['Float Stone','Stealthy Hood','Forest Seal Stone',P].includes(c?.name);
     const t=chosen.find(isTool),item=chosen.find(c=>!isTool(c)),parasol=cards(q.cards).find(c=>c.name===P);
     if(item&&t&&t.name!=='Forest Seal Stone'&&parasol&&t.name!==P){
      try{if(q.validate([item,parasol],s)){audit.push({turn:s.turn,why:'arven-preserve-item-add-parasol'});return new ResolvePromptAction(q.id,[item,parasol])}}catch{}
     }
    }
   }return a;
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set()}
  if(!threat(o)||blocked(s,o))return old(s);
  const a=old(s),incumbent=a?.constructor.name,c=hand(p,P),wall=full(p.active)===WALL;
  if(!c||!['AttackAction','PassTurnAction'].includes(incumbent))return a;
  const core=rows(p).some(x=>[V,MAX].includes(full(x)));
  // Never interrupt an imminent productive attack for a new wall.
  const attack=a?.attackName??a?.attack??'';
  if(!wall&&core&&wallLive(s,o)&&free(s,p,o)&&(incumbent==='PassTurnAction'||attack==='Shadow Mist')&&s.turn<=4){
   const i=p.bench.findIndex(x=>full(x)===WALL&&!tools(x).length);
   if(i>=0){const next=emit(s,new RetreatAction(id,i),'free-pivot-to-wall');if(next)return next}
  }
  if(shieldOpportunity({threat:true,blocked:false,benchCount:p.bench.filter(pk).length,toolEmpty:!tools(p.active).length,activeWall:wall,hasCore:core,incumbent})){
   const next=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),active),'attach-active-parasol');if(next)return next;
  }return a;
 };
 return audit;
}
function observeParasol(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const path=require('node:path'),{StateUtils}=require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output/game/store/state-utils'));
 const x={active:full(p.active),live:publicParasolLive({activeTools:names(tools(p.active)),sourceTools:names(tools(o.active)),stadium:StateUtils.getStadiumCard(s)?.name??'',disabled:s.players.some(y=>y.stadiumAndToolHaveNoEffectTurnsRemaining>0)}),activeSeat:s.activePlayer,turn:s.turn};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={publicParasolLive,shieldOpportunity,installParasol,observeParasol};
