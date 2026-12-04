'use strict';
// Immediate one-Prize Psychic conversion: a native-validated Galarian
// Articuno bench-entry charge, free pivot, and targeted Psylaser knockout.
// This is a package policy, not a rank/seed or hidden-zone oracle.
const path=require('node:path');
const {chooseEnergySet,chooseAttach}=require('./agent10-dawn-acceleration.cjs');
const A='Galarian Articuno EVS',CLEF="Lillie's Clefairy ex JTG",GLASS='Supereffective Glasses',VALLEY='Dimension Valley',LASER='Psylaser';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function laserDamage({active,dragon,fairy,glasses,prevented=false,reduction=0,noWeakness=false}){
 const multiplier=active&&dragon&&fairy&&!noWeakness?(glasses?3:2):1;
 return prevented?0:Math.max(0,120*multiplier-Math.max(0,reduction||0));
}
function chooseLaserTarget(rows,{fairy=false,glassAttached=false,canGlass=false,allowSingle=false}={}){
 return rows.map(r=>{
  if(r.prizes<2&&!allowSingle||r.remaining<=0||r.blocked)return null;
  const d={active:r.active,dragon:r.dragon,fairy,prevented:r.prevented,reduction:r.reduction,noWeakness:r.noWeakness};
  const bare=laserDamage({...d,glasses:glassAttached});
  const boosted=laserDamage({...d,glasses:glassAttached||canGlass});
  if(bare>=r.remaining)return {...r,damage:bare,needsGlass:false};
  if(canGlass&&boosted>=r.remaining)return {...r,damage:boosted,needsGlass:true};
  return null;
 }).filter(Boolean).sort((a,b)=>b.prizes-a.prizes||Number(a.needsGlass)-Number(b.needsGlass)||Number(b.active)-Number(a.active)||b.energy-a.energy||a.index-b.index)[0]??null;
}
function laserNeed(stadium){return 3-(stadium===VALLEY?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0);}
function canFund({already=0,held=0,manual=false,entry=false,need=3}){
 const missing=Math.max(0,need-already);
 const capacity=(entry?2:0)+(manual?1:0);
 return missing<=held&&missing<=capacity;
}
function entryCost(hand,need){
 const count=n=>hand.filter(c=>c.name===n).length;
 for(const n of ['Float Stone','Stealthy Hood','Fog Crystal','Mysterious Treasure',GLASS,VALLEY]){
  // Preserve the last mobility, weakness and stadium card.
  if(count(n)>=(n==='Mysterious Treasure'?3:2))return hand.find(c=>c.name===n);
 }
 return count('Psychic Energy')>need?hand.find(c=>c.name==='Psychic Energy'):null;
}
function installAurora(ai,seat,{deps=null}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const d=deps??{...native('game/store/actions/play-card-action'),...native('game/store/actions/game-actions'),
  ...native('game/store/actions/resolve-prompt-action'),...native('game/store/prompts/choose-cards-prompt'),
  ...native('game/store/prompts/choose-pokemon-prompt'),...native('game/store/prompts/attach-energy-prompt'),
  ...native('game/store/prompts/confirm-prompt'),...native('game/store/state/state'),
  ...native('game/game-message'),...native('game/store/card/card-types'),...native('game/store/state-utils'),
  toolCards:require('./agent48-control-mobility.cjs').toolCards};
 const {PlayCardAction,PlayerType,SlotType,AttackAction,RetreatAction,ResolvePromptAction,
  ChooseCardsPrompt,ChoosePokemonPrompt,AttachEnergyPrompt,ConfirmPrompt,GamePhase,GameMessage,Stage,StateUtils,toolCards}=d;
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const own=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true,index:-1},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false,index:i}))].filter(r=>pk(r.x));
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const held=p=>cards(p.hand).filter(c=>c.name==='Psychic Energy').length;
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const empty=(s,p,stadium=st(s))=>p.bench.findIndex((x,i)=>i<(stadium==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why:'aurora-'+why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 const all=(p,o)=>[...own(p),...own(o)].map(r=>r.x);
 function abilityBlocked(s,p,o,stadium,ruleBox=false){
  if(stadium==='Silent Lab'||ruleBox&&stadium==='Path to the Peak')return true;
  if(['Galarian Weezing','Klefki'].includes(pk(o.active)?.name)||pk(p.active)?.name==='Klefki')return true;
  if(ruleBox&&pk(o.active)?.name==='Iron Thorns ex')return true;
  return all(p,o).some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 }
 const fairyLive=(s,p,o,stadium)=>own(p).some(r=>full(r.x)===CLEF)&&!abilityBlocked(s,p,o,stadium,true);
 const safeTools=x=>toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Stealthy Hood','Air Balloon','Muscle Band','Choice Band','Choice Belt',GLASS].includes(c.name));
 const prizeCount=x=>/VMAX$|Mega .* ex$| & .*GX$/.test(pk(x)?.name??'')?3:/-GX$| GX$|[- ]EX$| ex$| V(?:STAR)?$/.test(pk(x)?.name??'')?2:1;
 const visibleBenchBarrier=o=>own(o).some(r=>pk(r.x)?.powers?.some(q=>['Wave Veil','Bench Barrier','Sky Pillar','Mew Bench Barrier'].includes(q.name)));
 function targets(s,p,o,attacker){
  return own(o).map(r=>{
   const x=r.x,name=pk(x)?.name??'',dragon=/^Regidrago V(?:STAR)?$/.test(name);
   const prevent=x?.preventDamageNextTurn;
   const sourceStage=pk(attacker)?.stage??Stage.BASIC;
   const prevented=!!prevent&&!(Object.keys(prevent).length===1&&'sourceStage'in prevent&&prevent.sourceStage!==sourceStage);
   // Unknown defensive Tool or other ability is not a certified KO.
   const ordinarySupport=['Tapu Lele-GX','Dedenne GX','Dedenne-GX','Crobat V','Fezandipiti ex','Latias ex','Budew'].includes(name);
   const blocked=!safeTools(x)||!r.active&&visibleBenchBarrier(o)||!dragon&&!ordinarySupport&&(pk(x)?.powers?.length??0)>0;
   return {...r,name,dragon,prizes:prizeCount(x),remaining:(pk(x)?.hp??Infinity)+Math.max(0,x?.hpBonus??0)-(x?.damage??0),
    energy:cards(x.energies).length,prevented,reduction:Math.max(0,Number(x?.damageReductionNextTurn)||0),
    noWeakness:!!x?.noWeaknessNextTurn||toolCards(x).some(c=>c.name==='Stealthy Hood'),blocked};
  });
 }
 function pivot(s,p,o,r,stadium){
  if(r?.active)return {ok:true,needsFloat:false};
  if(p.retreatedTurn===s.turn)return {ok:false};
  const basic=pk(p.active)?.stage===Stage.BASIC;
  const alreadyFree=(pk(p.active)?.retreat?.length??99)===0||
   stadium!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name==='Float Stone')||
   basic&&own(p).some(x=>full(x.x)==='Latias ex SSP')&&!abilityBlocked(s,p,o,stadium,true);
  const energyFree=cards(p.active.energies).length===0;
  if(r&&valid(s,new RetreatAction(id,r.index))&&(energyFree||alreadyFree))return {ok:true,needsFloat:false};
  if(!r&&(alreadyFree||energyFree&&own(p).some(x=>!x.active&&valid(s,new RetreatAction(id,x.index)))))return {ok:true,needsFloat:false};
  const float=get(p,'Float Stone');
  if(float&&toolCards(p.active).length===0&&stadium!=='Jamming Tower'&&valid(s,new PlayCardAction(id,cards(p.hand).indexOf(float),tgt(SlotType.ACTIVE))))return {ok:true,needsFloat:true};
  return {ok:false};
 }
 function plan(s,p,o){
  if(s.turn<=1)return null;
  const stadium=st(s),canValley=stadium!==VALLEY&&!!get(p,VALLEY)&&valid(s,new PlayCardAction(id,cards(p.hand).indexOf(get(p,VALLEY)),board));
  const options=[stadium,...(canValley?[VALLEY]:[])],rs=[];
  for(const field of options){
   // A Sky Field contraction would require choosing which Pokémon to lose;
   // never introduce it as an unpriced prerequisite for a fresh attack.
   if(field!==stadium&&stadium==='Sky Field'&&p.bench.filter(pk).length>5)continue;
   const need=laserNeed(field),fairy=fairyLive(s,p,o,field);
   const existing=own(p).filter(r=>full(r.x)===A);
   const h=get(p,A),search=!!get(p,'Fog Crystal')||!!get(p,'Mysterious Treasure')&&!!entryCost(cards(p.hand),need);
   const choices=[...existing];
   const knownA=existing.length+[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===A).length;
   if(empty(s,p,field)>=0&&(h||knownA<2&&!searched&&!p.cannotPlayItemCards&&search)&&!abilityBlocked(s,p,o,field,false))choices.push(null);
   for(const r of choices){
    const isNew=!r,attached=r?energy(r.x):0;
    if(!canFund({already:attached,held:held(p),manual:manual(s,p),entry:isNew,need}))continue;
    const px=pivot(s,p,o,r,field);if(!px.ok)continue;
    const glassAttached=field!=='Jamming Tower'&&!!r&&toolCards(r.x).some(c=>c.name===GLASS);
    const canGlass=field!=='Jamming Tower'&&!!get(p,GLASS)&&(!r||toolCards(r.x).length===0);
    const t=chooseLaserTarget(targets(s,p,o,r?.x),{fairy,glassAttached,canGlass,allowSingle:!isNew&&!!r?.active&&attached>=need});
    if(!t)continue;
    rs.push({r,t,need,field,attached,...px,stadiumChange:field!==stadium});
   }
  }
  return rs.sort((a,b)=>b.t.prizes-a.t.prizes||Number(a.stadiumChange)-Number(b.stadiumChange)||
   Number(!a.r)-Number(!b.r)||Number(a.needsFloat)-Number(b.needsFloat)||Number(a.t.needsGlass)-Number(b.t.needsGlass)||
   a.need-a.attached-(b.need-b.attached))[0]??null;
 }
 let turn=-1,pending=null,searched=false,attempted=false;
 function resolve(s,p,o,q){
  if(!pending||pending.turn!==s.turn)return;
  const k=pending.kind;
  if(k==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const c=cards(q.cards).find(x=>x===pending.cost||x.name===pending.cost?.name&&validate(q,[x],s));
   if(c&&validate(q,[c],s)){audit.push({turn:s.turn,why:'aurora-search-cost',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
  }
  if(['fog','treasure'].includes(k)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   pending=null;const c=cards(q.cards).find(x=>x.fullName===A&&validate(q,[x],s));
   if(c){audit.push({turn:s.turn,why:'aurora-search-result',card:A});return new ResolvePromptAction(q.id,[c]);}
   return; // Real search failed, delegate to existing resolver.
  }
  if(k==='charge'){
   const x=p.bench[pending.index];
   if(full(x)!==A)return;
   if(q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&validate(q,true,s))return new ResolvePromptAction(q.id,true);
   if(q instanceof ChooseCardsPrompt&&q.cards===p.hand){
    const cs=chooseEnergySet(cards(q.cards),pending.cap,v=>validate(q,v,s));
    if(cs){audit.push({turn:s.turn,why:'aurora-charge-select',count:cs.length});return new ResolvePromptAction(q.id,cs);}
   }
   if(q instanceof AttachEnergyPrompt&&q.cardList===p.hand){
    const cs=chooseAttach(cards(q.cardList),tgt(SlotType.BENCH,pending.index),pending.cap,v=>validate(q,v,s));
    if(cs){audit.push({turn:s.turn,why:'aurora-charge-attach',count:cs.length});return new ResolvePromptAction(q.id,cs);}
   }
  }
  if(k==='laser'&&q instanceof ChoosePokemonPrompt&&[PlayerType.TOP_PLAYER,PlayerType.ANY].includes(q.playerType)&&q.slots?.includes(pending.active?SlotType.ACTIVE:SlotType.BENCH)){
   const x=pending.active?o.active:o.bench[pending.index];
   if(full(x)===pending.print&&validate(q,[x],s)){audit.push({turn:s.turn,why:'aurora-laser-target',target:pending.print,index:pending.index,expectedDamage:pending.damage});return new ResolvePromptAction(q.id,[x]);}
  }
 }
 function root(s,p,o){
  if(attempted)return;
  const a=plan(s,p,o);if(!a)return;
  const {r,t,need,field,attached}=a;
  if(a.stadiumChange){const b=play(s,p,get(p,VALLEY),board,'stadium');if(b)return b;return;}
  if(a.needsFloat){const b=play(s,p,get(p,'Float Stone'),tgt(SlotType.ACTIVE),'float-stone');if(b)return b;return;}
  if(!r){
   const h=get(p,A),index=empty(s,p,field);
   if(h){const b=play(s,p,h,tgt(SlotType.BENCH,index),'deploy');
    if(b){pending={kind:'charge',turn:s.turn,index,cap:Math.min(2,need)};return b;}
   }
   if(!searched&&!p.cannotPlayItemCards){
    searched=true;const fog=get(p,'Fog Crystal'),cost=entryCost(cards(p.hand),need);
    if(fog){const b=play(s,p,fog,board,'fog');if(b){pending={kind:'fog',turn:s.turn};return b;}}
    if(cost){const b=play(s,p,get(p,'Mysterious Treasure'),board,'treasure');if(b){pending={kind:'treasure',turn:s.turn,cost};return b;}}
   }
   return;
  }
  if(t.needsGlass){const b=play(s,p,get(p,GLASS),r.t,'glasses');if(b)return b;return;}
  if(attached<need){const b=play(s,p,get(p,'Psychic Energy'),r.t,'manual');if(b)return b;return;}
  if(!r.active){const b=emit(s,new RetreatAction(id,r.index),'pivot',{target:A,index:r.index});if(b)return b;return;}
  const b=emit(s,new AttackAction(id,LASER),'laser',{target:t.name,expectedDamage:t.damage,remaining:t.remaining,prizes:t.prizes});
  if(b){attempted=true;pending={kind:'laser',turn:s.turn,active:t.active,index:t.index,print:full(t.x),damage:t.damage};return b;}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;searched=false;attempted=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  // A genuinely ready existing attack should not be sacrificed to pay for
  // a fresh entry line if it already takes the same or more prizes.
  const baseline=old(s);
  if(baseline?.constructor.name==='AttackAction'&&baseline.name!==LASER){
   const field=st(s),fairy=fairyLive(s,p,o,field),t=targets(s,p,o,p.active).find(x=>x.active);
   const glass=field!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name===GLASS);
   let base=0;
   if(baseline.name==='Full Moon Rondo')base=20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length);
   if(baseline.name==='Max Geist')base=10+30*own(p).reduce((n,r)=>n+energy(r.x),0);
   if(t&&base&&!t.blocked&&!t.prevented&&Math.max(0,base*(t.dragon&&fairy&&!t.noWeakness?(glass?3:2):1)-t.reduction)>=t.remaining)return baseline;
  }
  return root(s,p,o)||baseline;
 };
 return audit;
}
module.exports={A,CLEF,GLASS,VALLEY,LASER,laserDamage,chooseLaserTarget,laserNeed,canFund,entryCost,installAurora};
