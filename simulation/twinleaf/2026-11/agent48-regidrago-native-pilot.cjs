'use strict';
/* Original-list Regidrago development opponent. Deliberately separate from
 * the isolated competition worker: native adapter, not qualification.
 * Legal prompt contents and own hand/discard/public field only.
 */
const path=require('node:path');
const tactics=require('./agent45-regidrago-native-tactics-v2.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const occupied=s=>!!pokemon(s);
const name=s=>pokemon(s)?.name??'';
const V='Regidrago V',STAR='Regidrago VSTAR',BUDEW='Budew',LELE='Tapu Lele-GX',LATIAS='Latias ex';
const dragon=s=>[V,STAR].includes(name(s));
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const energy=s=>s?.energies?.cards??[];
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
const donors=['Dialga-GX','Dragapult ex','Noivern ex','Hisuian Goodra VSTAR','Mega Dragonite ex','Salamence ex','Kyurem','Koraidon ex'];
const drawSupport=/Professor.?s Research|Professor Sycamore|Lillie.?s Determination|Iono|Marnie|^N$/;
function apexFunding(names,temple=false){
  const g=names.filter(x=>x==='Grass Energy').length,f=names.filter(x=>x==='Fire Energy').length;
  const d=temple?0:names.filter(x=>x==='Double Dragon Energy').length*2;
  const missing=Math.max(0,2-g)+Math.max(0,1-f);
  return {ready:missing<=d,missing:Math.max(0,missing-d),g,f,d};
}
// Opt-in v7: colored requirements consume flexible DDE before generic
// tax; Temple suppresses DDE's colors/extra unit but leaves one C.
function taxedApexFunding(names,temple=false,tax=0){
  const g=names.filter(x=>x==='Grass Energy').length,f=names.filter(x=>x==='Fire Energy').length;
  const dde=names.filter(x=>x==='Double Dragon Energy').length,d=temple?0:2*dde;
  const colored=Math.max(0,2-g)+Math.max(0,1-f),coloredMissing=Math.max(0,colored-d);
  const generic=Math.max(0,g-2)+Math.max(0,f-1)+Math.max(0,d-colored)+(temple?dde:0)+names.filter(x=>/^(Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(x)).length;
  const missing=coloredMissing+Math.max(0,tax-generic);
  return {ready:missing===0,missing,g,f,d,tax,generic};
}
function publicTaxAmount({ariados=false,espathra=false,goomy=false,wondrous=false,extra=0}={}){
  return Number(ariados)+Number(espathra)+Number(goomy)+Number(wondrous)+Math.max(0,Number(extra)||0);
}
function prizeValue(s){const n=name(s);return /VMAX|Mega | & /.test(n)?3:/ VSTAR$| V$|-GX$| ex$|-EX$/.test(n)?2:1;}
function pickApexScore({attack,damage=0,targetHP=280,targetPrizes=2,remainingPrizes=6,wall=false,benchPrizes=0,ownGX=false,ownHP=280,opponentAttackThreat=180,basicTarget=false,opponentHand=5}){
  // Shred explicitly ignores effects on the defending Pokemon, including Safeguard.
  const blocked=wall&&attack!=='Shred';
  if(attack==='Timeless-GX'&&ownGX)return -10000;
  const ko=!blocked&&damage>=targetHP?targetPrizes:0;
  const total=ko+benchPrizes;
  if(total>=remainingPrizes)return 10000+total*100;
  if(attack==='Timeless-GX')return ownGX?-10000:5000+100*total;
  if(attack==='Phantom Dive')return 300*total+(wall?benchPrizes*100:damage)+60;
  if(attack==='Trifrost')return total?total*300-120:wall?-100:20;
  if(attack==='Rolling Iron')return 300*total+(wall?0:damage)+(opponentAttackThreat>=ownHP&&opponentAttackThreat-80<ownHP?250:60);
  if(attack==='Covert Flight')return 300*total+(wall?0:damage)+(basicTarget?100:10);
  if(attack==='Dominating Echo')return 300*total+(wall?0:damage)+60;
  if(attack==='Kaiser Tackle')return 300*total+(wall?0:damage)-(ownHP<=60?500:35);
  if(attack==='Overclock')return opponentHand>=4?40:60;
  return 300*total+(blocked?0:damage);
}
function installRegidragoPilot(ai,seat,deckIds,{tacticsV2=false,engineV3=false,taxV7=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,UseAbilityAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ChooseAttackPrompt}=engine('game/store/prompts/choose-attack-prompt');
  const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
  const {PutDamagePrompt}=engine('game/store/prompts/put-damage-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,Stage,CardType,TrainerType}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set(),searches=0;
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const full=x=>pokemon(x)?.fullName;
  const taxToolCards=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
  const taxRows=p=>[p.active,...p.bench].filter(occupied);
  const taxLive=(s,p,o,x)=>{
    if(!x||!occupied(x)||x.noAbilities)return false;
    const c=pokemon(x),n=name(x),hood=taxToolCards(x).some(c=>c.name==='Stealthy Hood');
    if(st(s)==='Silent Lab'&&c.stage===Stage.BASIC)return false;
    if(st(s)==='Path to the Peak'&&n==='Espathra ex')return false;
    if(taxRows(p).concat(taxRows(o)).some(y=>pokemon(y)?.powers?.some(a=>a.name==='Garbotoxin')&&taxToolCards(y).length>0))return false;
    if(!hood&&['Galarian Weezing','Wobbuffet'].includes(name(p.active)))return false;
    if(!hood&&n==='Espathra ex'&&name(p.active)==='Iron Thorns ex')return false;
    return true;
  };
  function taxAt(s,x){
    const p=s.players.find(p=>p.id===id),o=p&&other(s,p);if(!p||!o)return 0;
    return publicTaxAmount({ariados:taxRows(o).some(y=>full(y)==='Ariados SIT 4'&&taxLive(s,p,o,y)),
      espathra:full(o.active)==='Espathra ex PAF'&&taxLive(s,p,o,o.active),
      goomy:full(o.active)==='Goomy FLI 91'&&taxLive(s,p,o,o.active),
      wondrous:st(s).startsWith('Wondrous Labyrinth'),
      extra:(Number(x?.attackCostIncreaseNextTurn)||0)+(Number(x?.attackCostIncreaseWhileActive)||0)});
  }
  const power=(s,x,added=[])=>{const names=[...energy(x),...added].map(c=>c.name),temple=st(s)==='Temple of Sinnoh';
    return taxV7?taxedApexFunding(names,temple,taxAt(s,x)):apexFunding(names,temple);};
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const slot=(s,i=0)=>({player:PlayerType.BOTTOM_PLAYER,slot:s,index:i});
  const rows=p=>[{s:p.active,t:slot(SlotType.ACTIVE)},...p.bench.map((s,i)=>({s,t:slot(SlotType.BENCH,i)}))].filter(x=>occupied(x.s));
  const free=p=>p.bench.findIndex(x=>!occupied(x)&&x.cards.length===0);
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const count=(p,n)=>rows(p).filter(x=>name(x.s)===n).length;
  const have=(p,n)=>!!get(p,n)||count(p,n)>0;
  const knownDeck=n=>deckIds.some(x=>x.startsWith(n+' ')||x===n);
  const discardDonors=p=>p.discard.cards.filter(c=>donors.includes(c.name));
  const distinctDonors=p=>new Set(discardDonors(p).map(c=>c.name));
  const payloadCount=p=>distinctDonors(p).size+Number(engineV3&&p.discard.cards.some(c=>c.name===V));
  const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
  // Opt-in source pilot v2: project only the public board and own resource counts.
  const tools=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
  const wallLive=(s,x)=>wall(x)&&st(s)!=='Silent Lab'&&!x?.noAbilities;
  const wallFor=(s,x)=>tacticsV2?wallLive(s,x):wall(x);
  const targetRows=o=>[{s:o.active,key:'a'},...o.bench.map((x,i)=>({s:x,key:'b'+i}))].filter(x=>occupied(x.s));
  const tagList=c=>c?.tags??c?.cardTag??[];
  const actualHP=x=>Math.max(0,Math.max(pokemon(x)?.hp??0,(pokemon(x)?.hp??0)+(x?.hpBonus??0),x?.hp??0)-(x?.damage??0));
  const energyUnits=(s,x)=>energy(x).reduce((n,c)=>n+(c.name==='Double Colorless Energy'&&st(s)!=='Temple of Sinnoh'?2:1),0);
  const psychicUnits=(s,x)=>energy(x).filter(c=>c.name==='Psychic Energy'||c.name==='Basic Psychic Energy').length;
  function attackContext(s,p){
    const o=other(s,p),act=p.active,ownCard=pokemon(act),stadium=st(s);
    const ownTags=tagList(ownCard);
    const parasol=require('../2026-12/agent37-parasol-shield.cjs').publicParasolLive({activeTools:tools(o.active).map(c=>c.name),sourceTools:tools(act).map(c=>c.name),stadium,disabled:s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)});
    // Exact current source family: Dragon VSTAR versus the public candidate
    // board. Do not assume a hidden hand, draw or opponent list.
    const all=targetRows(o);
    const dragonType=CardType.DRAGON;
    const sourceFilterMatches=f=>{
      if(!f)return false;
      if(f.maxDamage!==undefined||f.sourceHasSpecialCondition!==undefined||f.sourceHasAbility!==undefined||f.sourceHasPokePowerOrBody!==undefined)return false;
      if(f.sourceStage!==undefined&&f.sourceStage!==ownCard?.stage)return false;
      if(f.sourceIsEvolution&&ownCard?.stage===Stage.BASIC)return false;
      if(f.sourceTags?.length&&!f.sourceTags.some(x=>ownTags.includes(x)))return false;
      if(f.sourceCardTypes?.length&&!f.sourceCardTypes.includes(dragonType))return false;
      return true;
    };
    const ts=all.map(({s:x,key})=>{
      const c=pokemon(x),n=c.name,pc=psychicUnits(s,x),ec=energyUnits(s,x);
      const cost=stadium==='Dimension Valley'&&c.cardType?.includes(CardType.PSYCHIC)?1:2;
      const weakness=x.noWeaknessNextTurn?null:(c.weakness??[]).find(w=>w.type===dragonType);
      const resistance=(c.resistance??[]).find(w=>w.type===dragonType);
      const copycat=n==='Mimikyu'&&(c.attacks??[]).some(a=>a.name==='Copycat');
      const clefairy=n==="Lillie's Clefairy ex";
      const reduction=(!x.damageReductionNextTurnFilter||sourceFilterMatches(x.damageReductionNextTurnFilter))?(x.damageReductionNextTurn??0):0;
      const belt=require('../2026-12/agent37-threshold-defense.cjs').publicBasicToolBonus({basic:c.stage===Stage.BASIC,tools:tools(x).map(z=>z.name),stadium,disabled:s.players.some(y=>y.stadiumAndToolHaveNoEffectTurnsRemaining>0),opposingTools:tools(act).map(z=>z.name),active:key==='a'});
      return {key,active:key==='a',name:n,hp:Math.max(actualHP(x),(c.hp??0)+belt.hp-(x.damage??0)),beltDamage:belt.damage,prizes:x.denyPrizesIfKnockedOutNextTurn?0:tactics.prizes(n,tagList(c)),
        wall:wallLive(s,x),preventDamage:sourceFilterMatches(x.preventDamageNextTurn),
        preventEffects:parasol||sourceFilterMatches(x.preventEffectsOfAttacksNextTurn)||energy(x).some(e=>e.name==='Mist Energy')&&stadium!=='Temple of Sinnoh',
        damageReduction:reduction,weaknessMultiplier:weakness?(weakness.value??2):1,resistance:Math.abs(resistance?.value??0),
        legacy:energy(x).some(e=>e.name==='Legacy Energy')&&stadium!=='Temple of Sinnoh',
        copycat,clefairy,girafarig:n==='Girafarig',basic:c.stage===Stage.BASIC,
        ready:pc>0&&ec>=cost,near:pc>0&&ec+1>=cost,psychic:pc,units:ec};
    });
    const fairyZone=stadium!=='Silent Lab'&&!tools(act).some(c=>c.name==='Stealthy Hood')&&ts.some(r=>r.clefairy);
    const psychicTotal=ts.reduce((n,r)=>n+r.psychic,0);
    const benchCount=all.length-1+p.bench.filter(occupied).length;
    const counters=ts.map(r=>({basic:r.basic,damage:r.clefairy&&r.ready?(20+20*benchCount+(r.beltDamage??0))*(fairyZone?2:1):
      r.name==='Shadow Rider Calyrex VMAX'&&r.psychic>0&&r.units>=(stadium==='Dimension Valley'?2:3)?(10+30*psychicTotal)*(fairyZone?2:1):0}));
    return {targets:ts,prizes:nPrizes(p),oppPrizes:nPrizes(o),ownHP:actualHP(act),ownDamage:act.damage??0,
      ownPrize:tactics.prizes(ownCard?.name??'',ownTags),ownBench:p.bench.filter(occupied).length,ownGX:!!p.usedGX,
      ownHand:p.hand.cards.length,ownDeck:p.deck.cards.length,stadium,
      muscle:stadium!=='Jamming Tower'&&tools(act).some(c=>c.name==='Muscle Band')?20:0,
      outgoingBonus:(act.whileActiveAttackDamageBonus??0)+(act.outgoingAttackDamageBonusNextTurn??0),
      outgoingReduction:act.attackDamageReductionNextTurn??0,
      copycatGXLive:!o.usedGX&&o.discard.cards.some(c=>c.name==='Dialga-GX'),
      visibleCounterDamage:Math.max(0,...counters.map(r=>r.damage)),
      visibleBasicCounterDamage:Math.max(0,...counters.filter(r=>r.basic).map(r=>r.damage)),
      visibleEvolvedCounterDamage:Math.max(0,...counters.filter(r=>!r.basic).map(r=>r.damage)),
      opponentSpecialEnergyVisible:all.some(r=>energy(r.s).some(c=>!['Grass Energy','Fire Energy','Water Energy','Lightning Energy','Psychic Energy','Fighting Energy','Darkness Energy','Metal Energy','Fairy Energy'].includes(c.name)))};
  }
  function apexFromDiscard(s,p){
    const ns=p.discard.cards.filter(c=>c.cardType?.includes(CardType.DRAGON)).flatMap(c=>(c.attacks??[]).map(a=>a.name));
    return tactics.chooseApex(ns,attackContext(s,p));
  }
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const emit=(s,a,why,extra={})=>{try{if(!a||!ai.isValidAction(s,a))return; audit.push({turn:s.turn,why,...extra});return a;}catch{return undefined;}};
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const playable=(s,p,n,why,t=board)=>{const c=get(p,n);if(!c||failed.has(n))return;const a=emit(s,action(p,c,t),why,{card:n});if(!a)failed.add(n);return a;};
  function discardScore(s,p,c){
    if(donors.includes(c.name))return distinctDonors(p).has(c.name)?180:400+100-donors.indexOf(c.name)*10;
    if(c.name==='Battle VIP Pass'&&s.turn>2)return 350;
    if(c.name===V||c.name===STAR){const copies=p.hand.cards.filter(x=>x.name===c.name).length;return copies>1&&count(p,V)+count(p,STAR)>=2?110:-100;}
    if(c.name==='Double Dragon Energy')return -200;
    if(engineV3&&c.name==='Marshadow'&&st(s)==='Temple of Sinnoh')return -200;
    if(/Grass Energy|Fire Energy/.test(c.name))return p.hand.cards.filter(x=>x.name===c.name).length>=3?100:0;
    if(drawSupport.test(c.name))return p.hand.cards.filter(x=>drawSupport.test(x.name)).length>=2?125:-100;
    if(c.name==='Crispin'||c.name==='Raihan'||c.name==='Guzma'||c.name==='Prime Catcher')return -30;
    if(/Quick Ball|Mysterious Treasure|Ultra Ball/.test(c.name))return p.hand.cards.filter(x=>x.name===c.name).length>=2?120:30;
    if(c.name==='Tapu Lele-GX'&&wall(other(s,p).active))return -100;
    if(c.superType===SuperType.TRAINER)return 60;
    return 40;
  }
  function search(s,p,wanted){
    if(searches>=3||p.cannotPlayItemCards||failed.has('target:'+wanted)||!knownDeck(wanted)||get(p,wanted))return;
    const sources=wanted===STAR?['Mysterious Treasure','Ultra Ball']:wanted===V?['Quick Ball','Mysterious Treasure','Ultra Ball']:['Quick Ball','Ultra Ball'];
    for(const n of sources){
      const c=get(p,n);if(!c)continue;
      const costs=n==='Ultra Ball'?2:1;
      if(p.hand.cards.filter(x=>x!==c&&discardScore(s,p,x)>0).length<costs)continue;
      const a=playable(s,p,n,'drago-targeted-search');if(a){pending={kind:'search',wanted};searches++;return a;}
    }
  }
  function bestAttacker(s,p){
    return rows(p).filter(x=>dragon(x.s)).sort((a,b)=>
      (name(b.s)===STAR?40:0)+(power(s,b.s).ready?100:0)-power(s,b.s).missing*20+Number(b.s===p.active)*15
      -((name(a.s)===STAR?40:0)+(power(s,a.s).ready?100:0)-power(s,a.s).missing*20+Number(a.s===p.active)*15))[0];
  }
  // Engine v3 is a separate opt-in overlay. Every target is own hand,
  // public board, or a legal choice prompt. No inspection of prize/deck order.
  const v3Draw=['Lillie\'s Determination',"Professor's Research",'Professor Sycamore','Iono','N','Marnie','Carmine'];
  const v3SupportNames=['Crispin','Raihan','Guzma',...v3Draw];
  const benchPlay=(s,p,n,why)=>{
    const c=get(p,n),i=free(p);return c&&i>=0&&emit(s,action(p,c,slot(SlotType.BENCH,i)),why,{card:c.fullName});
  };
  const entryLive=(s,p)=>!['Path to the Peak','Silent Lab'].includes(st(s))&&
    !['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(name(other(s,p).active));
  function v3Temple(s,p,best){
    if(!best||st(s)!=='Temple of Sinnoh'||power(s,best.s).ready)return;
    const names=energy(best.s).map(c=>c.name);
    if(!names.includes('Double Dragon Energy')||(taxV7?taxedApexFunding(names,false,taxAt(s,best.s)):apexFunding(names,false)).missing>=power(s,best.s).missing)return;
    for(const n of ['Megaton Blower','Field Blower']){
      const a=playable(s,p,n,'drago-v3-remove-temple-item');if(a){pending={kind:'v3-temple-item'};return a;}
    }
    const m=rows(p).find(r=>r.s!==p.active&&name(r.s)==='Marshadow');
    if(m){const a=emit(s,new UseAbilityAction(id,'Resetting Hole',m.t),'drago-v3-resetting-hole');if(a)return a;}
    if(free(p)>=0){
      const a=benchPlay(s,p,'Marshadow','drago-v3-bench-temple-answer');if(a)return a;
      if(!m&&!have(p,'Marshadow')){const a2=search(s,p,'Marshadow');if(a2)return a2;}
    }
    for(const c of p.hand.cards.filter(c=>c.trainerType===TrainerType.STADIUM&&c.name!=='Temple of Sinnoh')){
      const a=playable(s,p,c.name,'drago-v3-replace-temple');if(a)return a;
    }
  }
  // Source counterplay to active attachment denial; no hidden opponent
  // information. Native actions/prompt custody are final authority.
  function v7HandBlock(s,p,best){
    if(!taxV7||!best||power(s,best.s).ready||!get(p,'Double Dragon Energy')||p.energyPlayedTurn>=s.turn||p.cannotPlayEnergyCards)return;
    const o=other(s,p),stadium=StateUtils.getStadiumCard(s);
    if(!stadium||!o.stadium.cards.includes(stadium)||!taxRows(o).some(x=>full(x)==='Barbaracle FCO'&&taxLive(s,p,o,x)))return;
    if(power(s,best.s,[get(p,'Double Dragon Energy')]).missing>=power(s,best.s).missing&&stadium.name!=='Temple of Sinnoh')return;
    for(const c of p.hand.cards.filter(c=>c.trainerType===TrainerType.STADIUM&&c.name!==stadium.name)){
      const a=playable(s,p,c.name,'drago-v7-replace-hand-block-stadium');if(a)return a;
    }
    for(const n of ['Megaton Blower','Field Blower']){
      const a=playable(s,p,n,'drago-v7-remove-hand-block-stadium');if(a){pending={kind:'v7-hand-block-item',stadium};return a;}
    }
    const m=rows(p).find(r=>r.s!==p.active&&full(r.s)==='Marshadow UNB');
    if(m){const a=emit(s,new UseAbilityAction(id,'Resetting Hole',m.t),'drago-v7-reset-hand-block-stadium');if(a)return a;}
    if(free(p)>=0){
      const a=benchPlay(s,p,'Marshadow','drago-v7-bench-hand-block-answer');if(a)return a;
      if(!m&&!have(p,'Marshadow')){const a2=search(s,p,'Marshadow');if(a2)return a2;}
    }
  }
  function v3Support(s,p,best){
    const hand=p.hand.cards,op=other(s,p),act=p.active,ko=p.pokemonKnockedOutDuringOpponentsLastTurn===true;
    const ready=best&&name(best.s)===STAR&&power(s,best.s).ready&&payloadCount(p)>0;
    const dry=!best||!ready||best.s!==act;
    if(!dry)return;
    if(canSupport(s,p)&&best&&!power(s,best.s).ready&&ko&&p.discard.cards.some(c=>['Grass Energy','Fire Energy'].includes(c.name))){
      const a=playable(s,p,'Raihan','drago-v3-raihan');if(a){pending={kind:'v3-raihan',target:best.t};return a;}
    }
    // A ready bench attacker is not a reason to burn a good hand; pivot first.
    if(ready&&best.s!==act&&free(p)>=0&&pokemon(act)?.stage===Stage.BASIC&&!count(p,LATIAS)){
      const a=benchPlay(s,p,LATIAS,'drago-v3-latias-pivot');if(a)return a;
      if(!have(p,LATIAS)){const a2=search(s,p,LATIAS);if(a2)return a2;}
    }
    if(ready&&best.s!==act&&op.bench.some(occupied)){
      const xs=op.bench.map((x,index)=>({x,index})).filter(r=>occupied(r.x))
        .sort((a,b)=>(wallFor(s,a.x)?1:0)-(wallFor(s,b.x)?1:0)||hp(a.x)-hp(b.x)||prizeValue(b.x)-prizeValue(a.x));
      for(const n of ['Prime Catcher','Guzma']){
        if(n==='Guzma'&&!canSupport(s,p))continue;
        const a=playable(s,p,n,'drago-v3-pivot-gust');if(a){pending={kind:'v3-pivot',ownIndex:best.t.index,oppIndex:xs[0].index};return a;}
      }
    }
    // Prefer a concrete evolution/energy search to draw if the current
    // action sequence can already reach a funded attack.
    if(best&&name(best.s)===STAR&&power(s,best.s).ready&&payloadCount(p)>0)return;
    if(p.deck.cards.length<=6)return;
    if(canSupport(s,p)){
      for(const n of v3Draw){
        const c=get(p,n);if(!c)continue;
        const a=playable(s,p,n,'drago-v3-draw-supporter');if(a)return a;
      }
      if(entryLive(s,p)&&free(p)>=0){
        const a=benchPlay(s,p,LELE,'drago-v3-wonder-tag');if(a){pending={kind:'v3-wonder'};return a;}
        if(!have(p,LELE)){const a2=search(s,p,LELE);if(a2)return a2;}
      }
    }
    if(s.turn<=2&&p.supporterTurn<s.turn&&get(p,'Carmine')){
      const a=playable(s,p,'Carmine','drago-v3-carmine');if(a)return a;
    }
    // Dedenne/Squawk are purposeful draw connectors, not filler bench seats.
    if(entryLive(s,p)&&free(p)>=0&&hand.length<=4&&!failed.has('v3-draw-basic')){
      for(const n of ['Dedenne-GX','Squawkabilly ex']){
        if(n==='Squawkabilly ex'&&s.turn>2)continue;
        const a=benchPlay(s,p,n,'drago-v3-draw-basic');if(a){failed.add('v3-draw-basic');pending={kind:'v3-draw-basic'};return a;}
      }
    }
  }
  function chooseBench(s,p,prompt){
    let selected=[];const needV=Math.max(0,2-count(p,V)-count(p,STAR));const v=prompt.cards.cards.filter(c=>c.name===V);
    const order=[...v.slice(0,needV),...prompt.cards.cards.filter(c=>c.name===BUDEW&&!have(p,BUDEW)),...prompt.cards.cards.filter(c=>c.name===LATIAS&&!have(p,LATIAS))];
    for(const c of order){if(selected.length>=prompt.options.max)break;if(!selected.includes(c)&&prompt.validate([...selected,c],s))selected.push(c);}
    return selected;
  }
  function choose(s,p,prompt){
    const opp=other(s,p),act=p.active;
    if(taxV7&&pending?.kind==='v7-hand-block-item'&&prompt instanceof ChooseCardsPrompt){
      const pool=Array.isArray(prompt.cards)?prompt.cards:prompt.cards?.cards??[];
      const target=pool.find(c=>c===pending.stadium||c.id===pending.stadium.id);
      if(target&&prompt.validate([target],s)){audit.push({turn:s.turn,why:'drago-v7-select-hand-block-stadium',card:target.fullName});return new ResolvePromptAction(prompt.id,[target]);}
    }
    if(engineV3&&pending&&prompt instanceof ConfirmPrompt&&prompt.message===GameMessage.WANT_TO_USE_ABILITY&&['v3-wonder','v3-draw-basic'].includes(pending.kind)){
      return new ResolvePromptAction(prompt.id,true);
    }
    if(engineV3&&pending?.kind==='v3-wonder'&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const best=bestAttacker(s,p);
      const want=best&&!power(s,best.s).ready?['Crispin',...(p.pokemonKnockedOutDuringOpponentsLastTurn?['Raihan']:[]),...v3Draw]:v3Draw;
      const c=want.map(n=>prompt.cards.cards.find(c=>c.name===n&&prompt.validate([c],s))).find(Boolean);
      pending=null;const sel=c?[c]:[];
      if(prompt.validate(sel,s)){audit.push({turn:s.turn,why:'drago-v3-wonder-target',card:c?.name??null});return new ResolvePromptAction(prompt.id,sel);}
    }
    if(engineV3&&pending?.kind==='v3-raihan'&&prompt instanceof AttachEnergyPrompt&&prompt.cardList===p.discard){
      const best=bestAttacker(s,p);
      if(best){
        const opts=prompt.cardList.cards.filter(c=>['Grass Energy','Fire Energy'].includes(c.name)).map(c=>({to:best.t,card:c})).filter(x=>prompt.validate([x],s))
          .sort((a,b)=>power(s,best.s,[a.card]).missing-power(s,best.s,[b.card]).missing);
        if(opts.length){
          const q=power(s,best.s,[opts[0].card]),names=q.ready?[STAR,LATIAS,...v3Draw]:[...(st(s)==='Temple of Sinnoh'?[]:['Double Dragon Energy']),...(q.g<2?['Grass Energy']:[]),...(q.f<1?['Fire Energy']:[]),STAR,LATIAS];
          pending={kind:'v3-raihan-search',wanted:names.filter(n=>!get(p,n))};audit.push({turn:s.turn,why:'drago-v3-raihan-attach',card:opts[0].card.name,missing:q.missing});
          return new ResolvePromptAction(prompt.id,[opts[0]]);
        }
      }
    }
    if(engineV3&&pending?.kind==='v3-raihan-search'&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const c=pending.wanted.map(n=>prompt.cards.cards.find(c=>c.name===n&&prompt.validate([c],s))).find(Boolean)??prompt.cards.cards.find(c=>prompt.validate([c],s));
      pending=null;if(c){audit.push({turn:s.turn,why:'drago-v3-raihan-search',card:c.name});return new ResolvePromptAction(prompt.id,[c]);}
    }
    if(engineV3&&pending?.kind==='v3-pivot'&&prompt instanceof ChoosePokemonPrompt&&prompt.slots.includes(SlotType.BENCH)){
      const x=prompt.playerType===PlayerType.TOP_PLAYER?opp.bench[pending.oppIndex]:prompt.playerType===PlayerType.BOTTOM_PLAYER?p.bench[pending.ownIndex]:null;
      if(occupied(x)&&prompt.validate([x],s)){audit.push({turn:s.turn,why:'drago-v3-pivot-target',player:prompt.playerType,name:name(x)});return new ResolvePromptAction(prompt.id,[x]);}
    }
    if(prompt instanceof ChooseCardsPrompt&&prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_STARTING_POKEMONS){
      const bs=p.hand.cards.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
      const start=[BUDEW,V,LATIAS,LELE].map(n=>bs.find(c=>c.name===n)).find(Boolean)??bs[0];
      if(start){const sel=[start,...bs.filter(c=>c!==start&&c.name===V)].slice(0,prompt.options.max);if(prompt.validate(sel,s))return new ResolvePromptAction(prompt.id,sel);}
    }
    if(prompt instanceof ChooseAttackPrompt&&name(act)===STAR){
      if(tacticsV2){
        const choices=[];
        for(const c of prompt.cards)for(const a of c.attacks??[]){
          if(!prompt.validate(a)||(a.name.endsWith('-GX')&&p.usedGX))continue;
          choices.push({a,source:c.fullName});
        }
        const plan=tactics.chooseApex(choices.map(q=>q.a.name),attackContext(s,p));
        const q=plan&&choices.find(q=>q.a.name===plan.attack);
        if(q){audit.push({turn:s.turn,why:'drago-v2-apex-selection',attack:q.a.name,source:q.source,
          score:plan.score,claim:plan.claim,ko:plan.ko,packets:plan.packets,outcome:plan.outcome,
          copycatRisk:plan.risk,secondTurnWorst:plan.secondTurnWorst??null});
          pending={kind:'apex',attack:q.a.name};return new ResolvePromptAction(prompt.id,q.a);}
      }
      const attackOptions=[];const oppWall=wall(opp.active),muscle=(Array.isArray(act.tools)?act.tools:(act.tools?.cards??[])).some(c=>c.name==='Muscle Band')?20:0;
      const weakness=1; // Dragon attacker does not inherit Psychic weakness exploitation from opposing Clefairy.
      const benchKOs=(amount,counters=false)=>{
        const targets=opp.bench.filter(occupied).filter(x=>counters||!wall(x)).map(x=>({hp:hp(x),p:prizeValue(x)}));
        if(!counters)return targets.filter(x=>x.hp<=amount).sort((a,b)=>b.p-a.p).slice(0,3).reduce((a,x)=>a+x.p,0);
        const dp=Array(amount+1).fill(0);for(const x of targets)for(let k=amount;k>=x.hp;k--)dp[k]=Math.max(dp[k],dp[k-x.hp]+x.p);return dp[amount];
      };
      for(const c of prompt.cards)for(const a of c.attacks??[]){
        if(!prompt.validate(a))continue;
        if(a.name.endsWith('-GX')&&p.usedGX)continue;
        const base=Number(a.damage)||0;
        const dmg=Math.max(0,(base+muscle)*weakness);
        const bp=a.name==='Phantom Dive'?benchKOs(60,true):a.name==='Trifrost'?benchKOs(110):0;
        const score=pickApexScore({attack:a.name,damage:dmg,targetHP:hp(opp.active),targetPrizes:prizeValue(opp.active),remainingPrizes:nPrizes(p),wall:oppWall,benchPrizes:bp,ownGX:p.usedGX,ownHP:hp(act),basicTarget:pokemon(opp.active)?.stage===Stage.BASIC,opponentHand:opp.hand.cards.length});
        attackOptions.push({a,score,source:c.fullName});
      }
      attackOptions.sort((a,b)=>b.score-a.score);if(attackOptions.length){const q=attackOptions[0];audit.push({turn:s.turn,why:'drago-apex-selection',attack:q.a.name,source:q.source,score:q.score});pending={kind:'apex',attack:q.a.name};return new ResolvePromptAction(prompt.id,q.a);}
    }
    if(prompt instanceof PutDamagePrompt&&pending?.kind==='apex'&&pending.attack==='Phantom Dive'&&prompt.playerType===PlayerType.TOP_PLAYER&&prompt.slots.includes(SlotType.BENCH)&&prompt.damage===60){
      const targets=prompt.maxAllowedDamage.filter(x=>x.target.player===PlayerType.TOP_PLAYER&&x.target.slot===SlotType.BENCH&&x.damage>0&&occupied(opp.bench[x.target.index]));
      if(targets.length){
        if(tacticsV2){
          const ctx=attackContext(s,p),byKey=new Map(targets.map(x=>['b'+x.target.index,x]));
          const rs=ctx.targets.filter(r=>byKey.has(r.key)).map(r=>({...r,cap:byKey.get(r.key).damage}));
          const convert=alloc=>alloc.map(x=>({target:byKey.get(x.key).target,damage:x.amount}));
          const plan=tactics.chooseCounters(ctx,rs,prompt.damage,alloc=>prompt.validate(convert(alloc),s));
          if(plan){const value=convert(plan.allocation);audit.push({turn:s.turn,why:'drago-v2-phantom-allocation',
            allocation:value.map(x=>[x.target.index,x.damage]),claim:plan.claim,ko:plan.ko});
            return new ResolvePromptAction(prompt.id,value);}
        }
        // Complete allocation enumeration, score immediate Prize KOs then
        // damage on key matchup tech, not future hidden draws.
        let best=null;const rec=(i,left,alloc)=>{
          if(i===targets.length){if(left)return;const value=alloc.filter(x=>x.damage>0);if(!prompt.validate(value,s))return;
            let score=0;for(const x of value){const q=opp.bench[x.target.index];score+=(x.damage>=hp(q)?300*prizeValue(q):0)+Math.min(hp(q),x.damage)*(name(q)==="Lillie's Clefairy ex"?3:name(q)==='Mimikyu'?2:1);}
            if(!best||score>best.score)best={score,value};return;
          }
          for(let d=0;d<=left;d+=10)rec(i+1,left-d,[...alloc,{target:targets[i].target,damage:d}]);
        };rec(0,60,[]);if(best){audit.push({turn:s.turn,why:'drago-phantom-allocation',allocation:best.value.map(x=>[x.target.index,x.damage])});return new ResolvePromptAction(prompt.id,best.value);}
      }
    }
    if(prompt instanceof ChoosePokemonPrompt){
      if(tacticsV2&&pending?.kind==='apex'&&['Trifrost','Dragon Laser'].includes(pending.attack)&&
        prompt.playerType===PlayerType.TOP_PLAYER&&prompt.message===GameMessage.CHOOSE_POKEMON_TO_DAMAGE){
        const ts=targetRows(opp).filter(r=>r.key==='a'?prompt.slots.includes(SlotType.ACTIVE):prompt.slots.includes(SlotType.BENCH));
        const byKey=new Map(ts.map(r=>[r.key,r.s]));
        const convert=keys=>keys.map(key=>byKey.get(key));
        const plan=tactics.chooseDamageTargets(pending.attack,attackContext(s,p),ts.map(r=>r.key),
          prompt.options.min,prompt.options.max,keys=>prompt.validate(convert(keys),s));
        if(plan){audit.push({turn:s.turn,why:'drago-v2-damage-targets',attack:pending.attack,keys:plan.keys,claim:plan.claim,ko:plan.ko});
          return new ResolvePromptAction(prompt.id,convert(plan.keys));}
      }
      if(prompt.playerType===PlayerType.BOTTOM_PLAYER&&prompt.slots.includes(SlotType.BENCH)&&[GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_SWITCH].includes(prompt.message)){
        const xs=p.bench.filter(x=>occupied(x)&&prompt.validate([x],s)).sort((a,b)=> {
          const score=x=>wall(opp.active)&&name(x)===LELE&&energy(x).length>=2?400:dragon(x)&&power(s,x).ready?300:name(x)===BUDEW?120:dragon(x)?80-power(s,x).missing*10:10;
          return score(b)-score(a);
        });if(xs.length)return new ResolvePromptAction(prompt.id,[xs[0]]);
      }
      if(prompt.playerType===PlayerType.TOP_PLAYER&&prompt.slots.includes(SlotType.BENCH)&&[GameMessage.CHOOSE_POKEMON_TO_SWITCH,GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_DAMAGE].includes(prompt.message)){
        const xs=opp.bench.filter(x=>occupied(x)&&prompt.validate([x],s));
        const score=x=>(wall(x)?-500:0)+(hp(x)<=200?300*prizeValue(x):0)+(name(x)==="Lillie's Clefairy ex"?220:0)+(pokemon(x)?.fullName==='Mimikyu GRI'?150:0)-hp(x)/10;
        xs.sort((a,b)=>score(b)-score(a));if(xs.length)return new ResolvePromptAction(prompt.id,[xs[0]]);
      }
    }
    if(pending?.kind==='crispin'&&prompt instanceof AttachEnergyPrompt&&prompt.message===GameMessage.ATTACH_ENERGY_CARDS){
      const best=bestAttacker(s,p);
      if(best){const opts=prompt.cardList.cards.map(c=>({to:best.t,card:c})).filter(x=>prompt.validate([x],s)).sort((a,b)=>power(s,best.s,[a.card]).missing-power(s,best.s,[b.card]).missing);
        if(opts.length){pending=null;return new ResolvePromptAction(prompt.id,[opts[0]]);}}
    }
    if(!(prompt instanceof ChooseCardsPrompt))return;
    if(pending?.kind==='search'&&prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
      const xs=p.hand.cards.slice().sort((a,b)=>discardScore(s,p,b)-discardScore(s,p,a));const selected=[];
      for(const c of xs){if(selected.length>=prompt.options.max)break;if(selected.length+1<prompt.options.min||prompt.validate([...selected,c],s))selected.push(c);}
      if(prompt.validate(selected,s))return new ResolvePromptAction(prompt.id,selected);
    }
    if(pending?.kind==='search'&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const wanted=pending.wanted;const c=prompt.cards.cards.find(c=>c.name===wanted&&prompt.validate([c],s));
      if(!c)failed.add('target:'+wanted);pending=null;const sel=c?[c]:[];
      if(prompt.validate(sel,s)){audit.push({turn:s.turn,why:'drago-search-target',wanted,selected:c?.name??null});return new ResolvePromptAction(prompt.id,sel);}
    }
    if(pending?.kind==='vip'&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
      const sel=chooseBench(s,p,prompt);pending=null;if(prompt.validate(sel,s)){audit.push({turn:s.turn,why:'drago-vip-targets',cards:sel.map(c=>c.name)});return new ResolvePromptAction(prompt.id,sel);}
    }
    if(pending?.kind==='compressor'&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
      const names=distinctDonors(p),selected=[];
      for(const n of donors){if(selected.length>=prompt.options.max)break;if(names.has(n))continue;const c=prompt.cards.cards.find(x=>x.name===n);if(c&&prompt.validate([...selected,c],s))selected.push(c);}
      pending=null;if(prompt.validate(selected,s)){audit.push({turn:s.turn,why:'drago-compress-payloads',cards:selected.map(c=>c.name)});return new ResolvePromptAction(prompt.id,selected);}
    }
    if(pending?.kind==='crispin'&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const xs=[];for(const n of ['Grass Energy','Fire Energy']){const c=prompt.cards.cards.find(x=>x.name===n);if(c&&prompt.validate([...xs,c],s))xs.push(c);}
      if(prompt.validate(xs,s))return new ResolvePromptAction(prompt.id,xs);
    }
    if(pending?.kind==='legacy'&&prompt.cards===p.discard&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const rs=rows(p);const score=c=>c.name==='Double Dragon Energy'?400:c.name===STAR&&count(p,V)&&!get(p,STAR)?350:c.name==='Guzma'||c.name==='Prime Catcher'?250:/Grass Energy|Fire Energy/.test(c.name)?200:drawSupport.test(c.name)?150:donors.includes(c.name)?-100:40;
      const xs=p.discard.cards.slice().sort((a,b)=>score(b)-score(a)),sel=[];
      for(const c of xs){if(sel.length>=prompt.options.max)break;if(sel.length+1<prompt.options.min||prompt.validate([...sel,c],s))sel.push(c);}
      pending=null;if(prompt.validate(sel,s)){audit.push({turn:s.turn,why:'drago-legacy-recovery',cards:sel.map(c=>c.name)});return new ResolvePromptAction(prompt.id,sel);}
    }
  }
  function plan(s,p){
    const o=other(s,p),act=p.active,rs=rows(p),ds=rs.filter(x=>dragon(x.s)),best=bestAttacker(s,p),need=payloadCount(p),hand=p.hand.cards;
    const activeApex=tacticsV2&&name(act)===STAR&&power(s,act).ready?apexFromDiscard(s,p):null;
    if(s.turn>=2&&activeApex?.outcome==='win'){
      const a=emit(s,new AttackAction(id,'Apex Dragon'),'drago-v2-immediate-terminal',{attack:activeApex.attack,claim:activeApex.claim,ko:activeApex.ko});
      if(a)return a;
    }
    if(!p.cannotPlayItemCards&&s.turn<=2&&free(p)>=0&&ds.length<2){const a=playable(s,p,'Battle VIP Pass','drago-first-turn-vip');if(a){pending={kind:'vip'};return a;}}
    if(ds.length<2&&free(p)>=0){const v=get(p,V);if(v){const a=emit(s,action(p,v,slot(SlotType.BENCH,free(p))),'drago-deploy-basic');if(a)return a;}
      if(ds.length===0){const a=search(s,p,V);if(a)return a;}}
    if(s.turn>=3){const ev=get(p,STAR);if(ev)for(const r of ds.filter(x=>name(x.s)===V)){const a=emit(s,action(p,ev,r.t),'drago-evolve');if(a)return a;}
      if(!get(p,STAR)&&ds.some(x=>name(x.s)===V)&&count(p,STAR)<2){const a=search(s,p,STAR);if(a)return a;}}
    if(!p.cannotPlayItemCards&&need<2&&!failed.has('compressor')){const a=playable(s,p,'Battle Compressor','drago-compress');if(a){pending={kind:'compressor'};failed.add('compressor');return a;}}
    if(engineV3){
      const handBlock=v7HandBlock(s,p,best);if(handBlock)return handBlock;
      const temple=v3Temple(s,p,best);if(temple)return temple;
      if(need===0&&hand.some(c=>donors.includes(c.name))&&!p.cannotPlayItemCards){
        const desired=[...(count(p,V)+count(p,STAR)<2?[V]:[]),...(count(p,V)&&!get(p,STAR)?[STAR]:[]),...(!have(p,LATIAS)?[LATIAS]:[]),...(!have(p,LELE)?[LELE]:[]),V,STAR];
        for(const n of desired){const a=search(s,p,n);if(a)return a;}
      }
      if(ds.length===0){const a=v3Support(s,p,best);if(a)return a;}
      // Attach Muscle Band to the real attacker, not an inert support Basic.
      if(best&&get(p,'Muscle Band')&&!tools(best.s).length){
        const a=playable(s,p,'Muscle Band','drago-v3-attacker-muscle-band',best.t);if(a)return a;
      }
    }
    // Fund an actual attacker rather than spreading Energy over support.
    const viableWallApex=tacticsV2&&activeApex&&(activeApex.damage.a>0||activeApex.claim>0);
    const antiWall=wallFor(s,o.active)&&!viableWallApex&&(!o.bench.some(x=>occupied(x)&&!wallFor(s,x))||nPrizes(p)<=2);
    if(antiWall&&knownDeck(LELE)&&!have(p,LELE)&&free(p)>=0){const a=search(s,p,LELE);if(a)return a;}
    if(antiWall&&get(p,LELE)&&free(p)>=0&&!count(p,LELE)){const a=emit(s,action(p,get(p,LELE),slot(SlotType.BENCH,free(p))),'drago-deploy-wall-answer');if(a)return a;}
    const anti=antiWall?rs.find(x=>name(x.s)===LELE&&energy(x.s).length<2):null;
    const fund=anti??best;
    if(fund&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){
      const es=hand.filter(c=>c.superType===SuperType.ENERGY&&(!anti||c.name!=='Double Dragon Energy'));
      es.sort((a,b)=>power(s,fund.s,[a]).missing-power(s,fund.s,[b]).missing||Number(b.name==='Double Dragon Energy')-Number(a.name==='Double Dragon Energy'));
      if(anti||!power(s,fund.s).ready)for(const e of es){const a=emit(s,action(p,e,fund.t),'drago-fund',{card:e.name,target:name(fund.s)});if(a)return a;}
    }
    if(best&&!power(s,best.s).ready&&canSupport(s,p)){const a=playable(s,p,'Crispin','drago-crispin');if(a){pending={kind:'crispin'};return a;}}
    if(best&&name(best.s)===STAR&&!p.usedVSTAR&&p.deck.cards.length>12&&(!power(s,best.s).ready||need===0||hand.length<=3)){
      const a=emit(s,new UseAbilityAction(id,'Legacy Star',best.t),'drago-legacy-star');if(a){pending={kind:'legacy'};return a;}
    }
    if(engineV3){
      // Try a free retreat before spending a Supporter to pivot.
      if(best&&name(best.s)===STAR&&power(s,best.s).ready&&best.s!==act&&p.retreatedTurn!==s.turn){
        const a=emit(s,new RetreatAction(id,p.bench.indexOf(best.s)),'drago-v3-ready-pivot');if(a)return a;
      }
      const a=v3Support(s,p,best);if(a)return a;
    }
    if(antiWall&&name(act)!==LELE&&p.retreatedTurn!==s.turn){const i=p.bench.findIndex(x=>name(x)===LELE&&energy(x).length>=2);if(i>=0){const a=emit(s,new RetreatAction(id,i),'drago-pivot-wall-answer');if(a)return a;}}
    if(!antiWall&&name(act)!==STAR&&best&&name(best.s)===STAR&&power(s,best.s).ready&&p.retreatedTurn!==s.turn){
      const i=p.bench.indexOf(best.s);if(i>=0){const a=emit(s,new RetreatAction(id,i),'drago-pivot-funded');if(a)return a;}
    }
    // Gust only when mandatory self-switch can leave a funded attack.
    if(wallFor(s,o.active)&&o.bench.some(x=>occupied(x)&&!wallFor(s,x))&&canSupport(s,p)){
      const bench=rs.filter(x=>x.s!==act);
      const ready=x=>name(x)===STAR&&power(s,x).ready&&need>0||name(x)===LELE&&energy(x).length>=2;
      if((!bench.length&&ready(act))||bench.some(x=>ready(x.s))){
        const a=playable(s,p,'Guzma','drago-gust-wall-bypass');if(a)return a;
      }
    }
    // Real attack opportunity dominates generic overdevelopment. If wall
    // blocks direct damage, keep improving the answer unless useful bench
    // counter placement or Timeless is already available.
    if(s.turn>=2&&name(act)===STAR&&power(s,act).ready&&need>0){
      const useful=tacticsV2?!!activeApex&&activeApex.score>0:
        !wall(o.active)||distinctDonors(p).has('Dialga-GX')||(distinctDonors(p).has('Dragapult ex')&&o.bench.some(occupied));
      if(useful){const a=emit(s,new AttackAction(id,'Apex Dragon'),'drago-funded-apex');if(a)return a;}
    }
    if(s.turn>=2&&name(act)===LELE&&antiWall){const a=emit(s,new AttackAction(id,'Energy Drive'),'drago-wall-answer-attack');if(a)return a;}
    if(s.turn>=2&&name(act)===BUDEW&&s.turn<=6){const a=emit(s,new AttackAction(id,'Itchy Pollen'),'drago-budew-lock');if(a)return a;}
    // Use Celestial Roar only as fallback with an underfunded active V.
    // Pinned implementation may attach only Basic Energy, so don't assume
    // Special Energy acceleration as evidence of paper correctness.
    if(s.turn>=2&&name(act)===V&&!power(s,act).ready&&energy(act).length&&p.deck.cards.length>12&&hand.length<=4){const a=emit(s,new AttackAction(id,'Celestial Roar'),'drago-roar-fallback');if(a)return a;}
  }
  if(engineV3){
    for(const tactic of ai.tactics??[]){
      if(tactic.constructor.name!=='PlayBasicTactic'||!tactic.useTactic)continue;
      const old=tactic.useTactic.bind(tactic);
      tactic.useTactic=function(s,p){
        const a=old(s,p),c=p.hand.cards[a?.handIndex];
        if(a&&c&&donors.includes(c.name)&&count(p,V)+count(p,STAR)>0){
          audit.push({turn:s.turn,why:'drago-v3-preserve-payload',card:c.name});return undefined;
        }
        // Never fill the only open engine slot with an inert payload.
        if(a&&c&&donors.includes(c.name)&&free(p)>=0){audit.push({turn:s.turn,why:'drago-v3-reserve-engine-slot',card:c.name});return undefined;}
        return a;
      };
    }
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();searches=0;}
    return plan(state,p)||original(state);
  };
  return audit;
}
module.exports={installRegidragoPilot,apexFunding,taxedApexFunding,publicTaxAmount,pickApexScore};
