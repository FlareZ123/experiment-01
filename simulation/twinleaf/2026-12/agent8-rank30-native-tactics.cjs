'use strict';
// Rank30 source tactical pilot. Public state/own hand only; never reads hidden
// deck, Prize or opponent hand identities. Exact visible one-attack KO plans,
// not a general game-value model. Native root and prompt legality remain authoritative.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const name=s=>pokemon(s)?.name??'';
const occupied=s=>!!pokemon(s);
const energy=s=>s?.energies?.cards??[];
const tools=s=>Array.isArray(s?.tools)?s.tools:(s?.tools?.cards??[]);
const CLEF="Lillie's Clefairy ex",LELE='Tapu Lele-GX',LATIAS='Latias ex';
const psychicNames=['Psychic Energy','Basic Psychic Energy','Telepathic Psychic Energy','Telepath [P] Energy'];
const basicPsychicNames=['Psychic Energy','Basic Psychic Energy'];
const knownSpecial=['Telepathic Psychic Energy','Telepath [P] Energy','Double Colorless Energy','Double Dragon Energy','Twin Energy','Triple Acceleration Energy','Capture Energy','Mist Energy','Legacy Energy','Jet Energy','Speed Lightning Energy'];
const isPsychic=(n,stadium)=>basicPsychicNames.includes(n)||(psychicNames.includes(n)&&stadium!=='Temple of Sinnoh');
const wallName='Mimikyu PAL';
const ruleBoxDamageBlocked=n=>/ ex$| V$| VMAX$| VSTAR$| V-UNION$/.test(n);
const tags=c=>c?.tags??c?.cardTag??[];
function prizeValue(n,t=[]){
 if(/^(Lillie.s Pok[eé] Doll|Robo Substitute|Snorlax Doll)$/.test(n))return 0;
 if(t.some(x=>['Mega ex','Tag Team','VMAX','V-UNION'].includes(x))||/^Mega .* ex$| VMAX$| V-UNION$| & .*?-GX$/.test(n))return 3;
 return / ex$| V$| VSTAR$|-GX$|-EX$/.test(n)?2:1;
}
// Last declared attack is maintained by the shared history/pass correction.
// Deliberately limit to exact printings and understood non-GX payloads.
const copyPayloads={
 'Mimikyu PAL':'Ghost Eye',
 "Lillie's Clefairy ex JTG":'Full Moon Rondo',
 'Shadow Rider Calyrex VMAX CRE':'Max Geist',
 'Latias ex SSP':'Eon Blade',
 'Trevenant & Dusknoir-GX SMP':'Night Watch'
};
function publicCopycat(last){
 const card=last?.sourceCard?.fullName,attack=last?.attack?.name;
 return !last?.attack?.gxAttack&&copyPayloads[card]===attack&&typeof attack==='string'?attack:null;
}
function sourceCost(n,stadium,psychic){
 const cost=n===CLEF||n===LELE||n==='Mimikyu'?2:n===LATIAS?3:n==='Minior'||n==='Unown'?1:null;
 if(cost===null)return null;
 const colored=n===CLEF||n==='Mimikyu'?1:n===LATIAS?2:0;
 const colorless=cost-colored+(stadium==='Wondrous Labyrinth ◇'||stadium==='Wondrous Labyrinth Prism Star'?1:0)+(stadium==='Pokémon League Headquarters'?1:0)-(stadium==='Dimension Valley'&&psychic?1:0);
 return {colored,total:colored+Math.max(0,colorless)};
}
function ready(row,stadium,added=[]){
 const c=sourceCost(row.name==='Mimikyu'&&!row.copycatEnabled?'unrecognized-mimikyu':row.name,stadium,row.psychic);if(!c||row.attackLocked)return false;
 const es=[...row.energy,...added];return es.length>=c.total&&es.filter(n=>isPsychic(n,stadium)).length>=c.colored;
}
function damage(attacker,target,ctx,{added=[],extraBench=0}={}){
 const es=[...attacker.energy,...added];
 let attack,base,ignoreWR=false;
 if(attacker.name===CLEF){attack='Full Moon Rondo';base=20*(1+ctx.ownBench+ctx.oppBench+extraBench);}
 else if(attacker.name===LELE){attack='Energy Drive';base=20*(es.length+target.energyFloor);ignoreWR=true;}
 else if(attacker.name===LATIAS){attack='Eon Blade';base=200;}
 else if(attacker.name==='Minior'){attack='Gravitational Tackle';if(!Number.isFinite(target.retreat))return null;base=20*target.retreat;}
 else if(attacker.name==='Unown'){attack='Hidden Power';base=10;}
 else if(attacker.fullName==='Mimikyu GRI'&&ctx.copycat){
  attack='Copycat';
  if(ctx.copycat==='Ghost Eye'){
   // Counter placement, not damage; never treat it as a reflect trigger.
   // Narrow to the observed 70-HP Safeguard wall, reject effect protection.
   if(target.key!=='a'||target.fullName!=='Mimikyu PAL'||target.effectProtected)return null;
   return {attack,damage:70,counters:true,copied:ctx.copycat};
  }
  if(ctx.copycat==='Full Moon Rondo')base=20*(1+ctx.ownBench+ctx.oppBench+extraBench);
  else if(ctx.copycat==='Max Geist')base=10+30*((ctx.ownPsychic??0)+added.filter(n=>isPsychic(n,ctx.stadium)).length);
  else if(ctx.copycat==='Eon Blade')base=200;
  else if(ctx.copycat==='Night Watch')base=150;
  else return null;
 } else return null;
 if(target.uncertainProtection||attacker.uncertainOutgoing)return null;
 if(target.wallLive&&ruleBoxDamageBlocked(attacker.name))return {attack,damage:0};
 if(base<=0)return {attack,damage:0};
 let d=Math.max(0,base+(attacker.outgoingBonus??0)-(attacker.outgoingReduction??0));
 if(!d)return {attack,damage:0};
 if(!ignoreWR){
  const fairy=attacker.psychic&&target.dragon&&ctx.fairyLive&&!target.hood;
  d=d*(fairy?2:target.weakness?.[attacker.type]??1)-(target.resistance?.[attacker.type]??0);
 }
 return {attack,damage:Math.max(0,d-(target.reduction??0)),...(attack==='Copycat'?{copied:ctx.copycat}:{})};
}
function plans(ctx){
 const out=[];
 for(const a of ctx.own){
  const additions=ready(a,ctx.stadium)?[[]]:ctx.manual?ctx.handEnergy.filter(n=>ready(a,ctx.stadium,[n])).map(n=>[n]):[];
  for(const added of additions){
   for(const t of ctx.opp){
    const gust=t.key!=='a';
    // Guzma's second switch is compulsory when the user has a Bench.
    if(gust&&(!ctx.gust||a.key==='a'&&ctx.ownBench>0))continue;
    if(!gust&&a.key!=='a'&&!ctx.pivot)continue;
    for(let i=0;i<=(a.name===CLEF?ctx.fillers.length:0);i++){
     // Filler is useful only when it crosses a KO threshold. Filler
     // introduces more liability; never fill for nonlethal damage.
     const fills=ctx.fillers.slice(0,i);
     if(gust&&a.key==='a'&&fills.length)continue;
     const r=damage(a,t,ctx,{added,extraBench:fills.length});
     if(!r||r.damage<t.hp||t.hp<=0)continue;
     const prize=Math.max(0,t.prizes-Number(t.prizeReduction||false));
     const reflectedKO=!!ctx.reflectionAware&&!r.counters&&t.key==='a'&&t.reflectArmed&&r.damage>=a.hp;
     // Reflective Barrier is cleared by gusting the target out of Active. If the attacker also falls,
     // account for its own prizes. A simultaneous prize finish is not a clean terminal win.
     const terminal=(prize>=ctx.prizes||ctx.opp.length===1)&&!(reflectedKO&&(a.prizes>=ctx.oppPrizes||ctx.own.length===1));
     const liability=fills.reduce((n,f)=>n+Math.max(0,f.prizes-1),0);
     if(liability&&!terminal)continue;
     // Prize first, then use fewer resources and preserve one-prize
     // attacker when equivalent. A terminal route dominates all.
     const cost=added.length*7+Number(gust)*12+Number(a.key!=='a'&&!gust)*5+fills.length*6+liability*10;
     const score=Number(terminal)*100000+prize*1000-(reflectedKO?a.prizes*1000:0)-cost-a.prizes*2+Math.min(5,r.damage-t.hp)/100;
     out.push({attacker:a.key,target:t.key,attack:r.attack,damage:r.damage,...(r.copied?{copied:r.copied,counters:!!r.counters}:{}),prize,terminal,reflectedKO,added,fills:fills.map(x=>x.name),score});
     break;
    }
   }
  }
 }
 return out.sort((a,b)=>b.score-a.score);
}
// A Carrier is worth spending before a currently payable Active Rondo only
// if public discard recovery crosses a strictly better prize threshold.
// The caller separately verifies the native Item and AttackAction roots.
function carrierPlan(ctx,recoverable,freeSlots){
 const baseline=plans(ctx)[0];
 if(baseline?.terminal||!Number.isInteger(freeSlots)||freeSlots<1)return null;
 const bodies=recoverable.filter(x=>['Unown','Minior','Mimikyu'].includes(x.name)&&x.prizes===1).slice(0,2);
 if(!bodies.length)return null;
 const hand=ctx.fillers||[];
 const fillers=[...hand.filter(x=>x.prizes===1),...bodies,...hand.filter(x=>x.prizes!==1)].slice(0,freeSlots);
 for(const plan of plans({...ctx,fillers})){
  if(plan.attacker!=='a'||plan.target!=='a'||plan.attack!=='Full Moon Rondo'||plan.added.length)continue;
  if(!plan.terminal&&plan.prize<=(baseline?.prize??0))continue;
  const available=hand.map(x=>x.name),wanted=[];
  for(const n of plan.fills){const i=available.indexOf(n);if(i>=0)available.splice(i,1);else wanted.push(n)}
  if(wanted.length&&wanted.length<=2)return {plan,wanted};
 }
 return null;
}
function installRank30Tactics(ai,seat,{beforeAttack,recoveryV3=false,reflectionAware=false,copycatV4=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {CardType,Stage}=engine('game/store/card/card-types');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const slots=p=>[{s:p.active,key:'a'},...p.bench.map((s,i)=>({s,key:'b'+i}))].filter(x=>occupied(x.s));
 const slot=k=>({player:PlayerType.BOTTOM_PLAYER,slot:k==='a'?SlotType.ACTIVE:SlotType.BENCH,index:k==='a'?0:Number(k.slice(1))});
 const fromKey=(p,k)=>k==='a'?p.active:p.bench[Number(k.slice(1))];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a}};
 const play=(s,p,c,t,why,extra)=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.name,...extra});
 const legalRetreat=(s,p,k)=>k!=='a'&&valid(s,new RetreatAction(id,Number(k.slice(1))));
 const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
 const abilityLive=(s,x,p)=>!x?.noAbilities&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Iron Thorns ex','Galarian Weezing','Garbodor'].includes(name(other(s,p).active));
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const type=c=>c?.cardType?.[0];
 function project(s,p){
  const o=other(s,p),stadium=st(s),ow=slots(p),op=slots(o);
  const liveFairy=ow.some(r=>name(r.s)===CLEF&&abilityLive(s,r.s,p));
  const effectFlag=x=>Boolean(x?.preventDamageNextTurn||x?.preventDamageNextTurnFilter||x?.damageReductionNextTurnFilter);
  const row=({s:x,key},isOwn)=>{
   const c=pokemon(x),n=c.name,ty=type(c);
   const weak={},res={};
   if(!x.noWeaknessNextTurn)for(const w of c.weakness??[])if(Number.isFinite(w.value))weak[w.type]=w.value;
   for(const r of c.resistance??[])if(Number.isFinite(r.value))res[r.type]=Math.abs(r.value);
   const attached=energy(x),es=attached.map(z=>z.name);
   const float=stadium!=='Jamming Tower'&&tools(x).some(z=>z.name==='Float Stone');
   const skyliner=c.stage===Stage.BASIC&&slots(isOwn?p:o).some(y=>name(y.s)===LATIAS&&abilityLive(s,y.s,isOwn?p:o));
   const retreat=skyliner||float?0:Number(c.retreat?.length??c.retreatCost?.length??NaN);
   const belt=require('./agent37-threshold-defense.cjs').publicBasicToolBonus({basic:c.stage===Stage.BASIC,tools:tools(x).map(z=>z.name),stadium,disabled:s.players.some(y=>y.stadiumAndToolHaveNoEffectTurnsRemaining>0),opposingTools:tools((isOwn?o:p).active).map(z=>z.name),active:key==='a'});
   return {key,name:n,fullName:c.fullName,copycatEnabled:copycatV4&&c.fullName==='Mimikyu GRI',prizes:prizeValue(n,tags(c)),type:ty,psychic:ty===CardType.PSYCHIC,dragon:ty===CardType.DRAGON,
    hp:Math.max((c.hp??0)+belt.hp,(c.hp??0)+(x.hpBonus??0),x.hp??0)-(x.damage??0),
    energy:es,energyFloor:es.filter(z=>/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(z)||knownSpecial.includes(z)).length,
    weakness:weak,resistance:res,retreat,hood:stadium!=='Jamming Tower'&&tools(x).some(z=>z.name==='Stealthy Hood'),
    wallLive:c.fullName===wallName&&!x.noAbilities&&stadium!=='Silent Lab',
    effectProtected:es.includes('Mist Energy')&&stadium!=='Temple of Sinnoh'||!!(x.preventEffectsOfAttackNextTurn||x.preventEffectsNextTurn||x.preventEffectsOfAttack),
    uncertainProtection:effectFlag(x),reduction:x.damageReductionNextTurn??0,
    attackLocked:!!(x.cannotAttackNextTurn||x.cannotAttack),
    uncertainOutgoing:!!(x.attackDamageReductionNextTurnFilter||x.outgoingAttackDamageBonusNextTurnFilter),
    outgoingBonus:(x.whileActiveAttackDamageBonus??0)+(x.outgoingAttackDamageBonusNextTurn??0)+belt.damage,
    outgoingReduction:x.attackDamageReductionNextTurn??0,
    reflectArmed:!!x.retaliateOnDamageNextTurn?.reflect,
    prizeReduction:tools(x).some(z=>z.name==='Life Dew')&&stadium!=='Jamming Tower'||es.includes('Legacy Energy')&&stadium!=='Temple of Sinnoh'||!!x.denyPrizesIfKnockedOutNextTurn};
  };
  const maxBench=stadium==='Sky Field'?8:5;
  const empty=p.bench.filter(x=>!occupied(x)&&x.cards.length===0).length;
  const fillOrder=['Unown','Minior','Mimikyu',CLEF,LATIAS,'Empoleon V'];
  const fillers=p.hand.cards.filter(c=>fillOrder.includes(c.name)&&c.stage===Stage.BASIC)
   .sort((a,b)=>fillOrder.indexOf(a.name)-fillOrder.indexOf(b.name))
   .slice(0,Math.max(0,Math.min(empty,maxBench-(ow.length-1)))).map(c=>({name:c.name,prizes:prizeValue(c.name,tags(c))}));
  // A candidate bench attacker can use a native-validated retreat after a
  // manual attachment. Only assume the pivot if currently legal, or if
  // Latias/Float can be played from hand first (handled by native checks).
  const pivot=ow.some(r=>r.key!=='a'&&legalRetreat(s,p,r.key));
  return {own:ow.map(r=>row(r,true)),opp:op.map(r=>row(r,false)),ownBench:ow.length-1,oppBench:op.length-1,
   prizes:nPrizes(p),oppPrizes:nPrizes(o),reflectionAware,copycat:copycatV4?publicCopycat(s.playerLastAttack?.[o.id]):null,ownPsychic:ow.reduce((n,r)=>n+energy(r.s).filter(c=>isPsychic(c.name,stadium)).length,0),stadium,fairyLive:liveFairy,manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,
   handEnergy:p.hand.cards.map(c=>c.name).filter(n=>psychicNames.includes(n)),
   gust:support(s,p)&&(!!get(p,'Guzma')||!p.cannotPlayItemCards&&!!get(p,'VS Seeker')&&p.discard.cards.some(c=>c.name==='Guzma')),
   fillers,pivot};
 }
 let pending=null,lastTurn=-1,failed=new Set();
 function resolve(s,p,q){
  if(!pending)return;
  if(pending.kind==='carrier'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const selected=[];
   for(const n of pending.wanted){const c=q.cards.cards.find(c=>c.name===n&&!selected.includes(c)&&c.stage===Stage.BASIC&&Number(c.hp)<=90);if(c)selected.push(c)}
   if(selected.length===pending.wanted.length&&q.validate(selected,s)){pending=null;audit.push({turn:s.turn,why:'r30-v3-carrier-ko-recovered',count:selected.length});return new ResolvePromptAction(q.id,selected)}
  }
  if(pending.kind==='recover'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=p.discard.cards.find(c=>c.name==='Guzma'&&q.validate([c],s));
   if(c){pending=null;return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending.kind==='gust'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   const top=q.playerType===PlayerType.TOP_PLAYER,bottom=q.playerType===PlayerType.BOTTOM_PLAYER;
   const x=top?fromKey(other(s,p),pending.plan.target):bottom?fromKey(p,pending.plan.attacker):null;
   if(occupied(x)&&q.validate([x],s)){audit.push({turn:s.turn,why:top?'r30-gust-target':'r30-gust-attacker',name:name(x)});if(bottom)pending=null;return new ResolvePromptAction(q.id,[x]);}
  }
 }
 function root(s,p){
  const ctx=project(s,p);
  if(recoveryV3&&!p.cannotPlayItemCards&&get(p,'Rescue Carrier')&&name(p.active)===CLEF&&valid(s,new AttackAction(id,'Full Moon Rondo'))){
   const freeSlots=Math.max(0,Math.min(p.bench.filter(x=>!occupied(x)&&x.cards.length===0).length,(ctx.stadium==='Sky Field'?8:5)-ctx.ownBench));
   const bodies=p.discard.cards.filter(c=>c.stage===Stage.BASIC&&Number(c.hp)<=90&&['Unown','Minior','Mimikyu'].includes(c.name)).sort((a,b)=>['Unown','Minior','Mimikyu'].indexOf(a.name)-['Unown','Minior','Mimikyu'].indexOf(b.name)).map(c=>({name:c.name,prizes:1}));
   const line=carrierPlan(ctx,bodies,freeSlots);
   if(line){
    const a=play(s,p,get(p,'Rescue Carrier'),board,'r30-v3-carrier-ko',{count:line.wanted.length,prize:line.plan.prize,terminal:line.plan.terminal});
    if(a){pending={kind:'carrier',wanted:line.wanted};return a}
   }
  }
  for(const plan of plans(ctx)){
   const key=JSON.stringify([plan.attacker,plan.target,plan.added,plan.fills]);
   if(failed.has(key))continue;
   let a;
   if(plan.fills.length){
    const i=p.bench.findIndex(x=>!occupied(x)&&x.cards.length===0);
    if(i>=0)a=play(s,p,get(p,plan.fills[0]),slot('b'+i),'r30-fill-exact-ko',{plan});
   }else if(plan.added.length){
    a=play(s,p,get(p,plan.added[0]),slot(plan.attacker),'r30-fund-exact-ko',{plan});
   }else if(plan.target!=='a'){
    if(get(p,'Guzma')){a=play(s,p,get(p,'Guzma'),board,'r30-gust-exact-ko',{plan});if(a)pending={kind:'gust',plan};}
    else if(get(p,'VS Seeker')){a=play(s,p,get(p,'VS Seeker'),board,'r30-recover-gust',{plan});if(a)pending={kind:'recover'};}
   }else if(plan.attacker!=='a'){
    a=emit(s,new RetreatAction(id,Number(plan.attacker.slice(1))),'r30-retreat-exact-ko',{plan});
   }else{
    const attack=new AttackAction(id,plan.attack);
    // Only defer a native-valid attack; replan from live state after the investment.
    if(beforeAttack&&valid(s,attack)){const investment=beforeAttack(s,p,{attack:plan.attack,terminal:plan.terminal,exactKO:true});if(investment)return investment}
    a=emit(s,attack,plan.attack==='Copycat'?'r30-v4-copycat-ko':'r30-exact-ko',{plan});
   }
   if(a)return a;
   failed.add(key);
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return original(s);
  if(lastTurn!==s.turn){lastTurn=s.turn;failed=new Set();}
  pending=null;
  return root(s,p)||original(s);
 };
 return audit;
}
module.exports={installRank30Tactics,sourceCost,ready,damage,plans,prizeValue,carrierPlan,publicCopycat};
