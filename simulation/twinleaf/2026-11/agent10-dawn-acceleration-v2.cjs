'use strict';
// A separate policy revision for the same Dawn lists. Early route reservation
// is necessary because the pass-boundary policy often arrives after the
// manual attachment, search or final Bench space has already been consumed.
const path=require('node:path');
const {Z,C,V,MAX,CLEF,ROAR,GLOW,chooseEnergySet,chooseAttach}=require('./agent10-dawn-acceleration.cjs');
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function targetV2(rows,{kind,heldMax=false,stadium='',dragon=false}={}){
 const mod=stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0;
 const clefairy=rows.some(x=>x.name===CLEF);
 return rows.map(r=>{
  let need=0,base=0;
  if(r.name===V){need=Math.max(1,3+mod);base=heldMax?115:70;}
  if(r.name===MAX){need=Math.max(1,3+mod);base=120;}
  if(r.name===CLEF){need=Math.max(1,2+mod);base=dragon?105:65;}
  if(r.name===Z){need=Math.max(1,3+mod,dragon&&clefairy?3:0);base=dragon&&clefairy?110:75;}
  if(!need||r.energy>=need)return null;
  const gain=Math.min(need-r.energy,kind==='glow'?3:1);
  return {...r,need,gain,score:base+gain*22+Number(r.energy+gain>=need)*35+Number(r.active&&kind==='roar')*6};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index)[0]??null;
}
function treasureDiscard(hand,{manualLive=false,kind='roar'}={}){
 const n=x=>hand.filter(c=>c.name===x).length;
 for(const name of ['Float Stone','Stealthy Hood','Fog Crystal','Mysterious Treasure'])
  if(n(name)>=(name==='Mysterious Treasure'?3:2))return hand.find(c=>c.name===name);
 // Preserve at least one Psychic for the next turn, or two if the current
 // turn still needs a manual attachment. Do not discard the only live fuel.
 if(n('Psychic Energy')>=(manualLive?3:2))return hand.find(c=>c.name==='Psychic Energy');
 return null;
}
function reserveGlow({turn,dragon,receiverGain,activeCresselia,manualLive,heldEnergy,cresseliaEnergy,pivotLive,readyAttack,shadowMistLive,action}){
 if(turn!==2||!dragon||receiverGain<=0||readyAttack||shadowMistLive)return false;
 const ready=cresseliaEnergy>=1||manualLive&&heldEnergy;
 if(!ready||!activeCresselia&&(!pivotLive||receiverGain<2))return false;
 return ['pass','search','manual','bench-last','glow','continue'].includes(action);
}
function installDawnV2(ai,seat,{zacian=false,cresselia=false,energyCopies=12,deps=null}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const d=deps??{...native('game/store/actions/play-card-action'),...native('game/store/actions/game-actions'),
  ...native('game/store/actions/resolve-prompt-action'),...native('game/store/prompts/choose-cards-prompt'),
  ...native('game/store/prompts/choose-pokemon-prompt'),...native('game/store/prompts/attach-energy-prompt'),
  ...native('game/store/state/state'),...native('game/game-message'),...native('game/store/state-utils'),
  toolCards:require('./agent48-control-mobility.cjs').toolCards};
 const {PlayCardAction,PlayerType,SlotType,AttackAction,RetreatAction,UseAbilityAction,ResolvePromptAction,
  ChooseCardsPrompt,ChoosePokemonPrompt,AttachEnergyPrompt,GamePhase,GameMessage,StateUtils,toolCards}=d;
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const own=p=>[{x:p.active,t:target(SlotType.ACTIVE),active:true,index:-1},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i),active:false,index:i}))].filter(r=>pk(r.x));
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const empty=(s,p)=>p.bench.map((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0?i:-1).filter(i=>i>=0);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const dragon=o=>[o.active,...o.bench].some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''));
 const possible=p=>energyCopies-own(p).reduce((n,r)=>n+energy(r.x),0)
  -[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length;
 const receiver=(s,p,o,kind)=>targetV2(own(p).map(r=>({...r,name:full(r.x),energy:energy(r.x)})),
  {kind,heldMax:!!get(p,MAX),stadium:st(s),dragon:dragon(o)});
 const freePivot=(s,p,o)=>cards(p.active.energies).length===0&&p.retreatedTurn!==s.turn&&(
  own(p).some(r=>!r.active&&valid(s,new RetreatAction(id,r.index)))||
  toolCards(p.active).some(x=>x.name==='Float Stone')&&st(s)!=='Jamming Tower'||
  own(p).some(r=>full(r.x)==='Latias ex SSP')&&!['Silent Lab','Path to the Peak'].includes(st(s))
   &&!['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||
  !!get(p,'Float Stone')&&toolCards(p.active).length===0&&st(s)!=='Jamming Tower');
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why:'dawn-v2-'+why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 let turn=-1,pending=null,triedSearch=false,triedEffect=false,committed=false,passLogged=false;
 // Roar ends the turn. Do not let a generic tactic consume it before setup.
 if(zacian)for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='UseAbilityAction'&&(a.name===ROAR||a.abilityName===ROAR))return undefined;
   return a;
  };
 }
 function resolve(s,p,q){
  if(!pending||pending.turn!==s.turn)return;
  const k=pending.kind;
  if(k==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const c=cards(q.cards).find(x=>x===pending.cost||x.name===pending.cost?.name&&validate(q,[x],s));
   if(c&&validate(q,[c],s)){audit.push({turn:s.turn,why:'dawn-v2-treasure-cost',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   pending=null;committed=false;return;
  }
  if(['fog','treasure'].includes(k)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(x=>x.fullName===pending.name&&validate(q,[x],s));
   pending=null;
   if(c){audit.push({turn:s.turn,why:'dawn-v2-search-result',card:c.fullName});committed=true;return new ResolvePromptAction(q.id,[c]);}
   committed=false; // absent from actual legal search; ordinary fallback.
   return;
  }
  if(!['roar','glow'].includes(k))return;
  const r=pending.receiver;
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.deck){
   const a=chooseAttach(cards(q.cardList),r.t,pending.cap,v=>validate(q,v,s));
   if(a){audit.push({turn:s.turn,why:'dawn-v2-attach-choice',kind:k,target:r.name,count:a.length});return new ResolvePromptAction(q.id,a);}
  }
  if(q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots?.includes(r.t.slot)){
   const x=r.active?p.active:p.bench[r.index];
   if(full(x)===r.name&&validate(q,[x],s)){audit.push({turn:s.turn,why:'dawn-v2-target-choice',kind:k,target:r.name});return new ResolvePromptAction(q.id,[x]);}
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const a=chooseEnergySet(cards(q.cards),pending.cap,v=>validate(q,v,s));
   if(a){audit.push({turn:s.turn,why:'dawn-v2-energy-choice',kind:k,count:a.length});return new ResolvePromptAction(q.id,a);}
  }
 }
 function search(s,p,name){
  if(triedSearch||p.cannotPlayItemCards)return;
  triedSearch=true;
  const fog=get(p,'Fog Crystal'),treasure=get(p,'Mysterious Treasure');
  const cost=treasureDiscard(cards(p.hand),{manualLive:manual(s,p)});
  let a;
  if(fog&&(a=play(s,p,fog,board,'fog'))){pending={kind:'fog',name,turn:s.turn};return a;}
  if(treasure&&cost&&(a=play(s,p,treasure,board,'treasure'))){pending={kind:'treasure',name,cost,turn:s.turn};return a;}
 }
 function labelAction(p,a,spaces){
  const n=a?.constructor.name;
  if(n==='PassTurnAction')return 'pass';
  if(n==='AttackAction')return (a.name===GLOW||a.attackName===GLOW)?'glow':'attack';
  if(n==='UseAbilityAction'&&(a.name===ROAR||a.abilityName===ROAR))return 'roar';
  if(n==='PlayCardAction'){
   const c=cards(p.hand)[a.handIndex];
   if(['Fog Crystal','Mysterious Treasure'].includes(c?.name))return 'search';
   if(c?.name==='Psychic Energy')return 'manual';
   if(spaces===1&&a.target?.slot===SlotType.BENCH&&a.target?.player===PlayerType.BOTTOM_PLAYER&&!pk(p.bench[a.target.index]))return 'bench-last';
  }
  return 'other';
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;triedSearch=false;triedEffect=false;committed=false;passLogged=false;}
  pending=null;
  const a=old(s);
  const kind=s.turn===1&&zacian?'roar':s.turn===2&&cresselia?'glow':null;
  if(!kind)return a;
  const name=kind==='roar'?Z:C,existing=own(p).find(x=>full(x.x)===name);
  const spaces=empty(s,p),action=labelAction(p,a,spaces.length);
  const r=receiver(s,p,o,kind),drago=dragon(o),available=possible(p);
  if(action==='pass'&&!passLogged){
   passLogged=true;audit.push({turn:s.turn,why:'dawn-v2-pass-frontier',kind,dragon:drago,existing:!!existing,held:!!get(p,name),receiver:r?.name??null,gain:r?.gain??0,spaces:spaces.length,manualLive:manual(s,p),heldEnergy:!!get(p,'Psychic Energy'),heldFog:!!get(p,'Fog Crystal'),heldTreasure:!!get(p,'Mysterious Treasure'),pivot:freePivot(s,p,o),possibleEnergy:available});
  }
  if(!r||available<=0||cards(p.deck).length===0)return a;
  const cap=r.gain;
  if(kind==='roar'){
   if(['Silent Lab','Path to the Peak'].includes(st(s)))return a;
   if(existing&&!triedEffect&&['pass','roar'].includes(action)){
    const b=emit(s,action==='roar'?a:new UseAbilityAction(id,ROAR,existing.t),'roar',{target:r.name,targetEnergy:r.energy,cap});
    if(b){triedEffect=true;pending={kind,receiver:r,cap,turn:s.turn};return b;}
   }
   // Existing Zacian can fuel its own attack, even before the opponent
   // reveals a Regidrago. Extra deployment/search remains matchup-gated.
   if(!existing&&drago&&spaces.length&&(['pass','search','bench-last'].includes(action)||committed)){
    const c=get(p,name);
    if(c){const b=play(s,p,c,target(SlotType.BENCH,spaces[0]),'deploy');if(b){committed=false;return b;}}
    if(action!=='bench-last'){const b=search(s,p,name);if(b)return b;}
   }
   return a;
  }
  const activeC=existing?.active===true;
  const opponentUnfunded=[o.active,...o.bench].filter(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')).some(x=>!cards(x.energies).some(c=>c.name==='Double Dragon Energy'));
  const shadowMistLive=full(p.active)===V&&opponentUnfunded&&(energy(p.active)>=1||manual(s,p)&&!!get(p,'Psychic Energy'));
  const readyAttack=!activeC&&(action==='attack'||(pk(p.active)?.attacks??[]).some(x=>x.name!==GLOW&&valid(s,new AttackAction(id,x.name))));
  const canPivot=freePivot(s,p,o);
  const eligible=reserveGlow({turn:s.turn,dragon:drago,receiverGain:r.gain,activeCresselia:activeC,manualLive:manual(s,p),heldEnergy:!!get(p,'Psychic Energy'),cresseliaEnergy:existing?energy(existing.x):0,pivotLive:canPivot,readyAttack,shadowMistLive,action:committed?'continue':action});
  if(!eligible)return a;
  if(!existing&&spaces.length){
   const c=get(p,C);
   if(c){const b=play(s,p,c,target(SlotType.BENCH,spaces[0]),'deploy');if(b){committed=true;return b;}}
   if(action!=='bench-last'){const b=search(s,p,C);if(b)return b;}
   return a;
  }
  if(!existing)return a;
  if(!activeC&&canPivot&&toolCards(p.active).length===0&&!valid(s,new RetreatAction(id,existing.index))){
   const b=play(s,p,get(p,'Float Stone'),target(SlotType.ACTIVE),'float-stone-pivot');
   if(b){committed=true;return b;}
  }
  if(energy(existing.x)<1&&manual(s,p)){
   const b=play(s,p,get(p,'Psychic Energy'),existing.t,'reserve-manual');
   if(b){committed=true;return b;}
  }
  if(!activeC&&canPivot&&energy(existing.x)>=1){
   const b=emit(s,new RetreatAction(id,existing.index),'pivot',{index:existing.index});
   if(b){committed=true;return b;}
  }
  // Do not end the turn ahead of a useful ordinary non-attack action.
  if(activeC&&energy(existing.x)>=1&&!triedEffect&&['pass','glow'].includes(action)){
   const b=emit(s,action==='glow'?a:new AttackAction(id,GLOW),'glow',{target:r.name,targetEnergy:r.energy,cap});
   if(b){triedEffect=true;pending={kind,receiver:r,cap,turn:s.turn};committed=false;return b;}
  }
  return a;
 };
 return audit;
}
module.exports={targetV2,treasureDiscard,reserveGlow,installDawnV2};
