'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {DENIAL}=require('./agent37-energy-keeper.cjs');
const K='Carbink FCO',W='Mimikyu PAL';
const pk=s=>s?.getPokemonCard?.(),full=s=>pk(s)?.fullName,rows=p=>[p.active,...p.bench].filter(pk),cards=x=>x?.cards??[];
const {Stage,EnergyType}=native('game/store/card/card-types');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
const {GamePhase}=native('game/store/state/state');
const {StateUtils}=native('game/store/state-utils');
const {GameMessage}=native('game/game-message');
const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
const live=(s,p)=>stadium(s)!=='Silent Lab'&&rows(p).some(x=>full(x)===K);
const removable=(s,p,x)=>cards(x.energies).filter(c=>!(live(s,p)&&pk(x)?.stage===Stage.BASIC&&c.energyType===EnergyType.BASIC));
const pure=o=>rows(o).length>0&&rows(o).every(x=>pk(x).name==='Iron Thorns ex');
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
function installKeeperAwareThorns(ai,seat){
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai),oldValid=ai.isValidAction.bind(ai);
 let pending=null;
 function allowed(s,p,c){
  const o=s.players.find(x=>x.id!==p.id);
  if(!o||!live(s,o)||!DENIAL.has(c?.name))return true;
  return (c.name==='Team Flare Grunt'?[o.active]:rows(o)).some(x=>removable(s,o,x).length);
 }
 ai.isValidAction=function(s,a){
  const p=s.players.find(x=>x.id===id);
  if(p&&a?.constructor.name==='PlayCardAction'&&!allowed(s,p,cards(p.hand)[a.handIndex]))return false;
  return oldValid(s,a);
 };
 for(const tactic of ai.tactics??[]){
  const original=tactic.useTactic?.bind(tactic);if(!original)continue;
  tactic.useTactic=function(s,p){const before=p.supporterTurn,a=original(s,p),c=a?.constructor.name==='PlayCardAction'?cards(p.hand)[a.handIndex]:null;
   if(!allowed(s,p,c)){p.supporterTurn=before;audit.push({turn:s.turn,why:'avoid-protected-energy',card:c.name});return undefined}return a;};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q&&pending&&live(s,o)){
   if(DENIAL.has(pending)&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER){
    const target=rows(o).filter(x=>removable(s,o,x).length&&q.validate([x],s)).sort((a,b)=>Number(b===o.active)-Number(a===o.active))[0];
    if(target){audit.push({turn:s.turn,why:'unprotected-energy-target',card:pending,target:full(target)});return new ResolvePromptAction(q.id,[target]);}
   }
   if(DENIAL.has(pending)&&q instanceof ChooseCardsPrompt){
    const target=rows(o).find(x=>q.cards===x||q.cards===x.energies);
    if(target){const selected=removable(s,o,target).find(c=>q.validate([c],s));if(selected)return new ResolvePromptAction(q.id,[selected]);}
   }
   if(pending==='Guzma'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH){
    const keeper=o.bench.find(x=>full(x)===K&&q.validate([x],s));
    const remaining=p.getPrizeLeft();
    const immediate=o.bench.some(x=>x!==keeper&&pk(x)&&((pk(x).hp??0)-(x.damage??0)<=140)&&(/[- ]GX$| ex$| V$| VSTAR$|VMAX$/.test(pk(x).name))&&remaining<=2);
    if(keeper&&!immediate&&rows(o).some(x=>full(x)===W&&cards(x.energies).length)){
     audit.push({turn:s.turn,why:'remove-energy-keeper'});return new ResolvePromptAction(q.id,[keeper]);
    }
   }
  }
  const a=old(s);
  if(!q&&a?.constructor.name==='PlayCardAction')pending=cards(p.hand)[a.handIndex]?.name??null;
  else if(!q)pending=null;
  return a;
 };
 return audit;
}
function installKeeperPilot(ai,seat){
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);let turn=-1,tried=new Set(),pending=null;
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){const n=pending;pending=null;const c=cards(q.cards).find(c=>c.fullName===n&&q.validate([c],s));if(c){audit.push({turn:s.turn,why:'level-ball-select',card:n});return new ResolvePromptAction(q.id,[c]);}}
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  if(!pure(o)||stadium(s)==='Silent Lab'||rows(p).some(x=>full(x)===K)||o.getPrizeLeft()<=1)return old(s);
  const wall=rows(p).some(x=>full(x)===W),heldWall=cards(p.hand).some(x=>x.fullName===W),bench=p.bench.findIndex(x=>!pk(x));
  if(bench<0)return old(s);
  const keeper=cards(p.hand).find(x=>x.fullName===K);
  if(wall&&keeper){const a=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(keeper),{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:bench}),'deploy-keeper');if(a)return a;}
  const ball=cards(p.hand).find(x=>x.name==='Level Ball');
  if(ball&&!p.cannotPlayItemCards&&(!wall&&!heldWall||wall&&!keeper)){
   const a=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(ball),board),'level-ball-package');
   if(a){pending=wall?K:W;return a;}
  }
  return old(s);
 };
 return audit;
}
function observeKeeper(store,seat,ordinal,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const x={turn:s.turn,live:live(s,p),keeper:rows(p).some(x=>full(x)===K),active:full(p.active),wallEnergy:rows(p).filter(x=>full(x)===W).reduce((n,x)=>n+cards(x.energies).length,0),ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),stadium:stadium(s),bench:p.bench.filter(pk).map(full)};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,public:x});
}
module.exports={installKeeperAwareThorns,installKeeperPilot,observeKeeper};
