'use strict';
// First-turn acceleration through printed Pokémon effects, not a deck oracle.
// Roots are actor-visible and native-validated; only a matching, authorized
// search/attachment prompt can inspect the offered deck cards.
const path=require('node:path');
const Z='Zacian V CEL',C='Cresselia CRE',V='Shadow Rider Calyrex V CRE',
 MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const ROAR='Roar of the Sword',GLOW='Crescent Glow';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function recipient(rows,{kind,heldMax=false,stadium=''}) {
 const mod=stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0;
 const candidates=rows.map(r=>{
  const need=r.name===V||r.name===MAX?Math.max(1,3+mod):r.name===CLEF?Math.max(1,2+mod):0;
  if(!need||r.energy>=need)return null;
  const gain=Math.min(need-r.energy,kind==='glow'?3:1);
  const score=(r.name===V?75+Number(heldMax)*25:r.name===MAX?115:95)
   +gain*20+Number(r.energy+gain>=need)*25+Number(r.active&&kind==='roar')*5;
  return {...r,need,gain,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index);
 return candidates[0]??null;
}
function gate({turn,kind,visibleDrago,action,hasReceiver,possibleEnergy,deckSize}) {
 if(!visibleDrago||!hasReceiver||possibleEnergy<=0||deckSize<=0)return false;
 return kind==='roar'?turn===1&&['PassTurnAction','Roar of the Sword'].includes(action):
 kind==='glow'?turn===2&&['PassTurnAction','Crescent Glow'].includes(action):false;
}
function chooseEnergySet(xs,cap,validate){
 const e=[...new Set(xs.filter(c=>c.name==='Psychic Energy'))];
 for(let n=Math.min(cap,e.length);n>=1;n--){const a=e.slice(0,n);if(validate(a))return a;}
 return undefined;
}
function chooseAttach(xs,target,cap,validate){
 const e=[...new Set(xs.filter(c=>c.name==='Psychic Energy'))];
 for(let n=Math.min(cap,e.length);n>=1;n--){const a=e.slice(0,n).map(card=>({to:target,card}));if(validate(a))return a;}
 return undefined;
}
function installDawnAcceleration(ai,seat,{zacian=false,cresselia=false,energyCopies=12,deps=null}={}){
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
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const visibleDrago=o=>[o.active,...o.bench].some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''));
 const possible=p=>energyCopies-own(p).reduce((n,r)=>n+nP(r.x),0)
  -[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length;
 const receiver=(s,p,kind)=>recipient(own(p).map(r=>({...r,name:full(r.x),energy:nP(r.x)})),
  {kind,heldMax:!!hand(p,MAX),stadium:st(s)});
 const safeFreeHint=(s,p,o)=>cards(p.active.energies).length===0&&(
  toolCards(p.active).some(x=>x.name==='Float Stone')&&st(s)!=='Jamming Tower'||
  own(p).some(r=>full(r.x)==='Latias ex SSP')&&!['Silent Lab','Path to the Peak'].includes(st(s))
   &&!['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name));
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 let turn=-1,pending=null,triedFog=false,triedEffect=false;
 // A generic early turn-ending Ability can strand normal actions. For the
 // experimental Zacian arms, the explicit pass-boundary root owns Roar.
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
  if(pending.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(x=>x.fullName===pending.name&&validate(q,[x],s));
   pending=null;
   if(c){audit.push({turn:s.turn,why:'dawn-fog-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   return; // Delegate an absent/prized singleton to the existing search policy.
  }
  if(!['roar','glow'].includes(pending.kind))return;
  const r=pending.receiver;
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.deck){
   const a=chooseAttach(cards(q.cardList),r.t,pending.cap,v=>validate(q,v,s));
   if(a){audit.push({turn:s.turn,why:'dawn-attach-choice',kind:pending.kind,target:r.name,count:a.length});return new ResolvePromptAction(q.id,a);}
  }
  if(q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots?.includes(r.t.slot)){
   const x=r.active?p.active:p.bench[r.index];
   if(full(x)===r.name&&validate(q,[x],s)){audit.push({turn:s.turn,why:'dawn-target-choice',kind:pending.kind,target:r.name});return new ResolvePromptAction(q.id,[x]);}
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const a=chooseEnergySet(cards(q.cards),pending.cap,v=>validate(q,v,s));
   if(a){audit.push({turn:s.turn,why:'dawn-energy-choice',kind:pending.kind,count:a.length});return new ResolvePromptAction(q.id,a);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;triedFog=false;triedEffect=false;}
  pending=null;
  const a=old(s);
  const action=a?.constructor.name==='AttackAction'&&(a.name===GLOW||a.attackName===GLOW)?GLOW:
    a?.constructor.name==='UseAbilityAction'&&(a.name===ROAR||a.abilityName===ROAR)?ROAR:a?.constructor.name;
  const kind=s.turn===1&&zacian?'roar':s.turn===2&&cresselia?'glow':null;
  if(!kind)return a;
  const r=receiver(s,p,kind);
  if(!gate({turn:s.turn,kind,visibleDrago:visibleDrago(o),action,hasReceiver:!!r,possibleEnergy:possible(p),deckSize:cards(p.deck).length}))return a;
  const accelerator=kind==='roar'?Z:C, cap=Math.min(kind==='roar'?1:3,r.gain);
  if(kind==='roar'&&['Silent Lab','Path to the Peak'].includes(st(s)))return a;
  const existing=own(p).find(x=>full(x.x)===accelerator);
  if(!triedEffect&&kind==='roar'&&existing){
   const use=action===ROAR?a:new UseAbilityAction(id,ROAR,existing.t);
   const b=emit(s,use,'dawn-roar',{target:r.name,targetEnergy:r.energy,cap});
   if(b){triedEffect=true;pending={kind,receiver:r,cap,turn:s.turn};return b;}
  }
  if(kind==='glow'&&existing){
   if(existing.active){
    if(nP(existing.x)<1&&manual(s,p)){
     const b=play(s,p,hand(p,'Psychic Energy'),existing.t,'dawn-glow-manual');if(b)return b;
    }
    if(!triedEffect&&nP(existing.x)>=1){
     const b=emit(s,action===GLOW?a:new AttackAction(id,GLOW),'dawn-glow',{target:r.name,targetEnergy:r.energy,cap});
     if(b){triedEffect=true;pending={kind,receiver:r,cap,turn:s.turn};return b;}
    }
   }else if(cards(p.active.energies).length===0&&p.retreatedTurn!==s.turn){
    const retreat=new RetreatAction(id,existing.index);
    if(valid(s,retreat)){
     if(nP(existing.x)<1&&manual(s,p)){const b=play(s,p,hand(p,'Psychic Energy'),existing.t,'dawn-glow-bench-manual');if(b)return b;}
     if(nP(existing.x)>=1){const b=emit(s,retreat,'dawn-glow-pivot',{index:existing.index});if(b)return b;}
    }
   }
  }
  // No extra deployment while another useful attack is offered. In the
  // second-player branch, require a visible free-pivot route and a real
  // manual Psychic before adding a new Basic solely for acceleration.
  if(action==='PassTurnAction'&&!existing&&free(s,p)>=0&&
    (kind==='roar'||manual(s,p)&&!!hand(p,'Psychic Energy')&&safeFreeHint(s,p,o))){
   const b=play(s,p,hand(p,accelerator),target(SlotType.BENCH,free(s,p)),'dawn-deploy');if(b)return b;
   if(!triedFog&&hand(p,'Fog Crystal')&&!p.cannotPlayItemCards){
    triedFog=true;const c=play(s,p,hand(p,'Fog Crystal'),board,'dawn-fog');
    if(c){pending={kind:'fog',name:accelerator,turn:s.turn};return c;}
   }
  }
  return a;
 };
 return audit;
}
module.exports={Z,C,V,MAX,CLEF,ROAR,GLOW,recipient,gate,chooseEnergySet,chooseAttach,installDawnAcceleration};
