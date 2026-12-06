'use strict';
// A single-prize, immediate Psychic acceleration / pressure alternative.
// No opponent hand/deck, own hidden deck order, or rank/seed is consulted.
const path=require('node:path');
const BIRD='Galarian Articuno EVS',CLEF="Lillie's Clefairy ex JTG",V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function cost(stadium){return 3-Number(stadium==='Dimension Valley')+Number(stadium.startsWith('Wondrous Labyrinth'));}
function projection({active,dragon,fairy,remaining,reduction=0,prevented=false,otherModifier=false}){
 if(prevented||otherModifier||!(remaining>0))return null;
 const damage=Math.max(0,120*(active&&dragon&&fairy?2:1)-Math.max(0,reduction));
 return {damage,lethal:damage>=remaining};
}
function chargeCount({held,manual,attackRoute,attackCost,existing=0}){
 if(!Number.isInteger(held)||held<0)return 0;
 const deficit=Math.max(0,attackCost-existing);
 if(attackRoute&&deficit<=2&&held>=deficit)return Math.min(2,held);
 // Keep one physical hand Energy for the ordinary attachment, unless the
 // immediate attack has an exactly funded route. Two attached plus a third
 // manual are a distinct route; one card cannot do both jobs.
 if(attackRoute&&deficit===3&&manual&&held>=3)return 2;
 return Math.min(2,Math.max(0,held-Number(manual)));
}
function immediate({held,manual,stadium,pivot,attackAllowed,lethal,abilityLive}){
 return pivot&&attackAllowed&&lethal&&abilityLive&&held>=cost(stadium)&&cost(stadium)<=2+Number(manual);
}
function pickTarget(targets){
 return targets.filter(x=>x.projection?.lethal).sort((a,b)=>b.prizes-a.prizes||Number(b.active)-Number(a.active)||b.pressure-a.pressure||a.index-b.index)[0]??null;
}
function installArticuno(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const held=p=>cards(p.hand).filter(c=>c.name==='Psychic Energy').length;
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const qvalid=(q,x,s)=>{try{return q.validate(x,s)===true}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}return null;};
 const play=(s,p,n,t,why)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const hasPower=(x,n)=>pk(x)?.powers?.some(q=>q.name===n);
 const broadLock=(s,p,o,stadium=st(s))=>stadium==='Silent Lab'||hasPower(p.active,'Mischievous Lock')||hasPower(o.active,'Mischievous Lock')||hasPower(o.active,'Neutralizing Gas')||[...rows(p),...rows(o)].some(x=>hasPower(x,'Power of Alchemy')||hasPower(x,'Garbotoxin')&&toolCards(x).length>0);
 const fairy=(s,p,o,stadium=st(s))=>rows(p).some(x=>full(x)===CLEF)&&!broadLock(s,p,o,stadium)&&stadium!=='Path to the Peak'&&!hasPower(o.active,'Initialization');
 function freePivot(s,p,o,stadium=st(s)){
  const a=pk(p.active);if(!a||p.retreatedTurn===s.turn||p.active.asleep||p.active.paralyzed)return false;
  if((a.retreat??[]).length===0)return true;
  if(a.stage===Stage.BASIC&&rows(p).some(x=>pk(x)?.name==='Latias ex')&&!broadLock(s,p,o,stadium)&&stadium!=='Path to the Peak'&&!hasPower(o.active,'Initialization'))return true;
  return stadium!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name==='Float Stone')&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
 }
 const remaining=x=>(Number(pk(x)?.hp)||Infinity)+Math.max(0,Number(x.hpBonus)||0)-(Number(x.damage)||0);
 const safeTools=x=>toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses','Stealthy Hood'].includes(c.name));
 const prizes=x=>/VMAX|TAG TEAM|&.*-GX|Mega .* ex/.test(pk(x)?.name??'')?3:/ V(?:STAR)?$| ex$|-GX$/.test(pk(x)?.name??'')?2:1;
 function targetRows(s,p,o,stadium=st(s)){
  const benchGuard=rows(o).some(x=>['Wave Veil','Bench Barrier','Flower Curtain','Sky Pillar'].some(n=>hasPower(x,n))&&pk(x)?.name!=='Mimikyu');
  return [{x:o.active,active:true,index:-1},...o.bench.map((x,index)=>({x,active:false,index}))].filter(r=>pk(r.x)).map(r=>{
   const name=pk(r.x).name,dragon=/^Regidrago V(?:STAR)?$/.test(name);
   const otherModifier=!safeTools(r.x)||(!r.active&&benchGuard)||(!dragon&&r.active&&(pk(r.x)?.resistance??[]).length>0);
   return {...r,prizes:prizes(r.x),pressure:dragon?100:/(Budew|Dedenne|Crobat|Squawkabilly|Tapu Lele)/.test(name)?50:0,
    projection:projection({active:r.active,dragon,fairy:fairy(s,p,o,stadium)&&!r.x.noWeaknessNextTurn&&!toolCards(r.x).some(c=>c.name==='Stealthy Hood'),remaining:remaining(r.x),reduction:Number(r.x.damageReductionNextTurn)||0,prevented:!!r.x.preventDamageNextTurn,otherModifier})};
  });
 }
 function existingLethal(s,p,o){
  if(!pk(o.active)||!safeTools(o.active)||o.active.preventDamageNextTurn)return false;
  const name=full(p.active),opp=pk(o.active).name,dragon=/^Regidrago V(?:STAR)?$/.test(opp);
  if(!dragon||!fairy(s,p,o)||o.active.noWeaknessNextTurn||toolCards(o.active).some(c=>c.name==='Stealthy Hood'))return false;
  const energy=rows(p).reduce((n,x)=>n+nP(x),0);
  const a=name===CLEF?['Full Moon Rondo',20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length)]:name===MAX?['Max Geist',10+30*energy]:name==='Latias ex SSP'?['Eon Blade',200]:null;
  return !!a&&2*a[1]-(Number(o.active.damageReductionNextTurn)||0)>=remaining(o.active)&&valid(s,new AttackAction(id,a[0]));
 }
 let pending=null,turn=-1,tried=new Set();
 const canAttack=s=>s.turn>1;
 function getPlan(s,p,o){
  const here=st(s),valley=hand(p,'Dimension Valley');
  const canValley=here!=='Dimension Valley'&&here!=='Temple of Sinnoh'&&p.bench.filter(pk).length<=5&&o.bench.filter(pk).length<=5&&!!valley&&valid(s,new PlayCardAction(id,cards(p.hand).indexOf(valley),board));
  const possibleStadium=canValley?'Dimension Valley':here;
  const forStadium=stadium=>{
   const t=pickTarget(targetRows(s,p,o,stadium)),pivot=full(p.active)===BIRD||freePivot(s,p,o,stadium),live=!broadLock(s,p,o,stadium);
   return {t,pivot,live,direct:immediate({held:held(p),manual:manual(s,p),stadium,pivot,attackAllowed:canAttack(s),lethal:!!t,abilityLive:live})};
  };
  const actual=forStadium(here),possible=forStadium(possibleStadium);
  return {...possible,actual,possibleStadium,canValley};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='bird'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
    const plan=getPlan(s,p,o),n=chargeCount({held:held(p),manual:manual(s,p),attackRoute:plan.direct,attackCost:cost(plan.possibleStadium)});
    audit.push({turn,why:'cruel-charge-confirm',count:n});if(!n)pending=null;
    return new ResolvePromptAction(q.id,n>0);
   }
   if(pending?.kind==='bird'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_ATTACH){
    const plan=getPlan(s,p,o),n=chargeCount({held:held(p),manual:manual(s,p),attackRoute:plan.direct,attackCost:cost(plan.possibleStadium)});
    const es=cards(q.cards).filter(c=>c.name==='Psychic Energy');pending=null;
    for(let i=Math.min(n,es.length);i>=0;i--)if(qvalid(q,es.slice(0,i),s)){audit.push({turn,why:'cruel-charge-choice',count:i});return new ResolvePromptAction(q.id,es.slice(0,i));}
   }
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=null;const c=cards(q.cards).find(c=>c.fullName===BIRD&&qvalid(q,[c],s));
    if(c){audit.push({turn,why:'bird-fog-result'});return new ResolvePromptAction(q.id,[c]);}
   }
   if(pending?.kind==='letter'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    pending=null;const es=cards(q.cards).filter(c=>c.name==='Psychic Energy');
    for(let i=Math.min(2,es.length);i>=0;i--)if(qvalid(q,es.slice(0,i),s)){audit.push({turn,why:'bird-letter-result',count:i});return new ResolvePromptAction(q.id,es.slice(0,i));}
   }
   if(pending?.kind==='attack'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_DAMAGE){
    const preferred=pending;pending=null;
    // The target may be recomputed after native pre-damage effects, but never
    // replaced by a hidden or invalid choice. Prefer the already planned KO.
    const all=targetRows(s,p,o).filter(r=>qvalid(q,[r.x],s));
    const r=all.find(r=>r.active===preferred.active&&r.index===preferred.index&&r.projection?.lethal)||pickTarget(all);
    if(r){audit.push({turn,why:'psylaser-target',name:pk(r.x)?.name,active:r.active,damage:r.projection.damage});return new ResolvePromptAction(q.id,[r.x]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const plan=getPlan(s,p,o),existing=existingLethal(s,p,o);
  const free=p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
  const birdRows=[{x:p.active,active:true,index:0},...p.bench.map((x,index)=>({x,active:false,index}))].filter(r=>full(r.x)===BIRD);
  const techInHand=!!hand(p,BIRD),fog=!!hand(p,'Fog Crystal'),letter=!!hand(p,"Professor's Letter");
  if(canAttack(s)&&plan.t&&!existing){
   // First consume an already established bird if it has a legal KO route.
   for(const r of birdRows){
    if(plan.canValley&&!plan.actual.t&&plan.t&&nP(r.x)+Number(manual(s,p)&&held(p)>0)>=cost('Dimension Valley')){const a=play(s,p,'Dimension Valley',board,'bird-valley-unlock');if(a)return a;}
    if(!plan.actual.t)continue;
    const pivot=r.active||freePivot(s,p,o);
    if(!pivot)continue;
    const c=cost(st(s)),e=nP(r.x),need=Math.max(0,c-e);
    if(need>0&&plan.canValley&&cost('Dimension Valley')<=e+Number(manual(s,p)&&held(p)>0)){
     const a=play(s,p,'Dimension Valley',board,'bird-valley-existing');if(a)return a;
    }
    if(need===1&&manual(s,p)&&held(p)){
     const a=play(s,p,'Psychic Energy',target(r.active?SlotType.ACTIVE:SlotType.BENCH,r.index),'bird-manual');if(a)return a;
    }
    if(need===0){
     if(r.active){const a=emit(s,new AttackAction(id,'Psylaser'),'psylaser-attack',{target:pk(plan.actual.t.x)?.name,projected:plan.actual.t.projection.damage});if(a){pending={kind:'attack',active:plan.actual.t.active,index:plan.actual.t.index};return a;}}
     else{const a=emit(s,new RetreatAction(id,r.index),'bird-pivot');if(a)return a;}
    }
   }
   // Establish a fresh self-funded one-prize attacker only with a real
   // target, open Bench, pivot, and physical Energy supply.
   if(free>=0&&plan.live&&plan.pivot&&!birdRows.length&&(techInHand||fog)){
    const c=cost(plan.possibleStadium);
    if(held(p)<c&&letter&&!p.cannotPlayItemCards&&c<=2+Number(manual(s,p))&&!tried.has('letter')){
     tried.add('letter');const a=play(s,p,"Professor's Letter",board,'bird-letter');if(a){pending={kind:'letter'};return a;}
    }
    if(plan.direct){
     if(plan.canValley&&!plan.actual.direct){const a=play(s,p,'Dimension Valley',board,'bird-valley');if(a)return a;return old(s);}
     if(techInHand){const a=play(s,p,BIRD,target(SlotType.BENCH,free),'bird-deploy-for-ko');if(a){pending={kind:'bird'};return a;}}
     if(fog&&!tried.has('fog')&&!p.cannotPlayItemCards){tried.add('fog');const a=play(s,p,'Fog Crystal',board,'bird-fog');if(a){pending={kind:'fog'};return a;}}
    }
   }
  }
  // Bank extra energy for Max Geist, without stealing the core's manual
  // attachment or using the last Bench slot. This is not a Psylaser claim.
  if(turn<=5&&free>=0&&p.bench.filter(pk).length<(st(s)==='Sky Field'?7:4)&&!birdRows.length&&techInHand&&!broadLock(s,p,o)&&held(p)>=2+Number(manual(s,p))&&rows(p).some(x=>full(x)===V||full(x)===MAX)&&!existing){
   const a=play(s,p,BIRD,target(SlotType.BENCH,free),'bird-bank-energy');if(a){pending={kind:'bird'};return a;}
  }
  const a=old(s);
  // A generic play of Articuno still owns its immediate optional trigger.
  // Never respond to an unrelated confirmation or choice.
  if(a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.fullName===BIRD)pending={kind:'bird'};
  if(a?.constructor.name==='AttackAction'&&full(p.active)===BIRD){const t=pickTarget(targetRows(s,p,o));if(t)pending={kind:'attack',active:t.active,index:t.index};}
  return a;
 };
 return audit;
}
module.exports={BIRD,cost,projection,chargeCount,immediate,pickTarget,installArticuno};
