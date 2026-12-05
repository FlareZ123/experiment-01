'use strict';
// A conservative one-turn terminal bundle, on the unchanged LabLean 60.
// Only own hand/discard and public boards; actual native validation for each
// action and prompt. No deck identities or inferred opponent hand.
const path=require('node:path');
const MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const BOSS="Boss's Orders",GUZMA='Guzma',PRIME='Prime Catcher';
const allowed=new Map([
 ['Regidrago V',2],['Regidrago VSTAR',2],['Shadow Rider Calyrex V',2],['Shadow Rider Calyrex VMAX',3],
 ["Lillie's Clefairy ex",2],['Tapu Lele-GX',2],['Dedenne-GX',2],['Crobat V',2],['Latias ex',2],
 ['Fezandipiti ex',2],['Genesect V',2],['Mew V',2],['Mew VMAX',3],
 ['Trevenant & Dusknoir-GX',3],['Girafarig',1],['Marshadow',1],['Radiant Eternatus',1],['Wobbuffet',1]
]);
const safeStadium=new Set(['','Sky Field','Dimension Valley','Silent Lab','Path to the Peak','Temple of Sinnoh']);
const safeTool=new Set(['Float Stone','Forest Seal Stone','Stealthy Hood','Air Balloon']);
const {toolCards}=require('./agent48-control-mobility.cjs');
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function routes({left,attackers,targets,manual,fieldP,benchCount,stadium,held=[],discard=[],support,items,freeRetreat,fairy,globalBlocked}){
 if(globalBlocked||left<1||left>3||!safeStadium.has(stadium))return [];
 const options=[];
 for(const a of attackers){
  if(![MAX,CLEF].includes(a.name)||a.blocked)continue;
  const need=(a.name===MAX?3:2)-(stadium==='Dimension Valley'?1:0);
  const missing=Math.max(0,need-a.energy);
  if(missing>1||missing&&!manual)continue;
  const base=a.name===MAX?10+30*(fieldP+missing):20+20*benchCount;
  for(const t of targets){
   const prizes=allowed.get(t.name);
   if(!prizes||prizes<left||t.blocked||!Number.isFinite(t.remaining)||t.remaining<=0)continue;
   const lower=base*(fairy&&t.dragon&&!t.noWeakness?2:1)-30-Math.max(0,t.reduction||0);
   if(lower<t.remaining)continue;
   const attack=a.name===MAX?'Max Geist':'Full Moon Rondo';
   function add(kind,n,score){options.push({kind,n,a,t,missing,attack,lower,score:score+missing});}
   if(t.active){if(a.active)add('direct',null,0);else if(freeRetreat)add('retreat',null,2);continue;}
   if(a.active){
    if(support&&held.includes(BOSS))add('gust',BOSS,3);
    if(support&&items&&held.includes('VS Seeker')&&discard.includes(BOSS))add('recover',BOSS,7);
   }else{
    if(items&&held.includes(PRIME))add('gust',PRIME,3);
    if(support&&held.includes(GUZMA))add('gust',GUZMA,3);
    if(support&&held.includes(BOSS)&&freeRetreat)add('gust-retreat',BOSS,5);
    if(support&&items&&held.includes('VS Seeker')&&discard.includes(GUZMA))add('recover',GUZMA,7);
    if(support&&items&&held.includes('VS Seeker')&&discard.includes(BOSS)&&freeRetreat)add('recover',BOSS,8);
   }
  }
 }
 return options.sort((a,b)=>a.score-b.score||b.lower-b.t.remaining-(a.lower-a.t.remaining));
}
function installTerminalBundle(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,CardType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const i=cards(p.hand).findIndex(c=>c.name===n);return i>=0&&emit(s,new PlayCardAction(id,i,t),why,{card:n});};
 const tools=x=>toolCards(x).map(c=>c.name);
 const loc=p=>[{x:p.active,active:true,index:-1},...p.bench.map((x,index)=>({x,active:false,index}))].filter(r=>pk(r.x));
 const atkBlock=x=>!!(x?.cannotAttackNextTurn||x?.attackDamageReductionNextTurn||x?.damageReductionOnAttack);
 const abilityLock=(s,p,o)=>['Silent Lab','Path to the Peak'].includes(st(s))||['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(y).length>0));
 const globalBlocked=(s,p,o)=>rows(o).some(x=>pk(x)?.powers?.some(q=>/Loving Veil|Lesson in Zeal|Hard Coat|Metal Protection|Protective Veil|Full Metal Wall|Defensive Stance|Big Shield|Mighty Shield|Protective Shell/i.test(q.name)))||p.stadiumAndToolHaveNoEffectTurnsRemaining>0;
 const free=(s,p,o)=>p.retreatedTurn!==s.turn&&!(p.active?.cannotRetreatNextTurn||p.active?.specialConditions?.length)&&((pk(p.active)?.retreat?.length??99)===0||(tools(p.active).includes('Float Stone')&&!tools(o.active).includes('Tool Jammer'))||(pk(p.active)?.stage===Stage.BASIC&&!abilityLock(s,p,o)&&rows(p).some(x=>full(x)==='Latias ex SSP')));
 let turn=-1,pending=null;
 function describe(s,p,o){
  const fairy=!abilityLock(s,p,o)&&rows(p).some(x=>full(x)===CLEF);
  return {left:p.getPrizeLeft?.()??99,attackers:loc(p).map(r=>({name:full(r.x),active:r.active,index:r.index,energy:nP(r.x),blocked:atkBlock(r.x)||tools(r.x).some(n=>!safeTool.has(n))})),
   targets:loc(o).map(r=>({name:pk(r.x).name,full:full(r.x),active:r.active,index:r.index,remaining:pk(r.x).hp+Math.max(0,r.x.hpBonus??0)-(r.x.damage??0),dragon:pk(r.x).cardType?.includes(CardType.DRAGON),noWeakness:!!r.x.noWeaknessNextTurn||tools(r.x).includes('Stealthy Hood'),reduction:Number(r.x.damageReductionNextTurn)||0,blocked:!!r.x.preventDamageNextTurn||tools(r.x).some(n=>!safeTool.has(n))||cards(r.x.energies).some(c=>c.name==='Legacy Energy')})),
   manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&cards(p.hand).some(c=>c.name==='Psychic Energy'),fieldP:rows(p).reduce((a,r)=>a+nP(r),0),benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length,stadium:st(s),held:cards(p.hand).map(c=>c.name),discard:cards(p.discard).map(c=>c.name),support:s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,items:!p.cannotPlayItemCards,freeRetreat:free(s,p,o),fairy,globalBlocked:globalBlocked(s,p,o)};
 }
 function resolve(s,p,o,q){
  if(!pending)return;
  if(pending.kind==='recover'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name===pending.n&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'bundle-recover-choice',card:c.name});pending=null;return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending.kind==='gust'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[pending.t.index];if(full(x)===pending.t.full&&q.validate([x],s)){audit.push({turn:s.turn,why:'bundle-gust-choice',target:full(x)});return new ResolvePromptAction(q.id,[x]);}}
   if(q.playerType===PlayerType.BOTTOM_PLAYER&&!pending.a.active){const x=p.bench[pending.a.index];if(full(x)===pending.a.name&&q.validate([x],s)){audit.push({turn:s.turn,why:'bundle-switch-choice',target:full(x)});return new ResolvePromptAction(q.id,[x]);}}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return old(s);
  pending=null;
  for(const r of routes(describe(s,p,o))){
   const loc=r.a.active?tgt(SlotType.ACTIVE):tgt(SlotType.BENCH,r.a.index);
   // Manual attachment happens before any irreversible gust or switch.
   if(r.missing){const a=play(s,p,'Psychic Energy','bundle-manual',loc);if(a)return a;continue;}
   if(r.kind==='direct'){const a=emit(s,new AttackAction(id,r.attack),'bundle-attack',{lower:r.lower,target:r.t.full});if(a)return a;}
   if(r.kind==='retreat'){const a=emit(s,new RetreatAction(id,r.a.index),'bundle-retreat',{attacker:r.a.name});if(a)return a;}
   if(r.kind==='gust'||r.kind==='gust-retreat'){
    const a=play(s,p,r.n,'bundle-gust');if(a){pending={...r,kind:'gust'};return a;}
   }
   if(r.kind==='recover'){
    const a=play(s,p,'VS Seeker','bundle-recover');if(a){pending=r;return a;}
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={routes,installTerminalBundle};
