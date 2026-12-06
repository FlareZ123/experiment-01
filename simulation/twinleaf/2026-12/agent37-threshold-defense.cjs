'use strict';
const path=require('node:path');
const WALL='Mimikyu PAL',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",P='Big Parasol',B='Fighting Fury Belt';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),tools=x=>cards(x?.tools),names=x=>x.map(c=>c.name);
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function publicBasicToolBonus({basic,tools=[],stadium='',disabled=false,opposingTools=[],active=true}){
 if(!basic||stadium==='Jamming Tower'||disabled||(active&&opposingTools.includes('Tool Jammer')))return {hp:0,damage:0};
 return tools.includes(B)?{hp:40,damage:10}:{hp:0,damage:0};
}
function thresholdRondo({bench,weakness=1,hp,reduction=0}){
 const base=Math.max(0,20*(1+bench)*weakness-reduction),boosted=Math.max(0,(20*(1+bench)+10)*weakness-reduction);
 return {base,boosted,crosses:base<hp&&boosted>=hp};
}
function installFuryBeltPaper(){
 const {FightingFuryBelt}=native('sets/07-x-and-y/set-breakpoint/fighting-fury-belt');
 const {DealDamageEffect}=native('game/store/effects/attack-effects');
 const {Stage}=native('game/store/card/card-types');
 const proto=FightingFuryBelt.prototype,old=proto.reduceEffect;
 proto.reduceEffect=function(store,state,effect){
  if(effect instanceof DealDamageEffect&&effect.source.tools.includes(this)&&pk(effect.source)?.stage!==Stage.BASIC)return state;
  return old.call(this,store,state,effect);
 };
 return ()=>{proto.reduceEffect=old};
}
function installThreshold(ai,seat,mode){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction,AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,TrainerType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const active=target(SlotType.ACTIVE),bench=i=>target(SlotType.BENCH,i);
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const blocked=(s,o)=>st(s)==='Jamming Tower'||s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)||tools(o.active).some(c=>c.name==='Tool Jammer');
 const dragon=o=>rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''));
 const threatened=o=>dragon(o)||rows(o).some(x=>full(x)===CLEF||(pk(x)?.attacks??[]).some(a=>/damage counters/i.test(a.text??'')&&/bench/i.test(a.text??'')));
 const wallLive=(s,o)=>st(s)!=='Silent Lab'&&!['Galarian Weezing','Klefki'].includes(pk(o.active)?.name)&&!s.players.flatMap(rows).some(x=>pk(x)?.powers?.some(q=>q.name==='Garbotoxin')&&tools(x).length)&&!rows(o).some(x=>pk(x)?.name==='Alolan Muk');
 const free=(s,p,o)=>!p.active?.specialConditions?.length&&p.retreatedTurn!==s.turn&&((pk(p.active)?.retreat?.length??99)===0||(!blocked(s,o)&&tools(p.active).some(c=>c.name==='Float Stone'))||(pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Galarian Weezing','Wobbuffet','Klefki','Iron Thorns ex'].includes(pk(o.active)?.name)&&rows(p).some(x=>full(x)==='Latias ex SSP')));
 const desired=(s,p,o,slot=p.active)=>{const n=full(slot);if(mode==='shield')return n===WALL?P:null;if(mode==='belt')return [WALL,CLEF,V].includes(n)?B:null;
  if(n===WALL&&dragon(o)&&rows(p).length>1&&cards(o.discard).some(c=>c.name==='Dragapult ex'))return P;
  return [WALL,CLEF,V].includes(n)?B:null};
 let turn=-1,tried=new Set();
 const emit=(s,a,key)=>{if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;audit.push({turn:s.turn,why:key});return a};
 const attach=(s,p,c,t,k)=>emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),k);
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(mode!=='belt'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
    const h=cards(q.cards),w=h.find(c=>c.fullName===WALL),v=h.filter(c=>c.fullName===V),clef=h.find(c=>c.fullName===CLEF);
    if(w&&(hand(p,P)||hand(p,'Arven'))&&(v.length||hand(p,'Fog Crystal')||hand(p,'Mysterious Treasure')||hand(p,'Arven'))){
     for(const chosen of [[w,...v.slice(0,2),...(clef?[clef]:[])],[w,...v.slice(0,1)],[w]])try{if(q.validate(chosen,s)){audit.push({turn:s.turn,why:'setup-shield-wall'});return new ResolvePromptAction(q.id,chosen)}}catch{}
    }
   }
   const a=old(s);
   if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND&&threatened(o)&&!blocked(s,o)&&!tools(p.active).length){
    const want=desired(s,p,o),chosen=a?.result??a?.data??a?.value;
    if(want&&!hand(p,want)&&Array.isArray(chosen)&&chosen.length===2){
     const isTool=c=>c?.trainerType===TrainerType.TOOL||['Float Stone','Stealthy Hood','Forest Seal Stone',P,B].includes(c?.name);
     const t=chosen.find(isTool),item=chosen.find(c=>!isTool(c)),tool=cards(q.cards).find(c=>c.name===want);
     if(item&&t&&t.name!=='Forest Seal Stone'&&tool&&t.name!==want)try{if(q.validate([item,tool],s)){audit.push({turn:s.turn,why:'arven-preserve-item-'+want});return new ResolvePromptAction(q.id,[item,tool])}}catch{}
    }
   }return a;
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set()}
  if(!threatened(o)||blocked(s,o))return old(s);
  const a=old(s),kind=a?.constructor.name,end=['AttackAction','PassTurnAction'].includes(kind),core=rows(p).some(x=>[V,MAX].includes(full(x)));
  const wi=p.bench.findIndex(x=>full(x)===WALL&&(!tools(x).length||tools(x).some(c=>[P,B].includes(c.name))));
  const pivot=mode!=='belt'&&dragon(o)&&core&&s.turn<=4&&full(p.active)!==WALL&&wi>=0&&wallLive(s,o)&&free(s,p,o);
  const safePivot=end&&(kind==='PassTurnAction'||a?.name==='Shadow Mist'&&rows(o).some(x=>/^Regidrago V/.test(pk(x)?.name??'')&&cards(x.energies).length>0));
  if(pivot&&safePivot&&(tools(p.bench[wi]).length||hand(p,P))){
   const next=emit(s,new RetreatAction(id,wi),'early-free-wall-pivot');if(next)return next;
  }
  const want=desired(s,p,o),held=want&&hand(p,want),generic=kind==='PlayCardAction'&&[P,B].includes(cards(p.hand)[a.handIndex]?.name);
  if(generic&&pivot&&hand(p,P)&&!tools(p.bench[wi]).length){
   const next=attach(s,p,hand(p,P),bench(wi),'reserve-parasol-on-pivot-wall');if(next)return next;
  }
  if(held&&!tools(p.active).length&&pk(p.active)&&(end||generic)){
   const next=attach(s,p,held,active,'attach-active-'+want);if(next)return next;
  }
  // Recover a paid Rondo attack only when incumbent passes and the public
  // threshold is crossed. Never assume a blocked or hidden Fairy Zone.
  if(kind==='PassTurnAction'&&full(p.active)===CLEF&&tools(p.active).some(c=>c.name===B)&&dragon(o)&&/^Regidrago V/.test(pk(o.active)?.name??'')&&!tools(o.active).some(c=>c.name==='Stealthy Hood')&&!['Silent Lab','Path to the Peak'].includes(st(s))&&wallLive(s,o)){
   const hp=(pk(o.active)?.hp??0)+(o.active.hpBonus??0)-(o.active.damage??0);
   const t=thresholdRondo({bench:p.bench.filter(pk).length+o.bench.filter(pk).length,weakness:2,hp});
   if(t.crosses){const next=emit(s,new AttackAction(id,'Full Moon Rondo'),'rondo-belt-threshold');if(next)return next}
  }
  return a;
 };
 return audit;
}
function observeThreshold(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const {StateUtils}=native('game/store/state-utils'),{Stage}=native('game/store/card/card-types');
 const stadium=StateUtils.getStadiumCard(s)?.name??'',disabled=s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0),opposingTools=names(tools(o.active));
 const x={active:full(p.active),parasol:!disabled&&stadium!=='Jamming Tower'&&!opposingTools.includes('Tool Jammer')&&names(tools(p.active)).includes(P),belt:publicBasicToolBonus({basic:pk(p.active)?.stage===Stage.BASIC,tools:names(tools(p.active)),stadium,disabled,opposingTools}).hp>0,turn:s.turn,activeSeat:s.activePlayer};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={publicBasicToolBonus,thresholdRondo,installFuryBeltPaper,installThreshold,observeThreshold};
