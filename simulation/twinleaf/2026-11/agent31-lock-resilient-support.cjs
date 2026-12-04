'use strict';
// Supply basic Psychic from deck/discard through the Supporter channel.
// Do not treat printed Energy access as a paid attack or an executed search.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",WALL='Mimikyu PAL';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function supportGoal({turn,itemLock,engineCount,benchCount,heldEnergy,activeShort,hasEligibleV,heldMax,discardEnergy,discardMax,knownEnergy,totalEnergy,deckSize,heldDraw}){
 if(turn<=1||!itemLock)return [];
 const fuel=!heldEnergy&&(engineCount>0&&benchCount>0||activeShort===1);
 const evolve=hasEligibleV&&!heldMax&&discardMax>0;
 const order=[];
 if(fuel&&discardEnergy>=2||evolve&&discardEnergy>=1)order.push('Klara');
 if(fuel&&knownEnergy<totalEnergy&&deckSize>5&&!heldDraw)order.push('Lady');
 if((fuel&&discardEnergy>=1||evolve)&&!order.includes('Klara'))order.push('Klara');
 return order;
}
function chooseKlara(xs,validate,{hasV,hasMax,heldV,heldMax,freeBench}){
 const rank=c=>c.fullName===MAX?(hasV&&!heldMax?100:10):c.fullName===V?(!heldV&&freeBench?95:20):c.fullName===CLEF?(freeBench?70:5):c.fullName===WALL?(freeBench?60:5):c.fullName==='Tapu Lele-GX GRI'?15:0;
 const pokemon=xs.filter(c=>c.attacks?.length).sort((a,b)=>rank(b)-rank(a)).filter(c=>rank(c)>0);
 const energies=xs.filter(c=>c.name==='Psychic Energy');
 // Keep distinct physical cards. Try high-count legal sets first, then
 // reduce; real native prompt enforces the category and blocked-index limits.
 for(let e=Math.min(2,energies.length);e>=0;e--)for(let p=Math.min(2,pokemon.length);p>=0;p--){
  const selected=[...energies.slice(0,e),...pokemon.slice(0,p)];
  if(selected.length&&validate(selected))return selected;
 }
 return validate([])?[]:null;
}
function installLockResilientSupport(ai,seat,{energyCopies=12,lady=true,klara=true}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const rows=p=>[p.active,...p.bench].filter(pk);
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const need=(s,x)=>{
  const n=full(x),mod=st(s)==='Dimension Valley'?-1:st(s).startsWith('Wondrous Labyrinth')?1:0;
  if(n===V)return 1;
  if(n===MAX)return Math.max(1,3+mod);
  if([CLEF,WALL,'Wobbuffet PHF','Tapu Lele-GX GRI'].includes(n))return Math.max(1,2+mod);
  if(n==='Latias ex SSP')return Math.max(2,3+mod);
  return 99;
 };
 const info=(s,p)=>({hasV:rows(p).some(x=>full(x)===V),hasMax:rows(p).some(x=>full(x)===MAX),heldV:!!hand(p,V),heldMax:!!hand(p,MAX),freeBench:p.bench.filter(pk).length<(st(s)==='Sky Field'?8:5)});
 const goals=(s,p)=>{
  const x=info(s,p),d=cards(p.discard),heldEnergy=cards(p.hand).filter(c=>c.name==='Psychic Energy').length;
  return supportGoal({turn:s.turn,itemLock:!!p.cannotPlayItemCards,engineCount:rows(p).filter(x=>full(x)===MAX).length,benchCount:p.bench.filter(pk).length,heldEnergy,activeShort:p.energyPlayedTurn<s.turn?need(s,p.active)-nP(p.active):99,hasEligibleV:x.hasV,heldMax:x.heldMax,discardEnergy:d.filter(c=>c.name==='Psychic Energy').length,discardMax:d.filter(c=>c.fullName===MAX).length,knownEnergy:rows(p).reduce((a,x)=>a+nP(x),0)+[...cards(p.hand),...d,...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length,totalEnergy:energyCopies,deckSize:cards(p.deck).length,heldDraw:!!(hand(p,'Iono')||hand(p,"Lillie's Determination"))}).filter(n=>n==='Lady'?lady:klara);
 };
 let turn=-1,source=null,attempted=false;
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&['Lady','Klara'].includes(cards(p.hand)[a.handIndex]?.name))return;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof ChooseCardsPrompt&&source==='Lady'&&q.cards===p.deck){
    const e=cards(q.cards).filter(c=>c.name==='Psychic Energy');
    for(let n=Math.min(4,e.length);n>=0;n--)if(q.validate(e.slice(0,n),s)){audit.push({turn:s.turn,why:'lady-search',selected:e.slice(0,n).map(c=>c.fullName)});return new ResolvePromptAction(q.id,e.slice(0,n));}
   }
   if(q instanceof ChooseCardsPrompt&&source==='Klara'&&q.cards===p.discard){
    const c=chooseKlara(cards(q.cards),a=>q.validate(a,s),info(s,p));if(c){audit.push({turn:s.turn,why:'klara-recovery',selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if(q instanceof ChooseCardsPrompt&&source==='Tapu Lele-GX'&&q.cards===p.deck&&support(s,p)){
    for(const n of goals(s,p)){const c=cards(q.cards).find(x=>x.name===n&&q.validate([x],s));if(c){audit.push({turn:s.turn,why:'lock-wonder-support',selected:n});return new ResolvePromptAction(q.id,[c]);}}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;source=null;attempted=false;}
  source=null;
  if(!attempted&&support(s,p))for(const n of goals(s,p)){
   const c=hand(p,n);if(!c)continue;
   const a=new PlayCardAction(id,cards(p.hand).indexOf(c),board);if(valid(s,a)){attempted=true;source=n;audit.push({turn:s.turn,why:'lock-support-play',card:n});return a;}
  }
  const a=old(s);
  if(a?.constructor.name==='PlayCardAction')source=cards(p.hand)[a.handIndex]?.name??null;
  if(a?.constructor.name==='UseAbilityAction'&&a.name==='Wonder Tag')source='Tapu Lele-GX';
  return a;
 };
 return audit;
}
module.exports={supportGoal,chooseKlara,installLockResilientSupport};
