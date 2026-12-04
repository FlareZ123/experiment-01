'use strict';
// v17: actor-visible Regidrago tempo. Keep the existing v16 policy as a
// separate comparison. These are tactical estimates, not game-rule oracles.
const path=require('node:path');
const {installThinOpeningRescue}=require('./agent31-thin-opening-rescue.cjs');
const {installExitToolPriority}=require('./agent31-exit-tool-priority.cjs');
const {installThinDenial}=require('./agent31-thin-denial.cjs');
const {installDrawAccess}=require('./agent31-draw-access.cjs');
const {toolCards}=require('./agent48-control-mobility.cjs');
const {arvenPair}=require('./agent48-connector-conversion-v16.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",LATIAS='Latias ex SSP';
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
const cards=x=>x?.cards??[];
const occupied=x=>!!pokemon(x);
const rows=p=>[p.active,...p.bench].filter(occupied);
const drago=x=>/^Regidrago V(?:STAR)?$/.test(pokemon(x)?.name??'');
const visibleDrago=o=>!!o&&rows(o).some(drago);
const countP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const energyUnits=x=>cards(x?.energies).reduce((n,c)=>n+(['Double Dragon Energy','Double Colorless Energy','Twin Energy','Double Turbo Energy'].includes(c.name)?2:1),0);
const visibleMaxDragoUnits=o=>Math.max(0,...rows(o).filter(drago).map(energyUnits));
const other=(s,p)=>s.players.find(x=>x.id!==p.id);
const freeSlots=p=>p.bench.filter(x=>!occupied(x)&&cards(x).length===0).length;
function shouldHoldDenial({turn,activeName,activePsychic,otherEngineInPlay,otherVHeld,freeSlots,clefairyInPlay,visibleDrago,maxDragoUnits}) {
  return turn>1&&turn<=5&&activeName===V&&activePsychic>=1&&visibleDrago&&maxDragoUnits<3&&
    (otherEngineInPlay||(otherVHeld&&freeSlots>=(clefairyInPlay?1:2)));
}
function shouldSkipDenialPivot({visibleDrago,attack,retreatCost,ko}){
  return visibleDrago&&attack==='Shadow Mist'&&retreatCost>=2&&!ko;
}
function shouldReserveBench({turn,openingHint,activeName,engineCount,nonEngineBench,proposedName}){
  return turn<=2&&openingHint&&activeName===V&&engineCount<2&&nonEngineBench>=1&&
    ['Mimikyu PAL','Mimikyu GRI','Wobbuffet PHF','Girafarig LOT','Dialga-GX UPR','Trevenant & Dusknoir-GX SMP','Marshadow UNB'].includes(proposedName);
}
function rondoKO({benchCount,targetHP,damage=0,weaknessLive,toolCount=0}){
  return weaknessLive&&toolCount===0&&targetHP>damage&&(20+20*benchCount)*2>=targetHP-damage;
}
function holdNativeDenial(s,p){
  const o=other(s,p);if(!o)return false;
  return shouldHoldDenial({turn:s.turn,activeName:full(p.active),activePsychic:countP(p.active),
    otherEngineInPlay:p.bench.some(x=>[V,MAX].includes(full(x))),
    otherVHeld:cards(p.hand).some(c=>c.fullName===V),freeSlots:freeSlots(p),
    clefairyInPlay:rows(p).some(x=>full(x)===CLEF),visibleDrago:visibleDrago(o),maxDragoUnits:visibleMaxDragoUnits(o)});
}
function protectLiveRaihan(p,c){
  return c?.name==='Raihan'&&p.pokemonKnockedOutDuringOpponentsLastTurn===true&&cards(p.discard).some(x=>x.name==='Psychic Energy');
}
// v19: DDE denial and prize conversion, not the physical seat or seed.
function apexMissing(names,temple){
  const g=names.filter(x=>x==='Grass Energy').length,f=names.filter(x=>x==='Fire Energy').length;
  return Math.max(0,Math.max(0,2-g)+Math.max(0,1-f)-(temple?0:2*names.filter(x=>x==='Double Dragon Energy').length));
}
function templeDenialValue(energyRows){
  return energyRows.some(names=>apexMissing(names,false)<=1&&apexMissing(names,true)>apexMissing(names,false));
}
function permitRondoPivot({dragon,projectedKO,threat,activeFunded,activeProtected}){
  return dragon||projectedKO||!threat||(!activeFunded&&!activeProtected);
}
// v22: preserve early Shadow Mist denial unless a real prize conversion is available.
function openingDenial({turn,activeName,energyRows,temple,templeHeld,lethalRondo}){
  return turn<=4&&activeName===V&&!lethalRondo&&energyRows.length>0&&
    energyRows.every(xs=>apexMissing(xs,temple||templeHeld)>0);
}
function openingFogTargets({backup,energyHeld,activePsychic}){
  if(!activePsychic&&!energyHeld)return ['Psychic Energy',...(backup?[]:[V]),CLEF];
  return backup?[CLEF,'Psychic Energy']:[V,CLEF,...(energyHeld<2?['Psychic Energy']:[])];
}
function installRegidragoTempoV17(ai,seat,{v19=false,v22=false,v24=false,thinOpeningRescue=false,exitToolPriority=false,thinPreserveFloat=false,thinDenial=false,drawAccess=false,drawAccessTreasure=false,drawAccessHeldLele=false,drawAccessEngineArven=false,drawAccessLeleCopies=1}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {TrainerType,Stage}=engine('game/store/card/card-types');
  const {PassTurnAction}=engine('game/store/actions/game-actions');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const own=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>occupied(r.x));
  const free=p=>p.bench.findIndex(x=>!occupied(x)&&cards(x).length===0);
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const need=s=>Math.max(1,2-(st(s)==='Dimension Valley'?1:0)+(st(s)==='Wondrous Labyrinth Prism Star'?1:0));
  const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const handP=p=>cards(p.hand).filter(c=>c.name==='Psychic Energy');
  const hasTool=(x,n)=>toolCards(x).some(c=>c.name===n);
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
  const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  let turn=-1,pending=null,failedClef=false,prizeCount=-1,attempted=new Set(),doorTried=new Set();
  const priorKO=p=>p.pokemonKnockedOutDuringOpponentsLastTurn===true;
  const visibleClefDiscard=p=>cards(p.discard).some(c=>c.fullName===CLEF);
  const usableFssHost=p=>own(p).filter(r=>[V,MAX].includes(full(r.x)));
  const benchClef=p=>p.bench.findIndex(x=>full(x)===CLEF);
  // Prefer a funded or partly funded active/bench Clefairy if two exist.
  const clefRow=p=>v19?own(p).filter(r=>full(r.x)===CLEF).sort((a,b)=>countP(b.x)-countP(a.x)||Number(b.x===p.active)-Number(a.x===p.active))[0]:own(p).find(r=>full(r.x)===CLEF);
  const dragoEnergyRows=(s,p)=>rows(other(s,p)).filter(drago).map(x=>cards(x.energies).map(c=>c.name));
  const backup=p=>p.bench.some(x=>[V,MAX].includes(full(x)));
  const earlyDenial=(s,p)=>v22&&openingDenial({turn:s.turn,activeName:full(p.active),energyRows:dragoEnergyRows(s,p),temple:st(s)==='Temple of Sinnoh',templeHeld:!!get(p,'Temple of Sinnoh')&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,lethalRondo:!!clefRow(p)&&s.turn>1&&countP(clefRow(p).x)>=need(s)&&canKO(s,p,clefRow(p).x,other(s,p).active)});
  const protectTemple=(s,p)=>v19&&st(s)==='Temple of Sinnoh'&&(templeDenialValue(dragoEnergyRows(s,p))||earlyDenial(s,p));
  const liveThreat=(s,p)=>dragoEnergyRows(s,p).some(x=>apexMissing(x,st(s)==='Temple of Sinnoh')<=1)||protectTemple(s,p);
  const ownPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
  const gustHeld=(s,p)=>!!get(p,'Prime Catcher')&&!p.cannotPlayItemCards||support(s,p)&&!!(get(p,'Guzma')||get(p,"Boss's Orders"));
  const rondoDamage=(s,p)=>(20+20*(p.bench.filter(occupied).length+other(s,p).bench.filter(occupied).length));
  const activeFunded=(s,p)=>countP(p.active)>=(full(p.active)===MAX?(st(s)==='Dimension Valley'?2:3):full(p.active)===V?1:need(s));
  const safeActive=(s,p)=>full(p.active)==='Mimikyu PAL'||protectTemple(s,p)&&countP(p.active)>=1;
  function fairyLive(s,p,x){
    const o=other(s,p);
    if(['Path to the Peak','Silent Lab'].includes(st(s)))return false;
    if(['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pokemon(o.active)?.name)&&!hasTool(x,'Stealthy Hood'))return false;
    if([...rows(p),...rows(o)].some(y=>pokemon(y)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(y).length>0)&&!hasTool(x,'Stealthy Hood'))return false;
    if([...rows(p),...rows(o)].some(y=>pokemon(y)?.powers?.some(q=>q.name==='Power of Alchemy'))&&!hasTool(x,'Stealthy Hood'))return false;
    return true;
  }
  function canKO(s,p,clef,target){
    if(!drago(target)||!fairyLive(s,p,clef))return false;
    const o=other(s,p),benchCount=p.bench.filter(occupied).length+o.bench.filter(occupied).length;
    // Benched targets have shed their prior attack effects. Active targets
    // may retain a copied damage prevention effect; do not certify a KO
    // estimate there after Apex Dragon has been declared.
    if(target===o.active&&s.playerLastAttack?.[o.id]?.attack?.name==='Apex Dragon')return false;
    return rondoKO({benchCount,targetHP:pokemon(target).hp,damage:target.damage??0,weaknessLive:true,toolCount:toolCards(target).length});
  }
  function search(s,p,kind){
    if(attempted.has(kind)||p.cannotPlayItemCards)return;
    const item=kind==='recover-clef'?'Night Stretcher':'Fog Crystal';
    const a=play(s,p,item,'v17-search-'+kind);
    if(a){attempted.add(kind);pending={kind};return a;}
  }
  function fss(s,p,wanted){
    if(p.usedVSTAR||attempted.has('alchemy')||!wanted.length||cards(p.deck).length<=1)return;
    for(const r of usableFssHost(p).filter(r=>hasTool(r.x,'Forest Seal Stone'))){
      const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'v17-alchemy',{wanted,host:full(r.x)});
      if(a){attempted.add('alchemy');pending={kind:'alchemy',wanted};return a;}
    }
    for(const r of usableFssHost(p).filter(r=>!toolCards(r.x).length)){
      const a=play(s,p,'Forest Seal Stone','v17-fss-host',r.t);if(a)return a;
    }
  }
  function exactSearch(s,q,wanted,unrestricted=false){
    for(const n of wanted){
      const c=cards(q.cards).find(c=>(c.fullName===n||c.name===n)&&q.validate([c],s));
      if(c)return [c];
    }
    if(!unrestricted&&q.validate([],s))return [];
    const c=cards(q.cards).find(c=>q.validate([c],s));return c?[c]:null;
  }
  function resolve(s,p,q){
    if(!pending)return;
    const k=pending.kind,o=other(s,p);
    if(k==='arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
      const xs=cards(q.cards),host=usableFssHost(p).some(r=>!toolCards(r.x).length);
      const names=host&&!p.usedVSTAR?['Forest Seal Stone','Float Stone','Stealthy Hood']:['Float Stone','Stealthy Hood','Forest Seal Stone'];
      const pair=arvenPair({items:xs.filter(c=>c.trainerType===TrainerType.ITEM),tools:xs.filter(c=>c.trainerType===TrainerType.TOOL),validate:a=>q.validate(a,s),itemNames:['Fog Crystal'],toolNames:names});
      pending=null;
      if(pair){audit.push({turn:s.turn,why:'v17-arven-clefairy-route',selected:pair.map(c=>c.fullName)});return new ResolvePromptAction(q.id,pair);}
    }
    if(['clef','opening','energy','recover-clef','alchemy','raihan-search'].includes(k)&&q instanceof ChooseCardsPrompt&&q.cards===(k==='recover-clef'?p.discard:p.deck)&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const wanted=k==='opening'?openingFogTargets({backup:backup(p),energyHeld:handP(p).length,activePsychic:countP(p.active)}):k==='clef'?(v22&&!backup(p)&&s.turn<=4?[CLEF,...openingFogTargets({backup:false,energyHeld:handP(p).length,activePsychic:countP(p.active)}).filter(n=>n!==CLEF)]:[CLEF,'Psychic Energy']):k==='energy'?['Psychic Energy']:k==='recover-clef'?[CLEF]:pending.wanted;
      const selected=exactSearch(s,q,wanted,['alchemy','raihan-search'].includes(k));
      pending=null;
      if(k==='clef'&&!selected?.some(c=>c.fullName===CLEF))failedClef=true;
      if(selected){audit.push({turn:s.turn,why:'v17-search-result',kind:k,selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
    }
    if(k==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
      const to=tgt(SlotType.BENCH,pending.index);pending=null;
      for(const e of handP(p)){
        const value=[{to,card:e}];if(q.validate(value,s)){audit.push({turn:s.turn,why:'v17-door-clefairy',index:to.index});return new ResolvePromptAction(q.id,value);}
      }
    }
    if(k==='raihan'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
      const to=pending.target;
      for(const e of cards(p.discard).filter(c=>c.name==='Psychic Energy')){
        const value=[{to,card:e}];if(q.validate(value,s)){
          const want=['Prime Catcher','Dimension Valley',LATIAS,'Psychic Energy',MAX,"Lillie's Determination"];
          pending={kind:'raihan-search',wanted:want.filter(n=>!get(p,n))};
          audit.push({turn:s.turn,why:'v17-raihan-clefairy',index:to.index});return new ResolvePromptAction(q.id,value);
        }
      }
    }
    if((k==='gust'||k==='boss')&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
      if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[pending.oppIndex];if(drago(x)&&q.validate([x],s)){audit.push({turn:s.turn,why:k==='boss'?'v19-direct-gust-drago':'v17-gust-drago',index:pending.oppIndex});if(k==='boss')pending=null;return new ResolvePromptAction(q.id,[x]);}}
      if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[pending.ownIndex];if(full(x)===CLEF&&q.validate([x],s)){audit.push({turn:s.turn,why:'v17-promote-rondo',index:pending.ownIndex});pending=null;return new ResolvePromptAction(q.id,[x]);}}
    }
  }
  function root(s,p){
    const o=other(s,p),hint=visibleDrago(o)||rows(o).some(x=>full(x)===LATIAS);
    if(!hint)return;
    if(s.turn<=5&&full(p.active)===V&&!p.bench.some(x=>[V,MAX].includes(full(x)))&&
       get(p,V)&&freeSlots(p)>=(visibleDrago(o)&&!clefRow(p)?2:1)){
      const a=play(s,p,V,'v17-establish-alternate-engine',tgt(SlotType.BENCH,free(p)));if(a)return a;
    }
    if(!visibleDrago(o))return;
    if(earlyDenial(s,p)){
      if(st(s)!=='Temple of Sinnoh'&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards){
        const a=play(s,p,'Temple of Sinnoh','v22-early-temple');if(a)return a;
      }
      if(!countP(p.active)&&manual(s,p)&&handP(p).length){
        const a=play(s,p,'Psychic Energy','v22-fund-shadow-mist',tgt(SlotType.ACTIVE));if(a)return a;
      }
      if(!backup(p)&&free(p)>=0){
        const a=play(s,p,V,'v22-backup-engine',tgt(SlotType.BENCH,free(p)));if(a)return a;
      }
      if((!backup(p)&&free(p)>=0||!countP(p.active)&&manual(s,p)&&!handP(p).length)){
        const a=search(s,p,'opening');if(a)return a;
      }
      // v24: an active-evolution veto is not a veto on the benched
      // engine. Execute its legal evolution before the lower pilot can
      // spend the opportunity on an active evolution/pass.
      if(v24&&get(p,MAX)){
        for(const row of own(p).filter(r=>r.x!==p.active&&full(r.x)===V)){
          const a=play(s,p,MAX,'v24-evolve-backup-under-denial',row.t);if(a)return a;
        }
      }
      // Let the lower engine develop other resources, but guard its final
      // retreat/evolution/attack below. Do not spend this turn on Rondo.
      return;
    }
    let c=clefRow(p);
    if(!c&&free(p)>=0&&s.turn<=10){
      const a=play(s,p,CLEF,'v17-bench-clefairy',tgt(SlotType.BENCH,free(p)));if(a)return a;
      if(visibleClefDiscard(p)){const a=search(s,p,'recover-clef');if(a)return a;}
      if(!failedClef&&!visibleClefDiscard(p)&&!cards(p.lostzone).some(x=>x.fullName===CLEF)&&(handP(p).length>0||rows(p).some(x=>full(x)===MAX))){
        const a=search(s,p,'clef');if(a)return a;
        if(!get(p,'Fog Crystal')&&support(s,p)&&!attempted.has('arven')){
          const a=play(s,p,'Arven','v17-arven-for-clefairy');if(a){attempted.add('arven');pending={kind:'arven'};return a;}
        }
        const a2=fss(s,p,[CLEF,'Psychic Energy']);if(a2)return a2;
      }
    }
    c=clefRow(p);if(!c)return;
    const temple=protectTemple(s,p);
    // Don't turn off our own denial just to buy one cheap attack into a
    // support Basic. Fund through the engine/attachments instead.
    if(v19&&temple&&c.x!==p.active&&countP(c.x)<need(s)&&!drago(o.active)&&!gustHeld(s,p)&&!get(p,'Psychic Energy')&&!rows(p).some(x=>full(x)===MAX))return;
    if(s.turn<=12&&countP(c.x)<need(s)){
      if(!temple&&countP(c.x)>=1&&st(s)!=='Dimension Valley'&&get(p,'Dimension Valley')&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards){
        const a=play(s,p,'Dimension Valley','v17-valley-rondo-cost');if(a)return a;
      }
      // Underworld Door must fund a benched Psychic target. Do not spend
      // the last held Energy manually before trying this drawing route.
      if(c.x!==p.active&&handP(p).length&&cards(p.deck).length>2){
        for(const r of own(p).filter(r=>full(r.x)===MAX)){
          const card=pokemon(r.x);
          if(doorTried.has(card)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',card)===true)continue;
          doorTried.add(card);
          const a=emit(s,new UseAbilityAction(id,'Underworld Door',r.t),'v17-fund-rondo-door',{index:c.t.index});
          if(a){pending={kind:'door',index:c.t.index};return a;}
        }
      }
      if(manual(s,p)&&handP(p).length){const a=play(s,p,'Psychic Energy','v17-fund-rondo-manual',c.t);if(a)return a;}
      if(!handP(p).length&&manual(s,p)){const a=search(s,p,'energy');if(a)return a;}
      if(support(s,p)&&priorKO(p)&&cards(p.discard).some(x=>x.name==='Psychic Energy')&&!attempted.has('raihan')){
        const a=play(s,p,'Raihan','v17-live-raihan-funding');if(a){attempted.add('raihan');pending={kind:'raihan',target:c.t};return a;}
      }
      if(countP(c.x)>=1&&!handP(p).length&&!attempted.has('alchemy')){
        const wanted=temple?(manual(s,p)?['Psychic Energy']:[]):manual(s,p)?['Dimension Valley','Psychic Energy']:['Dimension Valley'];
        if(wanted.length){const a=fss(s,p,wanted);if(a)return a;}
      }
    }
    if(countP(c.x)<need(s)||!fairyLive(s,p,c.x))return;
    if(c.x===p.active){
      if(canKO(s,p,c.x,o.active)){const a=emit(s,new AttackAction(id,'Full Moon Rondo'),'v17-rondo-active-conversion');if(a)return a;}
      if(v19&&support(s,p)&&get(p,"Boss's Orders")){
        const targets=o.bench.map((x,index)=>({x,index})).filter(r=>canKO(s,p,c.x,r.x)).sort((a,b)=>energyUnits(b.x)-energyUnits(a.x)||a.index-b.index);
        if(targets.length){const a=play(s,p,"Boss's Orders",'v19-boss-rondo');if(a){pending={kind:'boss',oppIndex:targets[0].index};return a;}}
      }
      return;
    }
    if(canKO(s,p,c.x,o.active)&&p.retreatedTurn!==s.turn){
      const a=emit(s,new RetreatAction(id,c.t.index),'v17-pivot-rondo');if(a)return a;
      if(pokemon(p.active)?.stage===Stage.BASIC&&!rows(p).some(x=>full(x)===LATIAS)&&free(p)>=0){
        const a=play(s,p,LATIAS,'v17-latias-pivot',tgt(SlotType.BENCH,free(p)));if(a)return a;
      }
    }
    const targets=o.bench.map((x,index)=>({x,index})).filter(r=>canKO(s,p,c.x,r.x)).sort((a,b)=>energyUnits(b.x)-energyUnits(a.x)||(b.x.damage??0)-(a.x.damage??0)||a.index-b.index);
    if(targets.length){
      if(v19&&support(s,p)&&get(p,"Boss's Orders")&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,c.t.index),'v19-pivot-for-boss');if(a)return a;}
      const plan={kind:'gust',oppIndex:targets[0].index,ownIndex:c.t.index};
      const a=play(s,p,'Prime Catcher','v17-prime-rondo')||(support(s,p)&&play(s,p,'Guzma','v17-guzma-rondo'));
      if(a){pending=plan;return a;}
    }
  }
  // Suppress only the generic redundant opening Basic proposal. Native
  // legality and the other explicit setup policies remain in force.
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    const kind=tactic.constructor.name;
    if(v19&&kind.includes('Stadium')){tactic.useTactic=function(s,p){const a=old(s,p),c=cards(p.hand)[a?.handIndex];if(c&&protectTemple(s,p)&&c.trainerType===TrainerType.STADIUM&&c.name!=='Temple of Sinnoh')return undefined;return a;};continue;}
    if(v19&&kind==='RetreatTactic'){tactic.useTactic=function(s,p){const a=old(s,p),o=other(s,p),x=p.bench[a?.benchIndex];if(a&&x&&full(x)===CLEF&&visibleDrago(o)&&!gustHeld(s,p)&&!permitRondoPivot({dragon:drago(o.active),projectedKO:rondoDamage(s,p)>=Math.max(0,(pokemon(o.active)?.hp??Infinity)-(o.active.damage??0)),threat:liveThreat(s,p),activeFunded:activeFunded(s,p),activeProtected:safeActive(s,p)})){audit.push({turn:s.turn,why:'v19-veto-low-value-rondo-pivot'});return undefined;}return a;};continue;}
    if(kind!=='PlayBasicTactic')continue;
    tactic.useTactic=function(s,p){
      const a=old(s,p),o=other(s,p);
      if(!a||p.id!==id||!o)return a;
      const engineCount=rows(p).filter(x=>[V,MAX].includes(full(x))).length;
      const nonEngineBench=p.bench.filter(x=>occupied(x)&&![V,MAX].includes(full(x))).length;
      const proposedName=cards(p.hand)[a.handIndex]?.fullName;
      if(shouldReserveBench({turn:s.turn,openingHint:visibleDrago(o)||rows(o).some(x=>full(x)===LATIAS),activeName:full(p.active),engineCount,nonEngineBench,proposedName})){
        audit.push({turn:s.turn,why:'v17-reserve-opening-bench',proposedName});return undefined;
      }
      return a;
    };
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;attempted=new Set();doorTried=new Set();}
    const n=cards(p.prizes).length;if(n!==prizeCount){prizeCount=n;failedClef=false;}
    pending=null;
    const a=root(s,p);if(a)return a;
    const fallback=original(s);
    // Explicit lower policies may also select a Stadium or retreat, so
    // enforce the same guard at the final root boundary. Substitute only
    // a native-valid attack from the present Active, else pass.
    if(v22&&fallback&&earlyDenial(s,p)&&countP(p.active)>0){
      const c=cards(p.hand)[fallback.handIndex],kind=fallback.constructor.name;
      const activeEvolution=kind==='PlayCardAction'&&c?.fullName===MAX&&fallback.target?.slot===SlotType.ACTIVE;
      const prematurePivot=kind==='RetreatAction';
      const otherAttack=kind==='AttackAction'&&fallback.attackName!=='Shadow Mist';
      const endsTurn=kind==='PassTurnAction'||otherAttack;
      if(activeEvolution||prematurePivot||endsTurn){
        const a=emit(s,new AttackAction(id,'Shadow Mist'),'v22-preserve-denial',{replaced:kind});if(a)return a;
        if(activeEvolution||prematurePivot)return new PassTurnAction(id);
      }
    }
    if(v19&&fallback){
      const o=other(s,p),c=cards(p.hand)[fallback.handIndex],x=p.bench[fallback.benchIndex];
      const stadiumVeto=protectTemple(s,p)&&fallback.constructor.name==='PlayCardAction'&&c?.trainerType===TrainerType.STADIUM&&c.name!=='Temple of Sinnoh';
      const pivotVeto=fallback.constructor.name==='RetreatAction'&&full(x)===CLEF&&visibleDrago(o)&&!gustHeld(s,p)&&!permitRondoPivot({dragon:drago(o.active),projectedKO:rondoDamage(s,p)>=Math.max(0,(pokemon(o.active)?.hp??Infinity)-(o.active.damage??0)),threat:liveThreat(s,p),activeFunded:activeFunded(s,p),activeProtected:safeActive(s,p)});
      if(stadiumVeto||pivotVeto){
        const attacks=[...(pokemon(p.active)?.attacks??[])].map(a=>a.name);
        for(const n of attacks){const a=emit(s,new AttackAction(id,n),stadiumVeto?'v19-preserve-temple-attack':'v19-avoid-low-value-pivot-attack');if(a)return a;}
        audit.push({turn:s.turn,why:stadiumVeto?'v19-preserve-temple-pass':'v19-avoid-low-value-pivot-pass'});
        return new PassTurnAction(id);
      }
    }
    if(holdNativeDenial(s,p)&&fallback?.constructor.name==='PassTurnAction'){
      const a=emit(s,new AttackAction(id,'Shadow Mist'),'v17-preserved-shadow-mist');if(a)return a;
    }
    return fallback;
  };
  if(drawAccess)installDrawAccess(ai,seat,audit,{leleCopies:drawAccessLeleCopies,treasureAccess:drawAccessTreasure,heldLeleRescue:drawAccessHeldLele,engineArvenRescue:drawAccessEngineArven});
  if(thinOpeningRescue)installThinOpeningRescue(ai,seat,audit,{preserveFloat:thinPreserveFloat});
  if(exitToolPriority)installExitToolPriority(ai,seat,audit);
  if(thinDenial)installThinDenial(ai,seat,audit);
  return audit;
}
module.exports={installRegidragoTempoV17,shouldHoldDenial,holdNativeDenial,shouldSkipDenialPivot,shouldReserveBench,rondoKO,visibleMaxDragoUnits,protectLiveRaihan,apexMissing,templeDenialValue,permitRondoPivot,openingDenial,openingFogTargets};
