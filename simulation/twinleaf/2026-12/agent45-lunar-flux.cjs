'use strict';
// Counterplay overlay for the one-Prize Lunar architecture. All decisions
// from public board/own hand and native authorized prompt views.
const path=require('node:path');
const {installLunar,damage}=require('./agent45-lunar-pilot.cjs');
const L='Lunatone',S='Solrock',W='Mimikyu',C="Lillie's Clefairy ex",E='Psychic Energy',R='Pokémon Ranger',T='Latias ex';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
const nE=x=>cards(x?.energies).filter(c=>c.name===E).length;
const allThorns=o=>name(o.active)==='Iron Thorns ex'&&o.bench.filter(pk).every(x=>name(x)==='Iron Thorns ex');
function need(n,st){const cost=n===L?3:2;return Math.max(1,cost-Number(st==='Dimension Valley')+Number(st.startsWith('Wondrous Labyrinth')));}
function allowRanger({raw,hp,preventBasic,reduction,funded}){return funded&&raw>=hp&&hp>0&&(preventBasic||raw-Math.max(0,reduction)<hp);}
function installLunarV2(ai,seat){
 const baseAudit=installLunar(ai,seat,{trolley:false,v2:true});
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction,AttackAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {MoveEnergyPrompt}=native('game/store/prompts/move-energy-prompt');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {StateUtils}=native('game/store/state-utils');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,CardType}=native('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const active=target(SlotType.ACTIVE),table={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rs=p=>[{x:p.active,t:active,active:true},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const held=(p,n)=>cards(p.hand).find(c=>c.name===n||n===R&&/Pok[eé]mon Ranger/.test(c.name));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false;}};
 const emit=(s,a,why)=>{if(valid(s,a)){baseAudit.push({turn:s.turn,why:'flux-'+why});return a;}};
 const free=(s,p)=>p.bench.findIndex((x,i)=>!pk(x)&&cards(x).length===0&&i<(st(s)==='Sky Field'?8:5));
 const canAttach=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 let pending=null,turn=-1,spent=new Set();
 function play(s,p,n,why,t=table,k=null){
  const c=held(p,n);if(!c||spent.has(c))return;
  const a=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why);
  if(a){spent.add(c);pending=k;return a;}
 }
 const moon=p=>rs(p).filter(r=>name(r.x)===L).sort((a,b)=>nE(b.x)-nE(a.x)||Number(b.active)-Number(a.active))[0];
 const wall=p=>rs(p).filter(r=>name(r.x)===W).sort((a,b)=>Number(b.active)-Number(a.active)||nE(b.x)-nE(a.x))[0];
 function fairy(s,p,o){return pk(o.active)?.cardType?.includes(CardType.DRAGON)&&rs(p).some(r=>name(r.x)===C&&!r.x.noAbilities)&&!o.active.noWeaknessNextTurn&&!tools(o.active).some(c=>c.name==='Stealthy Hood')&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active))&&!rs(p).concat(rs(o)).some(r=>pk(r.x)?.powers?.some(a=>a.name==='Power of Alchemy'||a.name==='Garbotoxin'&&tools(r.x).length));}
 function rangerWindow(s,p,o){const x=p.active;if(name(x)!==L)return false;const prevent=o.active.preventDamageNextTurn,preventBasic=!!prevent&&prevent.sourceStage===Stage.BASIC&&Object.keys(prevent).every(k=>k==='sourceStage'),raw=damage(nE(x),{fairy:fairy(s,p,o),glasses:st(s)!=='Jamming Tower'&&tools(x).some(c=>c.name==='Supereffective Glasses')}),hp=(pk(o.active)?.hp??Infinity)+(Number(o.active.hpBonus)||0)-(Number(o.active.damage)||0);return allowRanger({raw,hp,preventBasic,reduction:o.active.damageReductionNextTurnFilter?0:Number(o.active.damageReductionNextTurn)||0,funded:nE(x)>=need(L,st(s))});}
 function resolve(s,p,o,q){
  if(!pending)return;
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&pending.kind==='patch'){
   const r=pending.target;
   for(const c of cards(q.cardList).filter(c=>c.name===E)){const v=[{to:r,card:c}];if(q.validate(v,s))return new ResolvePromptAction(q.id,v);}
  }
  if(q instanceof MoveEnergyPrompt&&pending.kind==='switch-energy'){
   for(const r of rs(p).filter(r=>r.x!==p.active&&nE(r.x)>0))for(const c of cards(r.x.energies).filter(c=>c.name===E)){const v=[{from:r.t,to:active,card:c}];if(q.validate(v,s))return new ResolvePromptAction(q.id,v);}
  }
  if(q instanceof ChoosePokemonPrompt){
   if(q.playerType===PlayerType.BOTTOM_PLAYER&&pending.kind==='penny'){
    const x=p.bench[pending.index];if(x&&q.validate([x],s))return new ResolvePromptAction(q.id,[x]);
   }
   if(q.playerType===PlayerType.BOTTOM_PLAYER&&pending.kind==='pivot'){
    const x=p.bench[pending.index];if(x&&q.validate([x],s))return new ResolvePromptAction(q.id,[x]);
   }
   if(q.playerType===PlayerType.BOTTOM_PLAYER&&pending.kind==='patch'){
    const x=p.bench[pending.target.index];if(x&&q.validate([x],s))return new ResolvePromptAction(q.id,[x]);
   }
  }
  if(!(q instanceof ChooseCardsPrompt))return;
  if(q.cards===p.deck&&pending.kind==='arven-exit'&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const order=['Switch Cart','Wondrous Patch','Level Ball','Fog Crystal','Prime Catcher'];const tool=cards(q.cards).find(c=>c.name==='Float Stone');
   for(const n of order){const c=cards(q.cards).find(c=>c.name===n);if(c&&tool&&q.validate([c,tool],s))return new ResolvePromptAction(q.id,[c,tool]);if(c&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);}
   if(tool&&q.validate([tool],s))return new ResolvePromptAction(q.id,[tool]);
  }
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending.kind==='search-wall'){
   const hs=cards(q.cards).slice().sort((a,b)=>discard(b)-discard(a));const sel=hs.slice(0,q.options.min);if(q.validate(sel,s))return new ResolvePromptAction(q.id,sel);
   function discard(c){return c.name===W?-100:c.name===E?50:['Solrock','Lunatone','Lillie\'s Clefairy ex','Latias ex'].includes(c.name)?100:20;}
  }
  if(q.cards===p.deck&&pending.kind==='search-wall'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND||q.cards===p.discard&&['search-wall','search-energy','vs-ranger','vs-penny'].includes(pending.kind)||q.cards===p.deck&&pending.kind==='search-energy'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const wanted=pending.kind==='search-wall'?W:pending.kind==='vs-ranger'?R:pending.kind==='vs-penny'?'Penny':E;
   const c=cards(q.cards).find(c=>(c.name===wanted||wanted===R&&/Pok[eé]mon Ranger/.test(c.name))&&q.validate([c],s));
   if(c)return new ResolvePromptAction(q.id,[c]);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(q.cards===p.deck&&pending.kind==='trolley-wall'&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
   const c=cards(q.cards).find(c=>c.name===W&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(q.cards===p.discard&&pending.kind==='patch'){const c=cards(q.cards).find(c=>c.name===E&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);}
 }
 function pivot(s,p,r){
  if(!r||r.active||p.retreatedTurn===s.turn)return;
  let a=emit(s,new RetreatAction(id,r.t.index),'retreat');if(a)return a;
  if(!tools(p.active).length){a=play(s,p,'Float Stone','exit-tool',active);if(a)return a;}
  if(!p.cannotPlayItemCards){a=play(s,p,'Switch Cart','switch-cart',table,{kind:'pivot',index:r.t.index});if(a)return a;}
  const cost=pk(p.active)?.retreat?.length??99;
  // A single attached Psychic can pay a one-Energy retreat and subsequently
  // become a Sun Energy discard resource. No assumed hidden hit.
  if(cost===1&&cards(p.active.energies).length===0&&canAttach(s,p)&&held(p,E)){
   a=play(s,p,E,'retreat-fuel',active);if(a)return a;
  }
  if(canSupport(s,p)&&!p.cannotPlayItemCards&&held(p,'Arven')&&!held(p,'Float Stone')&&!held(p,'Switch Cart')){
   a=play(s,p,'Arven','exit-arven',table,{kind:'arven-exit'});if(a)return a;
  }
 }
 function wallRoot(s,p,o){
  const w=wall(p),slot=free(s,p),stad=st(s),canAtk=s.turn>1;
  if(!w&&slot>=0){
   let a=play(s,p,W,'wall-deploy',target(SlotType.BENCH,slot));if(a)return a;
   if(!p.cannotPlayItemCards){for(const n of ['Rescue Carrier','Night Stretcher','Level Ball','Fog Crystal','Ultra Ball']){if(['Rescue Carrier','Night Stretcher'].includes(n)&&!cards(p.discard).some(c=>c.name===W))continue;a=play(s,p,n,'wall-search',table,{kind:'search-wall'});if(a)return a;}}
   return;
  }
  if(!w)return;
  if(!w.active){const a=pivot(s,p,w);if(a)return a;}
  if(stad!=='Dimension Valley'&&held(p,'Dimension Valley')&&(nE(w.x)>0||canAttach(s,p))){const a=play(s,p,'Dimension Valley','wall-valley');if(a)return a;}
  if(!w.active&&nE(w.x)<need(W,stad)&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name===E)){const a=play(s,p,'Wondrous Patch','wall-patch',table,{kind:'patch',target:w.t});if(a)return a;}
  if(nE(w.x)<need(W,stad)&&canAttach(s,p)){
   let a=play(s,p,E,'wall-manual',w.t);if(a)return a;
   if(!p.cannotPlayItemCards){a=play(s,p,'Fog Crystal','wall-energy-search',table,{kind:'search-energy'});if(a)return a;if(cards(p.discard).some(c=>c.name===E)){a=play(s,p,'Night Stretcher','wall-energy-recovery',table,{kind:'search-energy'});if(a)return a;}}
  }
  if(!w.active)return;
  // Remove vulnerable bench liabilities before spending the attack. Keep
  // another Safeguard wall if one is already present; never add a donor
  // merely to satisfy generic bench heuristics.
  if(canSupport(s,p)){
   const r=rs(p).filter(r=>!r.active&&name(r.x)!==W).sort((a,b)=>Number([C,T,'Tapu Lele-GX'].includes(name(b.x)))-Number([C,T,'Tapu Lele-GX'].includes(name(a.x)))||nE(a.x)-nE(b.x))[0];
   if(r){let a=play(s,p,'Penny','wall-remove-liability',table,{kind:'penny',index:r.t.index});if(a)return a;if(!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==='Penny')){a=play(s,p,'VS Seeker','wall-recover-penny',table,{kind:'vs-penny'});if(a)return a;}}
  }
  if(canAtk&&nE(w.x)<need(W,stad)&&!p.cannotPlayItemCards&&rs(p).some(r=>!r.active&&nE(r.x)>0)){const a=play(s,p,'Energy Switch','wall-switch-energy',table,{kind:'switch-energy'});if(a)return a;}
  if(canAtk&&nE(w.x)>=need(W,stad)){const a=emit(s,new AttackAction(id,'Ghost Eye'),'wall-clock');if(a)return a;}
  if(canSupport(s,p)&&cards(p.deck).length>9&&cards(p.hand).length<=5){for(const n of ["Lillie's Determination",'Iono']){const a=play(s,p,n,'wall-draw');if(a)return a;}}
  const a=emit(s,new PassTurnAction(id),'wall-retain');if(a)return a;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;spent=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  if(allThorns(o)){const a=wallRoot(s,p,o);if(a)return a;}
  const m=moon(p),stad=st(s);
  if(m&&!m.active&&nE(m.x)>=need(L,stad)){const a=pivot(s,p,m);if(a)return a;}
  if(m&&!m.active&&nE(m.x)<need(L,stad)&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name===E)){
   const a=play(s,p,'Wondrous Patch','patch-moon',table,{kind:'patch',target:m.t});if(a)return a;
  }
  if(m&&!m.active&&name(p.active)!==W&&canAttach(s,p)&&pk(p.active)?.retreat?.length===1&&!cards(p.active.energies).length&&rs(p).some(r=>name(r.x)===S)&&nE(m.x)>0){const a=pivot(s,p,m);if(a)return a;}
  if(canSupport(s,p)&&rangerWindow(s,p,o)){let a=play(s,p,R,'ranger');if(a)return a;if(!p.cannotPlayItemCards&&cards(p.discard).some(c=>/Pok[eé]mon Ranger/.test(c.name))){a=play(s,p,'VS Seeker','ranger-recovery',table,{kind:'vs-ranger'});if(a)return a;}}
  return old(s);
 };
 return baseAudit;
}
module.exports={installLunarV2,need,allowRanger,allThorns};
