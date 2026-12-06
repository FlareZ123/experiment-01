'use strict';
// Hand parity and scarce-connector plan: no concealed opponent card identities.
const N={"B":"Iron Boulder","C":"Lillie's Clefairy ex","L":"Latias ex","E":"Psychic Energy","D":"Dimension Valley","R":"Float Stone","F":"Fog Crystal","J":"Judge","W":"Tapu Lele-GX","V":"VS Seeker"};
function planRoute(x){
 const h=x.hand??{},d=x.stock??{},out=[];
 if(x.blocked||x.remaining<=0||x.remaining>340-Math.max(0,x.reduction??0)||x.attackLocked)return null;
 for(const valley of [false,true]){
  if(valley&&(!x.canValley||x.valleyLive))continue;
  if(x.fairyStadiumBlocked&&!valley)continue;
  const cost=x.valleyLive||valley?1:2+Number(x.labyrinth);
  const energy=Math.max(0,cost-(x.energy??0));
  if(energy>1||energy&&!x.manual)continue;
  for(const pivot of x.active?['active']:['free','float','latias']){
   if(pivot==='free'&&!(x.freePivot||valley&&x.valleyFreePivot))continue;
   if(pivot==='float'&&!x.canFloat)continue;
   if(pivot==='latias'&&(!x.canLatias||x.fairyStadiumBlocked&&!valley))continue;
   const core={B:Number(!x.active&&!x.benched),C:Number(!x.fairy),L:Number(pivot==='latias'),D:Number(valley),R:Number(pivot==='float'),E:energy};
   const slots=core.B+core.C+core.L;
   if(slots>(valley?x.valleySlots:x.slots))continue;
   const post=x.handSize-slots-core.D-core.R-core.E;
   if(post<0)continue;
   for(const parity of ['natural','judge','vs','lele']){
    const req={...core};
    if(parity==='natural'&&post!==x.oppHand)continue;
    if(parity!=='natural'&&(!x.support||x.oppAvailable<4))continue;
    if(parity==='judge')req.J=1;
    if(parity==='vs'){if(!x.items||!x.judgeDiscard)continue;req.V=1;}
    if(parity==='lele'){
     if(!x.leleLive||x.fairyStadiumBlocked&&!valley||!d.J||slots+1>(valley?x.valleySlots:x.slots))continue;
     req.W=1;
    }
    const missing=[];
    let impossible=false;
    for(const [k,n] of Object.entries(req)){
     const deficit=Math.max(0,n-(h[k]??0));
     if(!deficit)continue;
     if(!['B','C','L','E','W'].includes(k)||!x.items||deficit>(d[k]??0)){impossible=true;break;}
     for(let i=0;i<deficit;i++)missing.push(k);
    }
    if(impossible||missing.length>(h.F??0))continue;
    if(parity!=='natural'&&x.deckCount+post-missing.length-1<4)continue;
    const steps=missing.map(k=>({kind:'fog',want:k}));
    if(core.D)steps.push({kind:'valley'});
    if(core.C)steps.push({kind:'bench',key:'C'});
    if(core.B)steps.push({kind:'bench',key:'B'});
    if(core.L)steps.push({kind:'bench',key:'L'});
    if(core.R)steps.push({kind:'float'});
    if(core.E)steps.push({kind:'energy'});
    if(!x.active)steps.push({kind:'retreat'});
    if(parity==='vs')steps.push({kind:'vs'});
    if(parity==='lele')steps.push({kind:'lele'});
    if(parity!=='natural')steps.push({kind:'judge'});
    steps.push({kind:'attack'});
    // Prefer already available attacker, conserve support and Bench, then
    // fewer connectors. Judge's disruption is not assumed to be positive.
    const score=missing.length*1.1+core.D*1.2+core.R*1.3+core.E*.7+slots*1.5+(parity==='natural'?0:parity==='judge'?2.5:parity==='vs'?3.5:5);
    out.push({steps,score,parity,energyCost:cost,projectedDamage:340-Math.max(0,x.reduction??0),benchSlots:slots+Number(parity==='lele')});
   }
  }
 }
 return out.sort((a,b)=>a.score-b.score||a.steps.length-b.steps.length)[0]??null;
}
function installParityBoulder(ai,seat,manifest){
 const path=require('node:path');
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,CardType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
 const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name===N.E).length;
 const key=c=>Object.keys(N).find(k=>N[k]===c?.name),counts=xs=>{const h={};for(const c of xs){const k=key(c);if(k)h[k]=(h[k]??0)+1;}return h;};
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const get=(p,k)=>cards(p.hand).find(c=>c.name===N[k]);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const qvalid=(s,q,a)=>{try{return q.validate(a,s)===true}catch{return false}};
 const safeTools=new Set(['Forest Seal Stone','Float Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses']);
 const totals=counts(manifest.cards.flatMap(c=>Array(c.count).fill(c)));
 let turn=-1,pending=null,failed=false,steps=0,missing=new Set();
 function stock(p){
  const visible=new Set([...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...cards(p.stadium),...cards(p.supporter)]);
  for(const r of rows(p))for(const c of [...cards(r),...cards(r.energies),...toolCards(r)])visible.add(c);
  const used=counts([...visible]);
  return Object.fromEntries(Object.keys(N).map(k=>[k,missing.has(k)?0:Math.max(0,(totals[k]??0)-(used[k]??0))]));
 }
 function free(s,p){return p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);}
 function emit(s,a,why,extra={},continuation=null){
  if(!valid(s,a))return null;
  pending=continuation;steps++;
  audit.push({turn:s.turn,why,...extra});
  return a;
 }
 function play(s,p,k,t,why,continuation=null){
  const c=get(p,k);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.name},continuation);
 }
 function publicContext(s,p,o,r){
  const stadium=st(s),target=o.active;
  const broad=[p.active,o.active].some(x=>['Klefki','Galarian Weezing','Iron Thorns ex'].includes(name(x)))||
    [...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
  const tools=toolCards(p.active),toolLive=stadium!=='Jamming Tower'&&!s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)&&!toolCards(target).some(c=>c.name==='Tool Jammer');
  const fairyStadiumBlocked=['Silent Lab','Path to the Peak'].includes(stadium);
  const canValley=stadium!=='Dimension Valley'&&stadium!=='Temple of Sinnoh'&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&p.bench.filter(pk).length<=5&&o.bench.filter(pk).length<=5&&!s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0);
  const basic=pk(p.active)?.stage===Stage.BASIC;
  const canRetreat=p.retreatedTurn!==s.turn&&!p.active.asleep&&!p.active.paralyzed&&!p.active.cannotRetreat&&!p.cannotRetreat;
  const latias=rows(p).some(x=>name(x)===N.L);
  const printedFree=Array.isArray(pk(p.active)?.retreat)&&pk(p.active).retreat.length===0;
  const float=toolLive&&tools.some(c=>c.name==='Float Stone');
  const freePivot=canRetreat&&(printedFree||float||basic&&latias&&!fairyStadiumBlocked);
  const valleyFreePivot=canRetreat&&(printedFree||float||basic&&latias);
  const active=r?.x===p.active,benched=!!r&&!active;
  // Do not infer the contents of either deck or opposing hand. Only public
  // cardinalities and actor-visible cards are consumed here.
  const handSize=cards(p.hand).length,oppHand=cards(o.hand).length;
  return {hand:counts(cards(p.hand)),stock:stock(p),active,benched,energy:r?nP(r.x):0,handSize,oppHand,deckCount:cards(p.deck).length,oppAvailable:cards(o.deck).length+oppHand,
   remaining:(pk(target)?.hp??Infinity)+Math.max(0,target.hpBonus??0)-(target.damage??0),
   reduction:Math.max(0,Number(target.damageReductionNextTurn)||0),
   blocked:broad||!/^Regidrago V(?:STAR)?$/.test(name(target)??'')||!pk(target)?.cardType?.includes(CardType.DRAGON)||
    !!target.noWeaknessNextTurn||!!target.preventDamageNextTurn||toolCards(target).some(c=>!safeTools.has(c.name))||
    s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)||p.coinFlipCancelTrainerPlayTurnsRemaining>0,
   attackLocked:!!p.cannotAttackTurnsRemaining||!!p.cannotAttackMaxEnergyTurnsRemaining||!!p.attackPowerSuppressions?.length||
    !!(r?.x?.attackDamageReductionNextTurn||r?.x?.damageReductionOnAttack||r?.x?.confused||r?.x?.asleep||r?.x?.paralyzed),
   fairy:rows(p).some(x=>name(x)===N.C),fairyStadiumBlocked,valleyLive:stadium==='Dimension Valley',canValley,
   labyrinth:stadium.startsWith('Wondrous Labyrinth'),slots:(stadium==='Sky Field'?8:5)-p.bench.filter(pk).length,valleySlots:5-p.bench.filter(pk).length,
   manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,items:!p.cannotPlayItemCards,support:p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,
   judgeDiscard:cards(p.discard).some(c=>c.name===N.J),leleLive:!broad&&!p.cannotPlayPokemonCards&&!p.cannotPlayPokemonWithAbilities,
   freePivot,valleyFreePivot,canFloat:canRetreat&&toolLive&&!p.cannotPlayToolCards&&!tools.length,
   canLatias:canRetreat&&basic&&!latias&&!p.cannotPlayPokemonCards&&!p.cannotPlayPokemonWithAbilities};
 }
 function alreadyLethal(s,p,o,x){
  if(!x.fairy||x.fairyStadiumBlocked)return false;
  const a=name(p.active),field=rows(p).reduce((n,r)=>n+nP(r),0);
  let base=0,attack='';
  if(a===N.C){base=20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length);attack='Full Moon Rondo';}
  if(a==='Shadow Rider Calyrex VMAX'){base=10+30*field;attack='Max Geist';}
  if(a===N.L){base=200;attack='Eon Blade';}
  if(a==='Trevenant & Dusknoir-GX'){base=150;attack='Night Watch';}
  return !!attack&&2*base-x.reduction>=x.remaining&&valid(s,new AttackAction(id,attack));
 }
 function resolve(s,p,q){
  if(!pending)return null;
  const z=pending;
  if(z.kind==='lele'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&qvalid(s,q,true))return new ResolvePromptAction(q.id,true);
  if(!(q instanceof ChooseCardsPrompt))return null;
  const from=z.kind==='vs'?p.discard:p.deck;
  if(q.cards!==from||q.message!==GameMessage.CHOOSE_CARD_TO_HAND)return null;
  const wanted=z.kind==='fog'?z.want:'J';
  const c=cards(q.cards).find(c=>c.name===N[wanted]&&qvalid(s,q,[c]));
  pending=null;
  if(c){audit.push({turn:s.turn,why:'parity-search-settled',kind:z.kind,card:N[wanted]});return new ResolvePromptAction(q.id,[c]);}
  missing.add(wanted);failed=true;
  audit.push({turn:s.turn,why:'parity-search-miss',kind:z.kind,want:N[wanted]});
  if(qvalid(s,q,[]))return new ResolvePromptAction(q.id,[]);
  return null;
 }
 function fallback(s,p,o){
  const a=old(s);
  // A technically offered attack is not a successful attack. Do not select
  // Adjusted Horn when its explicit printed hand condition is false.
  if(a?.constructor.name==='AttackAction'&&a.attackName==='Adjusted Horn'&&cards(p.hand).length!==cards(o.hand).length){
   const b=new PassTurnAction(id);if(valid(s,b)){audit.push({turn:s.turn,why:'parity-failed-attack-avoided'});return b;}
  }
  return a;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=false;steps=0;missing=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return old(s);
  if(pending){pending=null;failed=true;}
  if(failed||steps>=15)return fallback(s,p,o);
  const loc=[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>name(r.x)===N.B);
  const options=[];
  for(const r of [...loc,null]){
   const x=publicContext(s,p,o,r);
   if(x.blocked||alreadyLethal(s,p,o,x))continue;
   if(!r&&p.cannotPlayPokemonCards||!x.fairy&&(p.cannotPlayPokemonCards||p.cannotPlayPokemonWithAbilities))continue;
   const plan=planRoute(x);
   if(plan)options.push({r,x,plan});
  }
  options.sort((a,b)=>a.plan.score-b.plan.score);
  const best=options[0];
  if(!best)return fallback(s,p,o);
  const {r,x,plan}=best,z=plan.steps[0];
  let a=null;
  if(z.kind==='fog')a=play(s,p,'F',board,'parity-fog',{kind:'fog',want:z.want});
  if(z.kind==='valley')a=play(s,p,'D',board,'parity-valley');
  if(z.kind==='bench'&&free(s,p)>=0)a=play(s,p,z.key,tgt(SlotType.BENCH,free(s,p)),'parity-bench');
  if(z.kind==='float')a=play(s,p,'R',tgt(SlotType.ACTIVE),'parity-float');
  if(z.kind==='energy'&&r)a=play(s,p,'E',r.t,'parity-energy');
  if(z.kind==='retreat'&&r&&r.x!==p.active)a=emit(s,new RetreatAction(id,r.t.index),'parity-retreat');
  if(z.kind==='vs')a=play(s,p,'V',board,'parity-vs',{kind:'vs'});
  if(z.kind==='lele'&&free(s,p)>=0)a=play(s,p,'W',tgt(SlotType.BENCH,free(s,p)),'parity-lele',{kind:'lele'});
  if(z.kind==='judge'&&r?.x===p.active&&x.energy>=plan.energyCost&&valid(s,new AttackAction(id,'Adjusted Horn')))a=play(s,p,'J',board,'parity-judge');
  if(z.kind==='attack'&&r?.x===p.active&&x.handSize===x.oppHand&&x.fairy&&!x.fairyStadiumBlocked)a=emit(s,new AttackAction(id,'Adjusted Horn'),'parity-attack',{damage:plan.projectedDamage,remaining:x.remaining,handCount:x.handSize});
  if(a)return a;
  failed=true;
  audit.push({turn:s.turn,why:'parity-unavailable-native-action',kind:z.kind});
  return fallback(s,p,o);
 };
 return audit;
}
module.exports={N,planRoute,installParityBoulder};
