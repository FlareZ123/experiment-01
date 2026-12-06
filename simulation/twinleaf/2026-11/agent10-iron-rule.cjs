'use strict';
const path=require('node:path');
const COB='Cobalion-GX TEU',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",RULE='Iron Rule-GX';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function earlyPlan({turn,usedGX,visibleDrago,host,continuation,availableFuel,pivot,cobalionRoute,action}){
 return turn===2&&!usedGX&&visibleDrago&&host&&continuation&&availableFuel&&pivot&&cobalionRoute&&['pass','shadow-mist','iron-rule','manual','nest','retreat'].includes(action);
}
function pickSearch(q,wanted,validate){
 const c=cards(q.cards).find(c=>(c.fullName===wanted||c.name===wanted)&&validate([c]));return c?[c]:null;
}
function exitCost(name,stadium){
 return Math.max(1,(name===MAX?3:name===CLEF?2:Infinity)-(stadium==='Dimension Valley'?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0));
}
function installIronRule(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state'),{GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils'),{Stage}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const own=p=>[{x:p.active,t:target(SlotType.ACTIVE),active:true,index:-1},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i),active:false,index:i}))].filter(r=>pk(r.x));
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 const visibleDrago=o=>rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''));
 const toolSuppressed=(s,p)=>st(s)==='Jamming Tower'||p.stadiumAndToolHaveNoEffectTurnsRemaining>0;
 function freePivotHint(s,p,o){
  if(p.retreatedTurn===s.turn||p.active.specialConditions?.length)return false;
  if((pk(p.active)?.retreat?.length??99)===0)return true;
  if(!toolSuppressed(s,p)&&toolCards(p.active).some(c=>c.name==='Float Stone'))return true;
  return pk(p.active)?.stage===Stage.BASIC&&rows(p).some(x=>full(x)==='Latias ex SSP')&&
    !['Silent Lab','Path to the Peak'].includes(st(s))&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pk(o.active)?.name)&&
    ![...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>['Power of Alchemy','Garbotoxin'].includes(q.name)));
 }
 let turn=-1,pending=null,missed=new Set(),didRule=false;
 const nameOf=a=>a?.name??a?.attackName;
 const actionKind=(a,p)=>a instanceof PassTurnAction?'pass':a instanceof AttackAction?
  nameOf(a)==='Shadow Mist'?'shadow-mist':nameOf(a)===RULE?'iron-rule':'other-attack':
  a instanceof RetreatAction?'retreat':a instanceof PlayCardAction?
  cards(p.hand)[a.handIndex]?.name==='Psychic Energy'?'manual':cards(p.hand)[a.handIndex]?.name==='Nest Ball'?'nest':'other':'other';
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;missed=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&(pending==='nest'&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH||pending==='fog'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND)){
    const k=pending;pending=null;const a=pickSearch(q,k==='nest'?COB:'Psychic Energy',a=>validate(q,a,s));
    if(a){audit.push({turn:s.turn,why:'iron-rule-'+k+'-selected'});return new ResolvePromptAction(q.id,a);}
    missed.add(k);return old(s);
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){missed.add(pending);pending=null;}
  const a=old(s),kind=actionKind(a,p),loc=own(p),existing=loc.find(r=>full(r.x)===COB);
  if(didRule&&p.usedGX&&full(p.active)===COB&&s.turn>=4&&['pass','manual','retreat'].includes(kind)){
   const rs=loc.filter(r=>!r.active&&[MAX,CLEF].includes(full(r.x))).map(r=>({...r,missing:Math.max(0,exitCost(full(r.x),st(s))-energy(r.x))})).sort((a,b)=>a.missing-b.missing||a.index-b.index);
   for(const r of rs){
    const retreat=new RetreatAction(id,r.index);if(p.retreatedTurn===s.turn||!valid(s,retreat))continue;
    if(r.missing===0){const b=emit(s,retreat,'iron-rule-exit',{target:full(r.x)});if(b)return b;}
    if(r.missing===1&&manual(s,p)){const b=play(s,p,hand(p,'Psychic Energy'),r.t,'iron-rule-exit-fund');if(b)return b;}
   }
  }
  const host=loc.some(r=>[V,MAX].includes(full(r.x)));
  const continuation=!!hand(p,MAX)||!!hand(p,'Mysterious Treasure')||!!hand(p,"Lillie's Determination")||!!hand(p,'Iono')||!!hand(p,'Tapu Lele-GX');
  const fuel=(existing&&energy(existing.x)>0)||manual(s,p)&&(!!hand(p,'Psychic Energy')||!p.cannotPlayItemCards&&!!hand(p,'Fog Crystal')&&!missed.has('fog'));
  const pivot=!!existing?.active||freePivotHint(s,p,o)||(!toolSuppressed(s,p)&&p.retreatedTurn!==s.turn&&!p.active.specialConditions?.length&&!toolCards(p.active).length&&!!hand(p,'Float Stone'));
  const route=!!existing||free(s,p)>=0&&(!!hand(p,COB)||!p.cannotPlayItemCards&&!!hand(p,'Nest Ball')&&!missed.has('nest'));
  if(!earlyPlan({turn:s.turn,usedGX:p.usedGX,visibleDrago:visibleDrago(o),host,continuation,availableFuel:fuel,pivot,cobalionRoute:route,action:kind}))return a;
  if(!existing){
   const b=play(s,p,hand(p,COB),target(SlotType.BENCH,free(s,p)),'iron-rule-deploy');if(b)return b;
   if(!missed.has('nest')&&!p.cannotPlayItemCards){
    if(kind==='nest'){pending='nest';audit.push({turn:s.turn,why:'iron-rule-steer-nest'});return a;}
    const b=play(s,p,hand(p,'Nest Ball'),board,'iron-rule-nest');if(b){pending='nest';return b;}
   }
   return a;
  }
  if(!existing.active&&!freePivotHint(s,p,o)){
   if(!toolSuppressed(s,p)&&!toolCards(p.active).length){const b=play(s,p,hand(p,'Float Stone'),target(SlotType.ACTIVE),'iron-rule-mobility');if(b)return b;}
   return a;
  }
  if(!energy(existing.x)&&manual(s,p)){
   const b=play(s,p,hand(p,'Psychic Energy'),existing.t,'iron-rule-fund');if(b)return b;
   if(!missed.has('fog')&&!p.cannotPlayItemCards){
    const b=play(s,p,hand(p,'Fog Crystal'),board,'iron-rule-fog');if(b){pending='fog';return b;}
   }
  }
  if(!energy(existing.x))return a;
  if(!existing.active){
   const b=emit(s,new RetreatAction(id,existing.index),'iron-rule-pivot');if(b)return b;
  }else if(['pass','shadow-mist','iron-rule'].includes(kind)){
   const b=emit(s,new AttackAction(id,RULE),'iron-rule-attack');if(b){didRule=true;return b;}
  }
  return a;
 };
 return audit;
}
function installAttackLockGuard(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {AttackAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 ai.decodeNextAction=function(s){
  const a=old(s),p=s.players.find(x=>x.id===id);
  if(s.phase===GamePhase.PLAYER_TURN&&s.players[s.activePlayer]?.id===id&&!s.prompts.some(x=>x.result===undefined)&&p?.cannotAttackTurnsRemaining>0&&a instanceof AttackAction)return new PassTurnAction(id);
  return a;
 };
}
module.exports={earlyPlan,pickSearch,exitCost,installIronRule,installAttackLockGuard,COB,RULE};
