'use strict';
// A single-prize Darkness attacker and a shared weakness tool. Only
// actor hand, public board and authorized owner search/discard prompts.
// Explicit printed-damage estimates are hypotheses; real native settlement
// is the oracle, including Fairy Zone / Glasses interaction.
const path=require('node:path');
const CLEF="Lillie's Clefairy ex JTG",HOOPA='Hoopa UNM',GLASSES='Supereffective Glasses';
const DRAGO=/^Regidrago V(?:STAR)?$/,SHADOW=/^Shadow Rider Calyrex V(?:MAX)?$/;
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const {toolCards}=require('./agent48-control-mobility.cjs');
const {arvenPair}=require('./agent48-connector-conversion-v16.cjs');
const rows=p=>[p.active,...p.bench].filter(pk);
function estimate({attacker,benchCount,abilityCount,target,remaining,glass=false,fairy=false}){
 if(remaining<=0)return null;
 let base=0,mult=1,attack='';
 if(attacker===CLEF&&DRAGO.test(target)&&fairy){base=20+20*benchCount;mult=glass?3:2;attack='Full Moon Rondo';}
 else if(attacker===HOOPA&&(SHADOW.test(target)||target==='Mew VMAX'||target==='Mew V'||target==='Mimikyu')){
  base=10+20*abilityCount;mult=target==='Mimikyu'?1:glass?3:2;attack='Evil Admonition';
 }else return null;
 return {attack,base,mult,damage:base*mult,lethal:base*mult>=remaining};
}
// Conservative actual attack effects on the defender. Unknown prevention
// predicates are treated as blocked, not asserted to be lethal. Reduction
// is applied after weakness. This helper is independent of native objects.
function applyDefense(raw,{prevented=false,reduction=0,noWeakness=false}={},remaining){
 if(!raw||!(remaining>0))return null;
 const mult=noWeakness?1:raw.mult;
 const damage=prevented?0:Math.max(0,raw.base*mult-Math.max(0,reduction||0));
 return {...raw,mult,damage,lethal:damage>=remaining,prevented:!!prevented,reduction:Math.max(0,reduction||0)};
}
function chooseDamage(bare,boosted,canAttach){
 if(bare?.lethal)return {estimate:bare,needsGlass:false};
 if(boosted?.lethal&&canAttach)return {estimate:boosted,needsGlass:true};
 return null;
}
function safeQuickCost(hand){
 const names=hand.map(c=>c.name);
 for(const n of ['Float Stone','Stealthy Hood','Mysterious Treasure','Fog Crystal',"Lillie's Determination",'Psychic Energy']){
  if(names.filter(x=>x===n).length>=2)return hand.find(c=>c.name===n);
 }
 return null;
}
function installWeaknessKit(ai,seat,{hoopa=false,defended=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {TrainerType,Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const own=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const lock=(s,p,o)=>['Path to the Peak','Silent Lab','Jamming Tower'].includes(st(s))||['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(y).length>0));
 const safeTools=x=>toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Stealthy Hood','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses'].includes(c.name));
 const need=(s,x)=>full(x)===HOOPA?1+(st(s).startsWith('Wondrous Labyrinth')?1:0):Math.max(1,2-(st(s)==='Dimension Valley'?1:0)+(st(s).startsWith('Wondrous Labyrinth')?1:0));
 const context=(s,p,o,target=o.active)=>({benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length,
  abilityCount:rows(o).filter(x=>pk(x)?.powers?.length>0).length,
  target:pk(target)?.name,remaining:(pk(target)?.hp??Infinity)+(defended?Math.max(0,target?.hpBonus??0):0)-(target?.damage??0),
  fairy:rows(p).some(x=>full(x)===CLEF)});
 function defense(x,attacker){
  if(!defended)return {};
  const prevent=x?.preventDamageNextTurn;
  // Empty/unknown filter means possible blanket protection. Explicit stage
  // filter can be ignored only when it is the entire filter and differs.
  const prevented=!!prevent&&!(Object.keys(prevent).length===1&&'sourceStage'in prevent&&prevent.sourceStage!==pk(attacker)?.stage);
  return {prevented,reduction:Math.max(0,Number(x?.damageReductionNextTurn)||0),
   noWeakness:!!x?.noWeaknessNextTurn||(full(attacker)===CLEF&&toolCards(x).some(c=>c.name==='Stealthy Hood'))};
 }
 function projected(s,p,o,r,assumeGlass=false,target=o.active,ignoreDefense=false){
  if(lock(s,p,o)||!safeTools(target)||s.turn<=1)return null;
  const n=full(r.x),x=context(s,p,o,target);
  const attached=toolCards(r.x).some(c=>c.name===GLASSES);
  const canAttach=!toolCards(r.x).length&&(!!hand(p,GLASSES)||assumeGlass);
  const rawBare=estimate({...x,attacker:n,glass:attached});
  const rawBoosted=estimate({...x,attacker:n,glass:attached||canAttach});
  const d=ignoreDefense?{}:defense(target,r.x);
  const bare=defended?applyDefense(rawBare,d,x.remaining):rawBare;
  const boosted=defended?applyDefense(rawBoosted,d,x.remaining):rawBoosted;
  const selection=defended?chooseDamage(bare,boosted,canAttach):boosted?.lethal?{estimate:boosted,needsGlass:!bare?.lethal&&canAttach}:null;
  if(!selection)return null;
  const missing=Math.max(0,need(s,r.x)-energy(r.x));
  if(missing>1||missing&&(!manual(s,p)||(!hand(p,'Psychic Energy')&&!hand(p,'Fog Crystal')&&!assumeGlass)))return null;
  if(!r.active&&(p.retreatedTurn===s.turn||!valid(s,new RetreatAction(id,r.t.index))))return null;
  return {...r,missing,...selection};
 }
 // An actual active knockout via another own attacker should take priority
 // over an unpowered bench tech. This is intentionally conservative.
 function plan(s,p,o,assumeGlass=false){
  const rs=own(p).map(r=>projected(s,p,o,r,assumeGlass)).filter(Boolean);
  return rs.sort((a,b)=>Number(b.active)-Number(a.active)||a.missing-b.missing||Number(a.needsGlass)-Number(b.needsGlass)||Number(full(b.x)===HOOPA)-Number(full(a.x)===HOOPA))[0]??null;
 }
 function hoopaOpportunity(s,p,o,assumeGlass=false){
  if(!hoopa||s.turn<=1||lock(s,p,o)||!safeTools(o.active)||free(s,p)<0||
    rows(p).some(x=>full(x)===HOOPA)||!manual(s,p)||!rows(p).some(x=>/^Shadow Rider Calyrex V/.test(pk(x)?.name??'')))return false;
  const freeRetreat=(pk(p.active)?.retreat?.length??99)===0||toolCards(p.active).some(c=>c.name==='Float Stone')||
   (pk(p.active)?.stage===Stage.BASIC&&rows(p).some(x=>full(x)==='Latias ex SSP'))||
   energy(p.active)>=(pk(p.active)?.retreat?.length??99);
  if(!freeRetreat||p.retreatedTurn===s.turn||(!hand(p,'Psychic Energy')&&!hand(p,'Fog Crystal')&&!assumeGlass))return false;
  return !!estimate({...context(s,p,o),attacker:HOOPA,glass:!!hand(p,GLASSES)||assumeGlass})?.lethal;
 }
 let turn=-1,source=null,pending=null,failed=new Set(),gustUsed=false;
 function resolve(s,p,o,q){
  if(pending?.kind==='defense-boss'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)){
   const k=pending;pending=null;const x=o.bench[k.index];
   if(full(x)===k.name&&q.validate([x],s)){audit.push({turn:s.turn,why:'weakness-defense-boss-target',name:k.name,index:k.index});return new ResolvePromptAction(q.id,[x]);}
  }
  if(pending?.kind==='defense-vs'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   pending=null;const c=cards(q.cards).find(x=>x.name==="Boss's Orders"&&q.validate([x],s));
   if(c){audit.push({turn:s.turn,why:'weakness-defense-vs-boss'});return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending?.kind==='quick'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const c=pending.cost;if(cards(q.cards).includes(c)&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);
  }
  if(pending&&['quick','fog'].includes(pending.kind)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const k=pending;pending=null;const c=cards(q.cards).find(c=>(c.fullName===k.wanted||c.name===k.wanted)&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'weakness-search-result',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   failed.add(k.kind);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(source==='Arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND&&!hand(p,GLASSES)){
   const r=plan(s,p,o,true),opportunity=hoopaOpportunity(s,p,o,true);
   if(r?.needsGlass||opportunity){
    const xs=cards(q.cards),items=xs.filter(c=>c.trainerType===TrainerType.ITEM),tools=xs.filter(c=>c.trainerType===TrainerType.TOOL);
    const wants=opportunity&&!hand(p,HOOPA)&&!hand(p,'Quick Ball')?['Quick Ball','Fog Crystal','Prime Catcher']:r?.missing&&!hand(p,'Psychic Energy')?['Fog Crystal','Night Stretcher','Prime Catcher']:['Fog Crystal','Prime Catcher','Mysterious Treasure','Night Stretcher'];
    const pair=arvenPair({items,tools,validate:a=>q.validate(a,s),itemNames:wants,toolNames:[GLASSES]});
    if(pair?.some(c=>c.name===GLASSES)){audit.push({turn:s.turn,why:'weakness-arven',selected:pair.map(c=>c.fullName)});return new ResolvePromptAction(q.id,pair);}
   }
  }
 }
 // A protected Active does not protect its Bench. If the present Basic
 // would have a KO without the attack effect, try an attainable alternate
 // two/three-prize target using Boss (or known discarded Boss via VS).
 function defenseGust(s,p,o){
  if(!defended||gustUsed||p.supporterTurn>=s.turn||p.cannotPlaySupporterCards)return;
  const r=own(p).find(x=>x.active&&[CLEF,HOOPA].includes(full(x.x)));
  if(!r)return;
  const d=defense(o.active,r.x);
  if(!d.prevented&&!d.reduction&&!d.noWeakness)return;
  const raw=projected(s,p,o,r,false,o.active,true);
  if(!raw||projected(s,p,o,r))return;
  const targets=o.bench.map((x,index)=>({x,index,q:projected(s,p,o,r,false,x)})).filter(t=>t.q&&(!t.q.missing||hand(p,'Psychic Energy')));
  targets.sort((a,b)=>Number(/VMAX$/.test(pk(b.x)?.name??''))-Number(/VMAX$/.test(pk(a.x)?.name??''))||energy(b.x)-energy(a.x)||a.index-b.index);
  const t=targets[0];if(!t)return;
  const a=play(s,p,"Boss's Orders",'weakness-defense-boss');
  if(a){pending={kind:'defense-boss',index:t.index,name:full(t.x)};gustUsed=true;return a;}
  if(!failed.has('defense-vs')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==="Boss's Orders")){
   const b=play(s,p,'VS Seeker','weakness-defense-vs');if(b){pending={kind:'defense-vs'};failed.add('defense-vs');return b;}
  }
 }
 function root(s,p,o){
  const r=plan(s,p,o);
  if(r){
   if(r.needsGlass){const a=play(s,p,GLASSES,'weakness-tool',r.t);if(a)return a;}
   if(r.missing){
    const a=play(s,p,'Psychic Energy','weakness-manual',r.t);if(a)return a;
    if(!failed.has('fog')&&!p.cannotPlayItemCards){const b=play(s,p,'Fog Crystal','weakness-fog');if(b){pending={kind:'fog',wanted:'Psychic Energy'};return b;}}
   }
   if(!r.missing&&!r.needsGlass){
    if(r.active){const a=emit(s,new AttackAction(id,r.estimate.attack),'weakness-attack',{attacker:full(r.x),target:pk(o.active)?.name,...r.estimate});if(a)return a;}
    else{const a=emit(s,new RetreatAction(id,r.t.index),'weakness-pivot',{attacker:full(r.x),target:pk(o.active)?.name,...r.estimate});if(a)return a;}
   }
  }
  const gust=defenseGust(s,p,o);if(gust)return gust;
  if(hoopaOpportunity(s,p,o)){
   const a=play(s,p,HOOPA,'weakness-hoopa-deploy',tgt(SlotType.BENCH,free(s,p)));if(a)return a;
   const cost=safeQuickCost(cards(p.hand));
   if(cost&&!failed.has('quick')&&!p.cannotPlayItemCards){const b=play(s,p,'Quick Ball','weakness-quick');if(b){pending={kind:'quick',wanted:HOOPA,cost};return b;}}
  }
 }
 // Never spend the one Glasses on a random non-converting attacker.
 for(const tactic of ai.tactics??[]){
  if(tactic.constructor.name==='AttachToolTactic'){
   const use=tactic.useTactic.bind(tactic);
   tactic.useTactic=function(s,p){const a=use(s,p);if(a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name===GLASSES)return;return a;};
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;source=null;pending=null;failed=new Set();gustUsed=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  source=null;if(pending){failed.add(pending.kind);pending=null;}
  const a=root(s,p,o)||old(s);
  if(a?.constructor.name==='PlayCardAction')source=cards(p.hand)[a.handIndex]?.name??null;
  return a;
 };
 return audit;
}
module.exports={estimate,applyDefense,chooseDamage,safeQuickCost,installWeaknessKit};
