'use strict';
// v13 actor-visible resource, Wonder Tag and mobility plan; no hidden zone scoring.
function toolCards(slot){return Array.isArray(slot?.tools)?slot.tools:slot?.tools?.cards??[];}
function controlResourceProtected(c,early=false){return early&&['Penny','Prime Catcher','Switch','Switch Cart','Tate & Liza','Cassius',"Boss's Orders",'Girafarig','Latias ex','Forest Seal Stone'].includes(c?.name)||new Set(['Field Blower','VS Seeker','Guzma','Stealthy Hood','Float Stone','Night Stretcher','Dimension Valley','Marshadow',"Lillie's Determination",'Iono','Psychic Energy','Shadow Rider Calyrex V','Shadow Rider Calyrex VMAX']).has(c?.name)||c?.fullName==='Mimikyu PAL';}
function discardPriority(c,hand,early=false){if(controlResourceProtected(c,early))return -Infinity;if(['Dialga-GX','Mimikyu GRI','Battle Compressor','Unfair Stamp','Raihan','Teammates'].includes(c.name)||c.fullName==='Mimikyu GRI')return 80;if(hand.filter(x=>x.name===c.name).length>=2)return 70;if(c.name==='Trevenant & Dusknoir-GX')return 35;if(c.name==='Tapu Lele-GX'||c.name==='Latias ex'||c.name==='Girafarig')return 5;return 20;}
function controlAttackEstimate({attacker,energy,psychic,fieldPsychic,targetEnergy,targetHP,weaknessMultiplier=1,weaknessAdd=0,resistance=0,wall=false,stadium='',benchCount}) {
 const valley=stadium==='Dimension Valley'?1:0,lab=stadium.startsWith('Wondrous Labyrinth')?1:0;
 let attack,damage,need,required,counters=false,ignoreWR=false;
 switch(attacker){
 case 'Shadow Rider Calyrex VMAX CRE':attack='Max Geist';damage=10+30*fieldPsychic;need=3-valley+lab;required=0;if(wall)damage=0;break;
 case "Lillie's Clefairy ex JTG":if(!Number.isInteger(benchCount))return null;attack='Full Moon Rondo';damage=20+20*benchCount;need=2-valley+lab;required=1;if(wall)damage=0;break;
 case 'Mimikyu PAL':attack='Ghost Eye';damage=70;need=2-valley+lab;required=1;counters=true;break;
 case 'Tapu Lele-GX GRI':attack='Energy Drive';damage=20*(energy+targetEnergy);need=2-valley+lab;required=0;ignoreWR=true;break;
 case 'Trevenant & Dusknoir-GX SMP':attack='Night Watch';damage=150;need=3+lab;required=3;break;
 case 'Girafarig LOT':attack='Mind Shock';damage=70;need=3-valley+lab;required=0;ignoreWR=true;break;
 default:return null;
 }
 if(damage>0&&!counters&&!ignoreWR)damage=Math.max(0,damage*weaknessMultiplier+weaknessAdd-resistance);
 const ready=energy>=need&&psychic>=required,ko=damage>=targetHP&&targetHP>0;
 return {attack,damage,ready,ko,need,required};
}
// v14 uses the actual pinned tactic and Tool host contracts. v13 remains unchanged.
function controlItemEligible(c,hand,early=false){
 if(['VS Seeker','Field Blower'].includes(c?.name))return false;
 return c?.name!=='Mysterious Treasure'||hand.some(x=>x!==c&&!controlResourceProtected(x,early)&&x.name!=='Forest Seal Stone');
}
function forestSealHost(c,validTags){return !!c&&Array.isArray(c.tags)&&c.tags.some(t=>validTags.includes(t));}
function usefulStallAttack(e){return !!e&&e.damage>=70&&e.ready;}
const packageResources=new Set(['Prime Catcher','Switch','Penny']);
function mobilitySearchOrder({deck,hand,prizes,refillInDiscard=false,refillUnseen=[],held=[],unseen=[],payableHood=false,clearTool=false,gust=false,terminalGust=false,directSwitch=false,basicPickup=false,needEnergy=false}) {
 const wanted=[],add=n=>{if(unseen.includes(n)&&!held.includes(n)&&!wanted.includes(n))wanted.push(n)};
 // The refill route must include the search's one-card reduction in deck.
 const refillDraw=Math.min(prizes,6),refillGain=hand-refillDraw-1;
 const emergency=deck<=8&&refillGain>=2;
 if(terminalGust){add('Prime Catcher');if(gust){add('Guzma');add('VS Seeker');}}
 if(directSwitch){add('Switch');if(basicPickup)add('Penny');}
 if(payableHood){if(clearTool)add('Field Blower');add('Stealthy Hood');}
 if(emergency){if(refillInDiscard)add('VS Seeker');for(const n of refillUnseen)add(n);}
 if(gust){add('Prime Catcher');add('Guzma');add('VS Seeker');}
 if(clearTool)add('Field Blower');
 add('Stealthy Hood');
 if(needEnergy)add('Psychic Energy');
 return wanted;
}
function v15Protected(c,early=false){return controlResourceProtected(c,early)||packageResources.has(c?.name)||c?.name==='Forest Seal Stone';}
const path=require('node:path');
const {controlSeen,refillChoice,earlyControlSeen}=require('./agent48-stall-resilience.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function installControlMobility(ai,seat,{v14=false,v15=false,deckIds=[]}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
 const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const {CardType,CardTag,TrainerType,Stage}=engine('game/store/card/card-types');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const card=s=>s?.getPokemonCard?.(),name=s=>card(s)?.fullName;
 const cards=x=>x?.cards??[],nP=s=>cards(s?.energies).filter(c=>c.name==='Psychic Energy').length;
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const own=p=>[p.active,...p.bench].filter(x=>card(x));
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const hasTool=(x,n)=>toolCards(x).some(c=>c.name===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
 const hp=x=>Math.max(0,(card(x)?.hp??0)+(x?.hpBonus??0)-(x?.damage??0));
 const prizes=x=>/Pok. Doll|Robo Substitute/.test(card(x)?.name??'')?0:/VMAX|^Mega .* ex$| & /.test(card(x)?.name??'')?3:/(?: VSTAR| V|-GX| GX| ex|-EX)$/.test(card(x)?.name??'')?2:1;
 const validVTags=[CardTag.POKEMON_V,CardTag.POKEMON_VMAX,CardTag.POKEMON_VSTAR,CardTag.POKEMON_VUNION].filter(x=>x!==undefined);
 const host=x=>forestSealHost(card(x),validVTags);
 const knownUnseen=(p,n)=>{
  const total=deckIds.filter(x=>x===n||x.startsWith(n+' ')).length;
  const visible=new Set([...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...cards(p.stadium),...cards(p.supporter),...own(p).flatMap(x=>[...cards(x),...cards(x.energies),...toolCards(x)])]);
  return total>Array.from(visible).filter(x=>x?.name===n).length;
 };
 const ownTargets=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>card(r.x));
 const lockTarget=x=>['Snorlax PGO','Galarian Stunfisk SSH','Wobbuffet PHF','Vileplume AOR','Stoutland BCR'].includes(name(x));
 let turn=-1,pending=null,lastRoot=null,failed=new Set();
 function emit(s,a,why,extra={}){
  try{if(!a||!ai.isValidAction(s,a))return;}catch{return;}
  audit.push({turn:s.turn,why,...extra});return a;
 }
 function play(s,p,n,why,t=board,extra={}){
  if(failed.has(n))return;const c=get(p,n);if(!c)return;
  const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:n,...extra});
  if(!a)failed.add(n);return a;
 }
 function estimate(s,p,x,y,extra={}){
  const weakness=card(y)?.weakness?.find(w=>w.type===CardType.PSYCHIC);
  const resist=card(y)?.resistance?.find(w=>w.type===CardType.PSYCHIC);
  return controlAttackEstimate({attacker:name(x),energy:cards(x.energies).length,psychic:nP(x),fieldPsychic:own(p).reduce((a,q)=>a+nP(q),0),
   targetEnergy:cards(y.energies).length,targetHP:hp(y),weaknessMultiplier:weakness&&!weakness.value?2:1,weaknessAdd:weakness?.value??0,resistance:Math.abs(resist?.value??0),wall:name(y)==='Mimikyu PAL',stadium:st(s),...(v14?{benchCount:p.bench.filter(card).length+other(s,p).bench.filter(card).length}:{}),...extra});
 }
 function ready(s,p,target,benchOnly=false){
  return [{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>card(r.x)&&(!benchOnly||r.i>=0))
   .map(r=>({...r,est:estimate(s,p,r.x,target)})).filter(r=>r.est?.ready&&r.est.ko&&prizes(target)>0)
   .sort((a,b)=>b.est.damage-a.est.damage);
 }
 function gustPlan(s,p){
  const o=other(s,p),candidates=[];
  for(let i=0;i<o.bench.length;i++){
   const y=o.bench[i];if(!card(y)||!prizes(y))continue;
   for(const r of ready(s,p,y,true))candidates.push({oppIndex:i,ownIndex:r.i,attack:r.est.attack,score:1000*prizes(y)+100*Number(lockTarget(y))+Math.min(100,r.est.damage-hp(y))});
  }
  return candidates.sort((a,b)=>b.score-a.score)[0];
 }
 function refillAvailable(p){
  return refillChoice({deck:cards(p.deck).length,hand:cards(p.hand).length,prizes:nPrizes(p),held:cards(p.hand).map(c=>c.name),discard:cards(p.discard).map(c=>c.name),canRecover:!p.cannotPlayItemCards&&!!get(p,'VS Seeker')});
 }
 function choose(s,p,q){
  const o=other(s,p);
  if(v14&&pending?.kind==='resource-search'&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&(q.cards===p.deck||q.cards===p.discard)){
   const wanted=pending.wanted,source=pending.source;
   const c=wanted.map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean);
   pending=null;
   if(c){audit.push({turn:s.turn,why:'control-resource-result',source,card:c.name});return new ResolvePromptAction(q.id,[c]);}
   // Unrestricted Star Alchemy is not an optional fail-to-find. Choose a
   // useful legal fallback from this authorized prompt, never a hidden zone.
   if(source==='Star Alchemy'){
    const fallback=["Lillie's Determination",'Iono','Guzma','Field Blower','Stealthy Hood','Psychic Energy','VS Seeker','Dimension Valley','Night Stretcher'].map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean)??cards(q.cards).find(c=>q.validate([c],s));
    if(fallback){audit.push({turn:s.turn,why:'control-resource-fallback',source,card:fallback.name});return new ResolvePromptAction(q.id,[fallback]);}
   }
   if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(v15&&pending?.kind==='arven-mobility'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const item=pending.wanted.map(n=>cards(q.cards).find(c=>c.name===n&&c.trainerType===TrainerType.ITEM&&q.validate([c],s))).find(Boolean);
   const tool=['Stealthy Hood','Forest Seal Stone','Float Stone'].map(n=>cards(q.cards).find(c=>c.name===n&&c.trainerType===TrainerType.TOOL&&q.validate(item?[item,c]:[c],s))).find(Boolean);
   const selected=[item,tool].filter(Boolean);pending=null;
   if(q.validate(selected,s)){audit.push({turn:s.turn,why:'control-arven-mobility-selection',cards:selected.map(c=>c.name)});return new ResolvePromptAction(q.id,selected);}
  }
  if(v15&&pending?.kind==='direct-switch'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH){
   const x=p.bench[pending.ownIndex];if(x&&q.validate([x],s)){pending=null;return new ResolvePromptAction(q.id,[x]);}
  }
  if(v15&&pending?.kind==='penny'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER){
   if(q.message===GameMessage.CHOOSE_POKEMON_TO_PICK_UP&&q.slots.includes(SlotType.ACTIVE)&&card(p.active)?.stage===Stage.BASIC&&q.validate([p.active],s))return new ResolvePromptAction(q.id,[p.active]);
   if(q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.slots.includes(SlotType.BENCH)){
    const x=p.bench[pending.ownIndex];if(x&&q.validate([x],s)){pending=null;return new ResolvePromptAction(q.id,[x]);}
   }
  }
  if(v15&&pending?.kind==='recover-penny'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name==='Penny'&&q.validate([c],s));pending=null;if(c)return new ResolvePromptAction(q.id,[c]);
  }
  if(pending?.kind==='lele'){
   if(q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){audit.push({turn:s.turn,why:'control-wonder-tag-confirm'});return new ResolvePromptAction(q.id,true);}
   if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const c=pending.wanted.map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean);
    pending=null;const xs=c?[c]:[];if(q.validate(xs,s)){audit.push({turn:s.turn,why:'control-wonder-tag-search',card:c?.name??null});return new ResolvePromptAction(q.id,xs);}
   }
  }
  if(pending?.kind==='recover-guzma'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name==='Guzma'&&q.validate([c],s));pending=null;if(c)return new ResolvePromptAction(q.id,[c]);
  }
  if(pending?.kind==='gust'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[pending.oppIndex];if(x&&q.validate([x],s))return new ResolvePromptAction(q.id,[x]);}
   if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[pending.ownIndex];if(x&&q.validate([x],s)){pending=null;return new ResolvePromptAction(q.id,[x]);}}
  }
  if(pending?.kind==='blower'){
   if(q instanceof SelectOptionPrompt&&q.message===GameMessage.CHOOSE_OPTION&&q.values.length===2&&q.values[0].startsWith('Discard the Stadium card')&&q.values[1].startsWith('Discard up to 2')){
    const i=pending.stadium?0:1;if(!q.options.disabled?.[i])return new ResolvePromptAction(q.id,i);
   }
   if(q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_DISCARD_CARDS&&q.playerType===PlayerType.ANY){
    const xs=[];for(const x of [pending.jam?o.active:null,pending.ownTool?p.active:null,...o.bench.filter(y=>hasTool(y,'Tool Jammer')||hasTool(y,'Stealthy Hood'))]){
     if(!x||xs.includes(x)||xs.length>=q.options.max)continue;const ys=[...xs,x];if(q.validate(ys,s))xs.push(x);
    }
    pending=null;if(q.validate(xs,s)){audit.push({turn:s.turn,why:'control-blower-targets',targets:xs.map(name),tools:xs.map(x=>toolCards(x).map(c=>c.name))});return new ResolvePromptAction(q.id,xs);}
   }
  }
  if(controlSeen(s,p)&&lastRoot==='Mysterious Treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.options.min===1&&q.options.max===1){
   const early=earlyControlSeen(s,p);
   const c=cards(p.hand).filter(c=>!(v15?v15Protected(c,early):controlResourceProtected(c,early))&&q.validate([c],s)).sort((a,b)=>discardPriority(b,cards(p.hand),early)-discardPriority(a,cards(p.hand),early))[0];
   if(c){audit.push({turn:s.turn,why:'control-safe-discard',card:c.name});return new ResolvePromptAction(q.id,[c]);}
  }
 }
 for(const tactic of ai.tactics??[]){
  const old=tactic.useTactic?.bind(tactic);if(!old)continue;
  // The actual pinned native Item tactic is PlayTrainerTactic, not
  // PlayItemTactic. Re-score all allowed alternatives, not only a veto
  // of the single best item (which would starve unrelated search).
  if(v14&&tactic.constructor.name==='PlayTrainerTactic')tactic.useTactic=function(s,p){
   if(!controlSeen(s,p))return old(s,p);
   let best=tactic.getStateScore(s,p.id),chosen;
   for(const c of cards(p.hand).filter(c=>c.trainerType===TrainerType.ITEM&&controlItemEligible(c,cards(p.hand),earlyControlSeen(s,p))&&(!v15||!packageResources.has(c.name))&&(!v15||c.name!=='Mysterious Treasure'||cards(p.hand).some(x=>x!==c&&!v15Protected(x,earlyControlSeen(s,p)))))){
    const a=new PlayCardAction(p.id,p.hand.cards.indexOf(c),board),score=tactic.evaluateAction(s,p.id,a);
    if(score!==undefined&&score>best){best=score;chosen=a;}
   }
   return chosen;
  };
  if(v15&&tactic.constructor.name==='PlaySupporterTactic')tactic.useTactic=function(s,p){
   const a=old(s,p);if(!a||!controlSeen(s,p))return a;
   if(cards(p.hand)[a.handIndex]?.name==='Penny')return undefined;
   return a;
  };
  if(v14&&tactic.constructor.name==='AttachToolTactic')tactic.useTactic=function(s,p){
   const a=old(s,p);if(!a||!controlSeen(s,p))return a;
   const c=cards(p.hand)[a.handIndex],target=a.target?.slot===SlotType.ACTIVE?p.active:p.bench[a.target?.index];
   if(c?.name!=='Forest Seal Stone')return a;
   if(p.usedVSTAR)return undefined;
   if(host(target))return a;
   for(const r of ownTargets(p).filter(r=>r.x!==p.active&&host(r.x)&&!toolCards(r.x).length).concat(ownTargets(p).filter(r=>r.x===p.active&&host(r.x)&&!toolCards(r.x).length))){
    const q=emit(s,new PlayCardAction(p.id,a.handIndex,r.t),'control-correct-forest-host',{host:name(r.x)});if(q)return q;
   }
   // The native tactic only examines the first Tool. If it is unusable,
   // evaluate other actual Tool roots instead of suppressing all Tools.
   let best=tactic.getStateScore(s,p.id),chosen;
   for(const t of cards(p.hand).filter(t=>t.trainerType===TrainerType.TOOL&&t.name!=='Forest Seal Stone'))for(const r of ownTargets(p).filter(r=>!toolCards(r.x).length)){
    const q=new PlayCardAction(p.id,p.hand.cards.indexOf(t),r.t),score=tactic.evaluateAction(s,p.id,q);
    if(score!==undefined&&score>best){best=score;chosen=q;}
   }
   return chosen;
  };
  if(tactic.constructor.name==='PlayItemTactic')tactic.useTactic=function(s,p){
   const a=old(s,p);if(!a||!controlSeen(s,p))return a;const c=cards(p.hand)[a.handIndex];
   if(['Field Blower','VS Seeker'].includes(c?.name))return undefined;
   if(c?.name==='Mysterious Treasure'&&!cards(p.hand).some(x=>x!==c&&!controlResourceProtected(x,earlyControlSeen(s,p))))return undefined;
   return a;
  };
  if(tactic.constructor.name==='PlayBasicTactic')tactic.useTactic=function(s,p){
   const a=old(s,p);if(!a||!controlSeen(s,p))return a;const c=cards(p.hand)[a.handIndex];
   // Wonder Tag is deliberately triggered by our root, never by a generic
   // benched liability with a declined entry prompt.
   if(['Tapu Lele-GX','Dialga-GX'].includes(c?.name)||c?.fullName==='Mimikyu GRI'||c?.name==='Trevenant & Dusknoir-GX'&&name(other(s,p).active)!=='Mimikyu PAL')return undefined;
   return a;
  };
 }
 function findResource(s,p,source,wanted){
  if(!wanted.length||cards(p.deck).length<=1)return;
  const a=play(s,p,source,'control-resource-search',board,{wanted});
  if(a){pending={kind:'resource-search',source,wanted};return a;}
 }
 function alchemy(s,p,wanted){
  if(p.usedVSTAR||cards(p.deck).length<=1||!wanted.length)return;
  const rows=ownTargets(p).filter(r=>host(r.x));
  for(const r of rows.filter(r=>hasTool(r.x,'Forest Seal Stone'))){
   const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'control-star-alchemy',{host:name(r.x),wanted});
   if(a){pending={kind:'resource-search',source:'Star Alchemy',wanted};return a;}
  }
  const f=get(p,'Forest Seal Stone');if(!f)return;
  for(const r of rows.filter(r=>r.x!==p.active&&!toolCards(r.x).length).concat(rows.filter(r=>r.x===p.active&&!toolCards(r.x).length))){
   const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(f),r.t),'control-attach-forest-for-alchemy',{host:name(r.x),wanted});if(a)return a;
  }
 }
 function directMobility(s,p,o,bench,{terminalOnly=false}={}){
  if(!v15)return;
  const active=ready(s,p,o.active).find(r=>r.i===-1),g=gustPlan(s,p);
  if(g&&(!active||prizes(o.bench[g.oppIndex])>prizes(o.active))&&(!terminalOnly||prizes(o.bench[g.oppIndex])>=nPrizes(p))&&!p.cannotPlayItemCards){
   const a=play(s,p,'Prime Catcher','control-prime-catcher-ko',board,{attack:g.attack,oppIndex:g.oppIndex,ownIndex:g.ownIndex});
   if(a){pending={kind:'gust',...g};return a;}
  }
  if(!active&&bench&&(!terminalOnly||prizes(o.active)>=nPrizes(p))){
   // First try ordinary retreat; spend the direct switching resource only
   // when the engine rejects the normal line.
   if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,bench.i),'control-package-retreat',{to:name(bench.x)});if(a)return a;}
   if(!p.cannotPlayItemCards){
    const a=play(s,p,'Switch','control-direct-switch',board,{to:name(bench.x)});
    if(a){pending={kind:'direct-switch',ownIndex:bench.i};return a;}
   }
   if(support(s,p)&&card(p.active)?.stage===Stage.BASIC){
    const a=play(s,p,'Penny','control-penny-remove-trap',board,{to:name(bench.x),from:name(p.active)});
    if(a){pending={kind:'penny',ownIndex:bench.i};return a;}
    if(!get(p,'Penny')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==='Penny')&&!refillAvailable(p)){
     const q=play(s,p,'VS Seeker','control-recover-penny');if(q){pending={kind:'recover-penny'};return q;}
    }
   }
  }
 }
 function v14StallPlan(s,p,o,bench){
  if(!v14||s.turn<6||name(o.active)!=='Snorlax PGO')return;
  const act=estimate(s,p,p.active,o.active),available=get(p,'Psychic Energy'),remaining=cards(p.deck).length;
  // A trapped attacker with damage/counter output is a valid independent
  // escape route. Fund it rather than spending every energy on the bench.
  if(act&&act.damage>=70&&!act.ready){
   const valley=estimate(s,p,p.active,o.active,{stadium:'Dimension Valley'});
   if(st(s)!=='Dimension Valley'&&valley?.ready&&get(p,'Dimension Valley')){
    const a=play(s,p,'Dimension Valley','control-fund-trapped-active-valley');if(a)return a;
   }
   if(p.energyPlayedTurn<s.turn&&act.need-cards(p.active.energies).length<=2){
    if(available){const a=play(s,p,'Psychic Energy','control-fund-trapped-active',tgt(SlotType.ACTIVE));if(a)return a;}
    if(!available&&!p.cannotPlayItemCards&&remaining>1){
     const n=cards(p.discard).some(c=>c.name==='Psychic Energy')?'Night Stretcher':'Fog Crystal';
     const a=findResource(s,p,n,['Psychic Energy'])||findResource(s,p,'Fog Crystal',['Psychic Energy']);if(a)return a;
    }
   }
  }
  // Existing v13 already attempted all immediately legal funded pivots
  // and Guzma. Search for the missing link only when a route is visible.
  const g=gustPlan(s,p);let wanted=[];
  const add=n=>{if(!get(p,n)&&!wanted.includes(n))wanted.push(n)};
  if(support(s,p)&&g){
   if(cards(p.discard).some(c=>c.name==='Guzma'))add('VS Seeker');else add('Guzma');
  }
  if(bench){
   const jam=hasTool(o.active,'Tool Jammer'),ownTool=toolCards(p.active).length>0&&!hasTool(p.active,'Stealthy Hood');
   if(jam||ownTool)add('Field Blower');
   if(!hasTool(p.active,'Stealthy Hood'))add('Stealthy Hood');
  }
  if(act&&act.damage>=70&&!act.ready&&p.energyPlayedTurn<s.turn&&!available)add('Psychic Energy');
  if(remaining<=8&&cards(p.hand).length>6&&support(s,p)){
   for(const n of ["Lillie's Determination",'Iono'])if(!cards(p.discard).some(c=>c.name===n))add(n);
   if(cards(p.discard).some(c=>["Lillie's Determination",'Iono'].includes(c.name)))add('VS Seeker');
  }
  if(v15){
   const remaining=cards(p.deck).length,held=cards(p.hand).map(c=>c.name),discard=cards(p.discard).map(c=>c.name);
   const resources=['Prime Catcher','Switch','Penny','Guzma','VS Seeker','Field Blower','Stealthy Hood','Psychic Energy','Iono',"Lillie's Determination"];
   const unseen=resources.filter(n=>knownUnseen(p,n));
   const retreat=(card(p.active)?.retreat??[]).length;
   const latias=card(p.active)?.stage===Stage.BASIC&&own(p).some(x=>name(x)==='Latias ex SSP');
   const jam=hasTool(o.active,'Tool Jammer'),ownTool=toolCards(p.active).length>0&&!hasTool(p.active,'Stealthy Hood');
   const payableHood=!!bench&&!jam&&!ownTool&&(latias||retreat===0||cards(p.active.energies).length>=retreat||!!available&&p.energyPlayedTurn<s.turn&&cards(p.active.energies).length+1>=retreat);
   wanted=mobilitySearchOrder({deck:remaining,hand:held.length,prizes:nPrizes(p),refillInDiscard:discard.some(n=>n==='Iono'||n==="Lillie's Determination"),refillUnseen:['Iono',"Lillie's Determination"].filter(n=>unseen.includes(n)),held,unseen,payableHood,clearTool:jam||ownTool,gust:!!g,terminalGust:!!g&&prizes(o.bench[g.oppIndex])>=nPrizes(p),directSwitch:!!bench&&!p.cannotPlayItemCards,basicPickup:card(p.active)?.stage===Stage.BASIC&&support(s,p),needEnergy:!!act&&act.damage>=70&&!act.ready&&p.energyPlayedTurn<s.turn&&!available});
   if(!p.cannotPlayItemCards&&support(s,p)&&remaining>5&&bench&&wanted.some(n=>['Switch','Prime Catcher','Field Blower'].includes(n))&&!refillAvailable(p)){
    const a=play(s,p,'Arven','control-arven-mobility',board,{wanted});if(a){pending={kind:'arven-mobility',wanted};return a;}
   }
  }
  const a=alchemy(s,p,wanted);if(a)return a;
  // Do not decline a real 70-counter attack just because the generic
  // tempo score threshold is 80. The candidate must eventually attack.
  if(usefulStallAttack(act)){
   const a=emit(s,new AttackAction(id,act.attack),'control-trapped-active-attack',{damageEstimate:act.damage});if(a)return a;
  }
 }
 function plan(s,p){
  const o=other(s,p),active=ready(s,p,o.active).find(r=>r.i===-1),bench=ready(s,p,o.active,true)[0];
  if(active&&prizes(o.active)>=nPrizes(p)){const a=emit(s,new AttackAction(id,active.est.attack),'control-terminal-attack');if(a)return a;}
  // Protect an imminent positive deck refill from spending its Supporter.
  if(v15){const a=directMobility(s,p,o,bench,{terminalOnly:cards(p.deck).length<=8&&!!refillAvailable(p)});if(a)return a;}
  if(cards(p.deck).length<=(v15?8:5)&&support(s,p)&&refillAvailable(p))return;
  if(!active&&bench){
   const i=bench.i;
   if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,i),'control-funded-pivot',{to:name(bench.x),attack:bench.est.attack});if(a)return a;}
   if(name(o.active)==='Snorlax PGO'){
    const jam=hasTool(o.active,'Tool Jammer'),ownTool=toolCards(p.active).length>0&&!hasTool(p.active,'Stealthy Hood')&&!!get(p,'Stealthy Hood');
    if((jam&&(hasTool(p.active,'Stealthy Hood')||get(p,'Stealthy Hood'))||ownTool)&&!p.cannotPlayItemCards){
     const a=play(s,p,'Field Blower','control-clear-retreat-lock',board,{jam,ownTool});
     if(a){pending={kind:'blower',jam,ownTool,stadium:!(jam&&ownTool)&&st(s)==='Chaotic Swell'&&!!get(p,'Dimension Valley')};return a;}
    }
    if(!toolCards(p.active).length&&!jam){const a=play(s,p,'Stealthy Hood','control-hood-escape',tgt(SlotType.ACTIVE));if(a)return a;}
   }
  }
  if(!active&&support(s,p)){
   const g=gustPlan(s,p);
   if(g){
    const a=play(s,p,'Guzma','control-gust-funded-ko',board,{attack:g.attack,oppIndex:g.oppIndex,ownIndex:g.ownIndex});
    if(a){pending={kind:'gust',...g};return a;}
    if(!get(p,'Guzma')&&!p.cannotPlayItemCards&&cards(p.discard).some(c=>c.name==='Guzma')){
     const q=play(s,p,'VS Seeker','control-recover-guzma');if(q){pending={kind:'recover-guzma'};return q;}
    }
   }
  }
  if(v14){const x=v14StallPlan(s,p,o,bench);if(x)return x;}
  // Early Wonder Tag: retain the Supporter option instead of emptying
  // the hand to a nonattacking board. The actual deck lookup is only
  // inside the legally opened ChooseCardsPrompt.
  if(s.turn>=2&&s.turn<=8&&support(s,p)&&cards(p.deck).length>10&&cards(p.hand).length<=7&&
   !get(p,"Lillie's Determination")&&!get(p,'Iono')&&!['Path to the Peak','Silent Lab'].includes(st(s))){
   const i=p.bench.findIndex(x=>!card(x)&&cards(x).length===0);
   if(i>=0){const a=play(s,p,'Tapu Lele-GX','control-deploy-wonder-tag',tgt(SlotType.BENCH,i));if(a){pending={kind:'lele',wanted:["Lillie's Determination",'Iono','Arven']};return a;}}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;failed=new Set();}
  pending=null;
  const o=other(s,p),seen=controlSeen(s,p);
  const a=(seen?plan(s,p):v15?directMobility(s,p,o,ready(s,p,o.active,true)[0],{terminalOnly:true}):undefined)||original(s);
  if(a?.constructor.name==='PlayCardAction')lastRoot=cards(p.hand)[a.handIndex]?.name;else lastRoot=null;
  return a;
 };
 return audit;
}
module.exports={installControlMobility,toolCards,controlResourceProtected,discardPriority,controlAttackEstimate,controlItemEligible,forestSealHost,usefulStallAttack,mobilitySearchOrder,v15Protected};
