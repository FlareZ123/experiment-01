'use strict';
// Aichi #31 second source iteration: actual lock conversion, not access alone.
const path=require('node:path');
const {installRank31Pilot,prizes}=require('./agent10-rank31-source-pilot.cjs');
const CH='Chimecho CIN',GX='Gengar & Mimikyu-GX TEU',LA='Latias ex SSP',DU='Duskull PRE',DC='Dusclops PRE',DN='Dusknoir PRE',SH='Dusknoir BCR',K='Koffing CEC',U='Unown AOR',RA='Radiant Alakazam SIT';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=c=>c?.fullName??'',full=x=>name(pk(x)),rows=p=>[p.active,...p.bench].filter(pk);
const tele=c=>name(c)==='Telepath [P] Energy M3'||c?.name==='Telepathic Psychic Energy'||/^Telepathic Psychic Energy(?: |$)/.test(name(c));
const basicP=c=>c?.name==='Psychic Energy'||/^Psychic Energy(?: |$)/.test(name(c));
const psych=c=>tele(c)||basicP(c);
const lock=n=>n===CH||n===GX;
const hp=x=>Math.max(0,Number(pk(x)?.hp??0)+Number(x?.hpBonus??0)-Number(x?.damage??0));
function setupV2(pool,{second=false,active='',energy=false}={}){
 const score=c=>name(c)===GX?(second&&energy?115:95):name(c)===CH?100:name(c)===LA?80:name(c)===DU?60:name(c)===RA?40:name(c)===U?10:name(c)===K?0:20;
 const ordered=pool.slice().sort((a,b)=>score(b)-score(a));
 if(active)return ordered.filter(c=>[GX,CH,LA,DU,RA].includes(name(c))).slice(0,5);
 if(!ordered.length)return [];
 return [ordered[0],...ordered.slice(1).filter(c=>[GX,CH,LA,DU,RA].includes(name(c))).slice(0,5)];
}
function benchPriority(c,ctx){
 const n=name(c);
 if(n===LA)return ctx.needPivot&&!ctx.hasLatias?150:ctx.hasLatias?-50:60;
 if(n===CH)return !ctx.hasLock?140:ctx.hasChimecho?-50:40;
 if(n===GX)return !ctx.hasLock?130:ctx.hasGengar?-50:30;
 if(n===DU)return ctx.duskullCount<2?100:55;
 if(n===RA)return ctx.hasAlakazam?-50:45;
 if(n===U)return 10;
 return -100;
}
function roxieFuel(hand,{boardNames=[],deckCount=60,turn=1}={}){
 const count=n=>hand.filter(c=>name(c)===n).length;
 const score=c=>name(c)===K?120:name(c)===U?100:name(c)===SH?(count(SH)>1?55:-20):name(c)===DU?(boardNames.filter(n=>n===DU).length>=2?65:-30):name(c)===DC?(count(DC)>1?65:boardNames.includes(DU)?-25:25):name(c)===DN?(count(DN)>1?70:boardNames.includes(DU)||boardNames.includes(DC)?-25:20):name(c)===CH||name(c)===LA||name(c)===RA?-100:0;
 const sorted=hand.slice().sort((a,b)=>score(b)-score(a));
 const max=Math.min(2,Math.floor(deckCount/3));
 if(max<=0)return [];
 const safe=sorted.filter(c=>score(c)>=20);
 if(safe.length)return safe.slice(0,max);
 // One last-resort discard is preferable to a hopeless early turn, but
 // never sacrifice the unique lock, mobility or Alakazam as optional fuel.
 return turn<=4&&sorted.length&&score(sorted[0])>-30?[sorted[0]]:[];
}
function movementPlan(targets,{limit=2,blastBudget=0,ownPrizes=6,opponentPrizes=6}={}){
 const plans=[];
 for(const t of targets){
  if(t.hp<=0)continue;
  const donors=targets.filter(d=>d.key!==t.key&&d.damage>=10);
  const total=donors.reduce((n,d)=>n+d.damage,0);
  const needKO=t.hp;
  const needBlast=Math.max(0,t.hp-blastBudget);
  const ko=total>=needKO;
  const setup=!ko&&opponentPrizes>1&&blastBudget>0&&needBlast>0&&total>=needBlast&&(t.prizes>=2||t.prizes>=ownPrizes);
  if(!ko&&!setup)continue;
  const required=ko?needKO:needBlast;
  // Spoons cannot combine sources; Sinister Hand can repeat. For one
  // counter per activation, allow progress only if total transfer suffices.
  for(const d of donors){
   const n=Math.min(limit,Math.floor(d.damage/10),Math.ceil(required/10));
   if(limit>1&&n*10<required)continue;
   if(n>0)plans.push({from:d.key,to:t.key,n,ko,setup,prizes:t.prizes,remaining:t.hp,donorDamage:d.damage});
  }
 }
 return plans.sort((a,b)=>Number(b.ko)-Number(a.ko)||b.prizes-a.prizes||a.remaining-b.remaining||b.donorDamage-a.donorDamage)[0]??null;
}
function installRank31PilotV2(ai,seat,{convergent=false,effectGuard=false,abilityGuard=false}={}){
 const audit=installRank31Pilot(ai,seat,'lock-bomb',{abilityGuard});
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction,UseStadiumAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {MoveDamagePrompt}=native('game/store/prompts/move-damage-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {PokemonCard}=native('game/store/card/pokemon-card');
 const {Stage,CardTag}=native('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const slot=(p,x,side=PlayerType.BOTTOM_PLAYER)=>x===p.active?{player:side,slot:SlotType.ACTIVE,index:0}:{player:side,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const eligible=c=>c instanceof PokemonCard&&!c.hasTag(CardTag.POKEMON_GX)&&!c.hasTag(CardTag.POKEMON_EX);
 const basic=c=>c instanceof PokemonCard&&c.stage===Stage.BASIC;
 const find=(p,n)=>cards(p.hand).find(c=>name(c)===n||c.name===n);
 const free=p=>p.bench.find(x=>!pk(x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const energy=(s,x)=>cards(x?.energies).filter(c=>basicP(c)||(tele(c)&&stadium(s)!=='Temple of Sinnoh')).length;
 const present=(p,n)=>rows(p).some(x=>full(x)===n);
 const reserve=(p,n)=>rows(p).filter(x=>full(x)===n).length;
 let pending=null,turn=-1,treeTried=false,spoonsTried=false,attemptedMoves=new Set();
 function emit(s,a,why,extra={},next=null){
  try{if(ai.isValidAction(s,a)===true){pending=next;audit.push({turn:s.turn,kind:'v2-'+why,...extra});return a;}}catch{}
 }
 function answer(s,q,v,why,extra={}){
  try{if(q.validate(v,s)===true){audit.push({turn:s.turn,kind:'v2-'+why,...extra});return new ResolvePromptAction(q.id,v);}}catch{}
 }
 const put=(s,p,c,x,why,next=null)=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),x?slot(p,x):board),why,{card:name(c),target:x?full(x):undefined},next);
 function chooseBench(s,p,q,needPivot){
  const ctx={needPivot,hasLatias:present(p,LA),hasLock:rows(p).some(x=>lock(full(x))),hasChimecho:present(p,CH),hasGengar:present(p,GX),hasAlakazam:present(p,RA),duskullCount:reserve(p,DU)};
  const open=p.bench.filter(x=>!pk(x)).length;
  const opts=cards(q.cards).filter(basic).filter(c=>benchPriority(c,ctx)>0).sort((a,b)=>benchPriority(b,ctx)-benchPriority(a,ctx));
  for(let i=0;i<opts.length;i++)for(let j=i+1;j<opts.length&&open>=2;j++){
   const a=answer(s,q,[opts[i],opts[j]],'bench-search',{cards:[name(opts[i]),name(opts[j])],needPivot});if(a)return a;
  }
  for(const c of opts){const a=answer(s,q,[c],'bench-search',{cards:[name(c)],needPivot});if(a)return a;}
  return answer(s,q,[],'bench-search-empty');
 }
 function resolve(s,p,o,q){
  if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.cards===p.hand){
   const pool=cards(p.hand).filter(basic),active=full(p.active),second=s.activePlayer!==seat;
   const picks=setupV2(pool,{active,second,energy:cards(p.hand).some(psych)});
   for(let n=picks.length;n>=0;n--){const a=answer(s,q,picks.slice(0,n),'opening',{cards:picks.slice(0,n).map(name),activeAlready:!!active});if(a)return a;}
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
   // The genuine prompt exposes the source's physical cards only here.
   const needPivot=!!pending?.needPivot||!lock(full(p.active))&&p.bench.some(x=>lock(full(x))&&energy(s,x)>0);
   return chooseBench(s,p,q,needPivot);
  }
  if(q instanceof ChooseCardsPrompt&&name(q.sourceCard)==='Roxie CEC'&&q.cards===p.hand){
   const pay=roxieFuel(cards(p.hand).filter(eligible),{boardNames:rows(p).map(full),deckCount:cards(p.deck).length,turn:s.turn});
   if(pay.length){const a=answer(s,q,pay,'roxie-payment',{cards:pay.map(name)});if(a)return a;}
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&pending?.kind==='search'){
   const order=pending.wants;
   const opts=cards(q.cards).filter(c=>order.includes(name(c))||order.includes('basicP')&&basicP(c)).sort((a,b)=>order.indexOf(name(a))-order.indexOf(name(b)));
   for(const c of opts){const a=answer(s,q,[c],'search-pick',{card:name(c),wants:order});if(a)return a;}
   const a=answer(s,q,[],'search-empty',{wants:order});if(a)return a;
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&pending?.kind==='search'&&pending.quick){
   const pay=cards(p.hand).filter(c=>!(c instanceof PokemonCard)&&!psych(c)&&!['Roxie','Escape Rope','Rescue Carrier'].includes(c.name));
   for(const c of pay){const a=answer(s,q,[c],'quick-cost',{card:name(c)});if(a)return a;}
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.discard&&pending?.kind==='carrier'){
   const opts=cards(p.discard).filter(c=>[K,U].includes(name(c))).sort((a,b)=>Number(name(b)===K)-Number(name(a)===K));
   for(let i=0;i<opts.length;i++)for(let j=i+1;j<opts.length;j++){const a=answer(s,q,[opts[i],opts[j]],'recycle-fuel',{cards:[name(opts[i]),name(opts[j])]});if(a)return a;}
   for(const c of opts){const a=answer(s,q,[c],'recycle-fuel',{cards:[name(c)]});if(a)return a;}
  }
  if(q instanceof ChoosePokemonPrompt&&pending?.kind==='rope'){
   const t=p.bench.find(x=>full(x)===pending.target);
   if(t){const a=answer(s,q,[t],'rope-pivot',{target:full(t)});if(a)return a;}
  }
  if(pending?.kind==='tree'){
   if(q instanceof ChoosePokemonPrompt){
    for(const x of rows(p).filter(x=>full(x)===DU||full(x)===DC)){const a=answer(s,q,[x],'tree-host',{host:full(x)});if(a)return a;}
   }
   if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const order=present(p,SH)?[DC,DN,SH]:[DC,SH,DN];
    for(const n of order)for(const c of cards(q.cards).filter(c=>name(c)===n)){
     const a=answer(s,q,[c],'tree-evolve',{card:n});if(a)return a;
    }
    const a=answer(s,q,[],'tree-no-legal-target');if(a)return a;
   }
  }
  if(q instanceof MoveDamagePrompt&&pending?.kind==='move'){
   const plan=pending.plan,op=rows(o),from=op[plan.from],to=op[plan.to];
   if(from&&to){const moves=Array.from({length:plan.n},()=>({from:slot(o,from,PlayerType.TOP_PLAYER),to:slot(o,to,PlayerType.TOP_PLAYER)}));const a=answer(s,q,moves,'move-counters',{from:full(from),to:full(to),count:plan.n});if(a)return a;}
  }
 }
 for(const t of ai.tactics??[]){
  if(typeof t.useTactic!=='function')continue;
  const fn=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const a=fn(s,p,...args);
   if(p.id===id&&a instanceof UseAbilityAction&&['Painful Spoons','Sinister Hand'].includes(a.name))return undefined;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;treeTried=false;spoonsTried=false;attemptedMoves=new Set();}
  pending=null;
  const h=cards(p.hand),f=rows(p),op=rows(o),active=full(p.active),early=s.turn<=6;
  const oppMax=op.some(x=>/VMAX|VSTAR/.test(full(x)));
  // Use a real funded lock target. Prefer active lock, then Chimecho;
  // Gengar can still attack into Mimikyu unlike Pokemon V/ex.
  const target=lock(active)?p.active:p.bench.find(x=>full(x)===CH)??p.bench.find(x=>full(x)===GX);
  if(early&&target&&target!==p.active&&find(p,LA)&&free(p)){
   const a=put(s,p,find(p,LA),free(p),'bench-latias-pivot');if(a)return a;
  }
  if(early&&!target&&free(p)){
   const c=find(p,CH)??find(p,GX);
   if(c){const a=put(s,p,c,free(p),'bench-lock');if(a)return a;}
   if(h.some(psych)){
    const item=find(p,'Buddy-Buddy Poffin')??find(p,'Battle VIP Pass');
    if(item){const a=put(s,p,item,null,'search-lock-bench',{kind:'bench',needPivot:true});if(a)return a;}
    const search=find(p,'Fog Crystal')??find(p,'Quick Ball');
    if(search){const a=put(s,p,search,null,'search-lock-hand',{kind:'search',wants:[CH,GX,DU],quick:search.name==='Quick Ball'});if(a)return a;}
   }
  }
  if(target&&(early||full(target)===GX)){
   const n=full(target),required=n===GX&&(!early||p.usedGX||oppMax||s.turn>=4)?2:1,have=energy(s,target);
   if(have<required){
    const es=h.filter(psych).sort((a,b)=>stadium(s)==='Temple of Sinnoh'?Number(basicP(b))-Number(basicP(a)):Number(tele(b))-Number(tele(a)));
    for(const c of es){
     if(tele(c)&&stadium(s)==='Temple of Sinnoh')continue;
     const a=put(s,p,c,target,'fund-lock-target',{kind:'telepath',needPivot:target!==p.active});if(a)return a;
    }
    if(!es.length||es.every(tele)&&stadium(s)==='Temple of Sinnoh'){
     const fog=find(p,'Fog Crystal');
     if(fog){const a=put(s,p,fog,null,'find-psychic',{kind:'search',wants:['basicP']});if(a)return a;}
    }
   }
   if(target!==p.active&&energy(s,target)>=1){
    const a=emit(s,new RetreatAction(id,p.bench.indexOf(target)),'pivot-into-lock',{target:full(target)});if(a)return a;
    if(free(p)&&!present(p,LA)){
     const fog=find(p,'Fog Crystal')??find(p,'Quick Ball');
     if(fog){const a=put(s,p,fog,null,'find-latias',{kind:'search',wants:[LA],quick:fog.name==='Quick Ball'});if(a)return a;}
    }
    const rope=find(p,'Escape Rope');
    if(rope){const a=put(s,p,rope,null,'rope-lock-pivot',{kind:'rope',target:full(target)});if(a)return a;}
   }
  }
  // Recover Koffing to hand, not a gratuitous bench slot; one Supporter.
  const roxie=find(p,'Roxie'),supporterFree=p.supporterTurn!==s.turn;
  if(supporterFree&&roxie&&h.filter(c=>name(c)===K).length<2&&cards(p.discard).some(c=>name(c)===K)){
   const carrier=find(p,'Rescue Carrier');
   if(carrier){const a=put(s,p,carrier,null,'carrier-fuel',{kind:'carrier'});if(a)return a;}
  }
  if(supporterFree&&roxie){
   const pay=roxieFuel(h.filter(eligible),{boardNames:f.map(full),deckCount:cards(p.deck).length,turn:s.turn});
   if(pay.length){const a=put(s,p,roxie,null,'roxie-live-fuel',{kind:'roxie'});if(a)return a;}
  }
  if(supporterFree&&!roxie){
   const recv=find(p,'Random Receiver');
   if(recv){const a=put(s,p,recv,null,'receiver-roxie');if(a)return a;}
  }
  // Consume the actual Grand Tree action only if an evolution host exists.
  if(s.turn>=3&&f.some(x=>full(x)===DU||full(x)===DC)&&typeof UseStadiumAction==='function'){
   const tree=find(p,'Grand Tree')??find(p,'Great Tree SCR');
   if(stadium(s)!=='Grand Tree'&&tree){const a=put(s,p,tree,null,'play-tree');if(a)return a;}
   if(stadium(s)==='Grand Tree'&&!treeTried){
    treeTried=true;const a=emit(s,new UseStadiumAction(id),'use-tree',{}, {kind:'tree'});if(a)return a;
   }
  }
  const protectedRows=abilityGuard?require('./agent10-rank31-ability-protection.cjs').nativeProtection(op,stadium(s)):[];
  const targets=op.map((x,key)=>({key,hp:hp(x),damage:x.damage??0,prizes:prizes(pk(x)),...(effectGuard?{protected:abilityGuard?protectedRows[key]:toolCards(x).some(c=>c.name==='Stealthy Hood')}: {})}));
  const blastBudget=o.getPrizeLeft()>1&&f.length>1?Math.max(0,...p.bench.map(x=>full(x)===DN?130:full(x)===DC?50:0)):0;
  for(const x of f.filter(x=>full(x)===SH||full(x)===RA)){
   if(full(x)===RA&&spoonsTried)continue;
   const plan=(convergent?require('./agent10-rank31-convergent-movement.cjs').convergentMovementPlan:movementPlan)(targets,{limit:full(x)===RA?2:1,blastBudget,ownPrizes:p.getPrizeLeft(),opponentPrizes:o.getPrizeLeft(),excludeProtectedReady:abilityGuard});
   if(!plan)continue;
   const fingerprint=JSON.stringify([full(x),targets,plan]);
   if(effectGuard&&attemptedMoves.has(fingerprint)){audit.push({turn:s.turn,kind:'v5-no-progress-stop',from:plan.from,to:plan.to});continue;}
   const ability=full(x)===RA?'Painful Spoons':'Sinister Hand';
   if(full(x)===RA)spoonsTried=true;
   const a=emit(s,new UseAbilityAction(id,ability,slot(p,x)),'concentrate-counters',{ability,...plan},{kind:'move',plan});if(a){if(effectGuard)attemptedMoves.add(fingerprint);return a;}
  }
  return old(s);
 };
 return audit;
}
module.exports={tele,basicP,psych,setupV2,benchPriority,roxieFuel,movementPlan,installRank31PilotV2};
