'use strict';
// Supply and relocate physical Psychic Energy, using actor-visible state and
// real native prompts. An Item is never counted as a direct Energy attachment.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const LETTER="Professor's Letter",SWITCH='Energy Switch';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function letterPlan({turn,heldEnergy,manualAvailable,engineCount,benchCount,knownEnergy,copyCount,deckSize}){
 return deckSize>3&&knownEnergy<copyCount&&
 ((manualAvailable&&heldEnergy===0)||(engineCount>=1&&benchCount>0&&heldEnergy<Math.min(2,engineCount+Number(manualAvailable))))&&turn>=1;
}
function chooseEnergy(authorized,validate){
 const e=authorized.filter(c=>c.name==='Psychic Energy');
 for(let n=Math.min(2,e.length);n>=0;n--)if(validate(e.slice(0,n)))return e.slice(0,n);
 return null;
}
function activeAttackNeed({name,stadium,dragonTarget,wallTarget}){
 if(wallTarget)return null;
 const mod=stadium==='Dimension Valley'?-1:stadium==='Wondrous Labyrinth Prism Star'?1:0;
 if(name===MAX)return Math.max(1,3+mod);
 if(name===CLEF&&dragonTarget)return Math.max(1,2+mod);
 return null;
}
function donorPriority({name,energy,need}){
 // Prefer an Energy on a passive support or surplus already-paid attacker;
 // never relocate the only Energy from a single live backup attacker.
 if(energy<=0)return null;
 if(name===MAX||name===CLEF||name===V)return energy>need?100+energy-need:null;
 return 200+energy;
}
function installEnergyItems(ai,seat,{energyCopies}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {MoveEnergyPrompt}=native('game/store/prompts/move-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {assertValidPromptAction}=require('../prompt-integrity.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const bench=i=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i});
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const rows=p=>[p.active,...p.bench].filter(pk);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&[LETTER,SWITCH].includes(cards(p.hand)[a.handIndex]?.name))return undefined;
   return a;
  };
 }
 let pending=null,turn=-1,spent=new Set();
 const canSwitch=(s,p,o)=>{
  const name=full(p.active),stadium=st(s),dragonTarget=/^Regidrago V/.test(pk(o.active)?.name??'');
  const need=activeAttackNeed({name,stadium,dragonTarget,wallTarget:full(o.active)==='Mimikyu PAL'||pk(o.active)?.name==='Suicune'&&pk(o.active)?.powers?.some(q=>q.name==='Safeguard')});
  if(need===null||nP(p.active)!==need-1||valid(s,new AttackAction(id,name===MAX?'Max Geist':'Full Moon Rondo')))return [];
  // Native legal attack already exists -> no movement. For Clefairy require
  // a direct Dragon target; actual damage/prevention remains native.
  return p.bench.map((x,i)=>({x,i,score:donorPriority({name:full(x),energy:nP(x),need:full(x)===V?1:activeAttackNeed({name:full(x),stadium,dragonTarget:true,wallTarget:false})??3})}))
   .filter(r=>pk(r.x)&&r.score!==null).sort((a,b)=>b.score-a.score);
 };
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending===LETTER&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=chooseEnergy(cards(q.cards),xs=>q.validate(xs,s));
    if(c){audit.push({turn:s.turn,why:'letter-search',selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if(pending===SWITCH&&q instanceof MoveEnergyPrompt){
    for(const r of canSwitch(s,p,o))for(const card of cards(r.x.energies).filter(c=>c.name==='Psychic Energy')){
     const xs=[{from:bench(r.i),to:active,card}],a=new ResolvePromptAction(q.id,xs);
     try{if(q.validate(xs,s)){assertValidPromptAction(s,a);audit.push({turn:s.turn,why:'energy-switch-move',from:full(r.x),to:full(p.active),donorEnergy:nP(r.x),activeEnergy:nP(p.active)});return a;}}catch{}
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;spent=new Set();pending=null;}if(pending)pending=null;
  const hh=cards(p.hand),manual=p.energyPlayedTurn<s.turn;
  const heldEnergy=hh.filter(c=>c.name==='Psychic Energy').length;
  const play=n=>{
   if(spent.has(n)||p.cannotPlayItemCards)return null;
   const i=hh.findIndex(c=>c.name===n);if(i<0)return null;
   const a=new PlayCardAction(id,i,board);spent.add(n);
   if(valid(s,a)){pending=n;audit.push({turn:s.turn,why:n===LETTER?'letter-play':'energy-switch-play'});return a;}
   return null;
  };
  if(hh.some(c=>c.name===LETTER)&&letterPlan({turn:s.turn,heldEnergy,manualAvailable:manual,engineCount:rows(p).filter(x=>full(x)===MAX).length,benchCount:p.bench.filter(pk).length,knownEnergy:heldEnergy+rows(p).reduce((a,x)=>a+nP(x),0)+[...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length,copyCount:energyCopies,deckSize:cards(p.deck).length})){
   const a=play(LETTER);if(a)return a;
  }
  const a=old(s);
  if(['PassTurnAction','RetreatAction'].includes(a?.constructor.name)&&!(manual&&heldEnergy>0)&&canSwitch(s,p,o).length){
   const b=play(SWITCH);if(b)return b;
  }
  return a;
 };
 return audit;
}
module.exports={letterPlan,chooseEnergy,activeAttackNeed,donorPriority,installEnergyItems};
