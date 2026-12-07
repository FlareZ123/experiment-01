'use strict';
// Same-list proactive response: permanently cut a scarce Evolution base,
// not a cosmetic attack on expendable draw support. Public board/discard only.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const name=x=>pc(x)?.name;
const rows=p=>[p.active,...p.bench].filter(pc);
const names=x=>cards(x).map(c=>c.name);
const roles=new Set(['Pikachu','Alolan Raichu','Ditto Prism Star','Voltorb','Electrode-GX']);
const isCore=n=>roles.has(n);
const roleValue=n=>({'Alolan Raichu':12,Pikachu:11,'Ditto Prism Star':9,'Electrode-GX':8,Voltorb:6})[n]||0;
function selectCoreCut(discard,live,lost=[]){
 const living=new Set(live);
 // Remove a scarce Evolution base before it is reused by Rescue Carrier.
 // Ditto is useful for both halves; an evolved attacker already in play
 // lowers base-removal value but does not erase future recovery value.
 const value=n=>n==='Pikachu'?(living.has('Alolan Raichu')?7:13):
 n==='Ditto Prism Star'?(living.has('Alolan Raichu')?6:11):
 n==='Alolan Raichu'?(living.has(n)?7:12):
 n==='Voltorb'?(living.has('Electrode-GX')?4:8):
 n==='Electrode-GX'?(living.has(n)?5:9):
 n==='Reversal Energy'?3:n==='Counter Energy'?2:n==='Unit Energy LPM'?2:0;
 const indices=discard.map((n,i)=>({n,i,v:value(n)})).sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,2);
 const priority=indices.filter(x=>isCore(x.n)).reduce((s,x)=>s+x.v,0);
 return priority>=8?{indices:indices.map(x=>x.i),priority,names:indices.map(x=>x.n)}:null;
}
function chooseCoreKO(active,bench,damage,prizesLeft){
 const legal=x=>x&&x.hp>0&&x.hp<=damage&&x.toolsSafe!==false;
 if(legal(active)&&active.prizes>=prizesLeft)return null;
 const value=x=>x?(roleValue(x.name)+(x.prizes||1)):0;
 const current=legal(active)?value(active):0;
 let best=null,score=current;
 for(let i=0;i<bench.length;i++){
  const x=bench[i];if(!legal(x)||!isCore(x.name))continue;
  const v=value(x);if(v>score){best={index:i,name:x.name,score:v};score=v;}
 }
 return best;
}
function installRaichuCoreCut(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 let turn=-1,tried=new Set(),pending=null;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,kind,detail={})=>{if(!valid(s,a))return null;audit.push({turn:s.turn,kind,...detail});return a};
 const target=i=>i<0?{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:i===0?SlotType.ACTIVE:SlotType.BENCH,index:i===0?0:i-1};
 const get=(p,n)=>cards(p.hand).findIndex(c=>c.name===n);
 const isGir=x=>pc(x)?.fullName==='Girafarig LOT';
 const hp=x=>Math.max(0,(x.hp||pc(x)?.hp||0)-(x.damage||0));
 const profile=x=>pc(x)?{name:name(x),hp:hp(x),prizes:['Electrode-GX','Dedenne-GX','Crobat V','Squawkabilly ex','Tapu Lele-GX'].includes(name(x))?2:name(x)==='Gengar & Mimikyu-GX'?3:1,toolsSafe:names(x.tools).every(n=>['U-Turn Board','Telescopic Sight','Forest Seal Stone'].includes(n))}:null;
 function realAttack(s,p,o){
  const n=name(p.active),energy=rows(p).flatMap(x=>names(x.energies)).filter(n=>/^(Basic )?Psychic Energy$/.test(n)).length;
  let attack,damage;
  if(n==='Shadow Rider Calyrex VMAX'){attack='Max Geist';damage=10+30*energy-30;}
  else if(n==="Lillie's Clefairy ex"){attack='Full Moon Rondo';damage=20+20*(rows(p).length+rows(o).length-2)-30;}
  else if(n==='Mimikyu'){attack='Ghost Eye';damage=70;}
  else if(n==='Girafarig'){attack='Mind Shock';damage=70;}
  return attack&&valid(s,new AttackAction(id,attack))?{attack,damage}:null;
 }
 function cut(p,o){return selectCoreCut(names(o.discard),rows(o).map(name),names(o.lostzone));}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='boss'&&!pending.selected&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)){
    const x=o.bench[pending.index];if(name(x)===pending.name&&q.validate([x],s)){pending.selected=true;audit.push({turn:s.turn,kind:'core-boss-target',name:pending.name});return new ResolvePromptAction(q.id,[x]);}
   }
   if(pending?.kind==='cut'&&q instanceof ChooseCardsPrompt&&q.cards===o.discard&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    pending=null;const plan=cut(p,o);if(plan){const selection=plan.indices.map(i=>q.cards.cards[i]);if(q.validate(selection,s)){audit.push({turn:s.turn,kind:'core-lost-result',names:plan.names,priority:plan.priority});return new ResolvePromptAction(q.id,selection);}}
   }
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=null;const c=q.cards.cards.find(c=>c.fullName==='Girafarig LOT'&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,kind:'core-fog-girafarig'});return new ResolvePromptAction(q.id,[c]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  // Detect actual visible combo, never use deck/rank oracle.
  const visible=[...rows(o).map(name),...names(o.discard),...names(o.lostzone)];
  if(!visible.some(n=>n==='Pikachu'||n==='Alolan Raichu')||!visible.some(n=>n==='Voltorb'||n==='Electrode-GX'||n==='Reversal Energy'))return old(s);
  if(pending?.kind==='boss'&&pending.selected){
   const attack=new AttackAction(id,pending.attack);pending=null;
   const a=emit(s,attack,'core-boss-conversion',{name:name(o.active)});if(a)return a;
  }
  pending=null;
  const a=old(s),typ=a?.constructor?.name;
  if(!['PassTurnAction','AttackAction'].includes(typ))return a;
  const attack=realAttack(s,p,o),prizes=p.getPrizeLeft();
  if(attack){
   const current=profile(o.active),ko=current&&current.toolsSafe&&current.hp>0&&attack.damage>=current.hp;
   if(ko&&(isCore(current.name)||current.prizes>=prizes)){
    const b=emit(s,new AttackAction(id,attack.attack),'core-active-ko',{name:current.name});if(b)return b;
   }
   const plan=chooseCoreKO(current,o.bench.map(profile),attack.damage,prizes);
   const boss=get(p,"Boss's Orders");
   if(plan&&boss>=0&&!tried.has('boss')&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards){
    tried.add('boss');const b=emit(s,new PlayCardAction(id,boss,target(-1)),'core-boss',{target:plan.name});if(b){pending={kind:'boss',...plan,attack:attack.attack,selected:false};return b;}
   }
   if(ko)return a;
  }
  const plan=cut(p,o);
  if(!plan||s.turn>12||typ==='AttackAction'&&!['Shadow Mist','Get Lost'].includes(a.name??a.attackName))return a;
  if(isGir(p.active)){
   const b=emit(s,new AttackAction(id,'Get Lost'),'core-lost',{priority:plan.priority});if(b){pending={kind:'cut'};return b;}
   const e=get(p,'Psychic Energy');
   if(e>=0&&p.energyPlayedTurn!==s.turn&&!tried.has('fund')){tried.add('fund');const b=emit(s,new PlayCardAction(id,e,target(0)),'core-lost-fund');if(b)return b;}
  }
  const stadium=StateUtils.getStadiumCard(s)?.name,free=names(p.active.tools).includes('Float Stone')||!cards(p.active.energies).length;
  const gir=p.bench.findIndex(isGir);
  if(gir>=0&&free&&!tried.has('pivot')&&(cards(p.bench[gir].energies).length||stadium==='Dimension Valley'||p.energyPlayedTurn!==s.turn&&get(p,'Psychic Energy')>=0)){
   tried.add('pivot');const b=emit(s,new RetreatAction(id,gir),'core-lost-pivot');if(b)return b;
  }
  // Acquire Girafarig only when the immediate attack is realistically payable
  // and a free pivot is available (native validation still required later).
  const empty=p.bench.findIndex(x=>!pc(x)),latias=rows(p).some(x=>name(x)==='Latias ex');
  const actualFree=names(p.active.tools).includes('Float Stone')||latias&&pc(p.active)?.stage===0;
  if(gir<0&&empty>=0&&actualFree&&(stadium==='Dimension Valley'||p.energyPlayedTurn!==s.turn&&get(p,'Psychic Energy')>=0)){
   const gi=get(p,'Girafarig'),fog=get(p,'Fog Crystal');
   if(gi>=0&&!tried.has('bench')){tried.add('bench');const b=emit(s,new PlayCardAction(id,gi,target(empty+1)),'core-lost-bench');if(b)return b;}
   if(gi<0&&fog>=0&&!tried.has('fog')&&!cards(p.discard).some(c=>c.name==='Girafarig')&&!cards(p.lostzone).some(c=>c.name==='Girafarig')){
    tried.add('fog');const b=emit(s,new PlayCardAction(id,fog,target(-1)),'core-lost-search');if(b){pending={kind:'fog'};return b;}
   }
  }
  return a;
 };
 return audit;
}
module.exports={selectCoreCut,chooseCoreKO,installRaichuCoreCut};
