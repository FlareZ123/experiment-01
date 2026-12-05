'use strict';
// Candidate-side public attack planner. Native actions are validated and
// dispatched by the existing Store; estimates are ordering heuristics only.
const path=require('node:path');
const {controlSeen,earlyControlSeen,allowDoor}=require('./agent48-stall-resilience.cjs');
const {controlResourceProtected,toolCards}=require('./agent48-control-mobility.cjs');
const {shouldSkipDenialPivot,visibleMaxDragoUnits,protectLiveRaihan}=require('./agent48-regidrago-tempo-v17.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.(),name=s=>pokemon(s)?.fullName;
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',
  CLEF="Lillie's Clefairy ex JTG",LATIAS='Latias ex SSP',WALL='Mimikyu PAL',
  COPY='Mimikyu GRI',WOB='Wobbuffet PHF',GIR='Girafarig LOT',
  LELE='Tapu Lele-GX GRI',DIALGA='Dialga-GX UPR',TD='Trevenant & Dusknoir-GX SMP';
const cards=x=>x?.cards??[];
const own=p=>[p.active,...p.bench].filter(x=>pokemon(x));
const nEnergy=s=>cards(s?.energies).length;
const pEnergy=s=>cards(s?.energies).filter(c=>c.name==='Psychic Energy').length;
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
const printed=c=>c?.name??'';
function prizeValue(c){const n=printed(c);if(/VMAX|^Mega | & /.test(n))return 3;if(/(?: VSTAR| V|-GX| GX| ex|-EX)$/.test(n))return 2;return 1;}
function attackEstimate({attacker,energy,psychic,fieldPsychic,benchCount,targetHP,targetDamage,targetEnergy,targetPrizes,targetWeakness=false,wall=false,stadium='',denial=false,copyApex=false,usedGX=false}){
  let a,base=0,cost=0,required=0,bonus=0,counters=false;
  const valley=stadium==='Dimension Valley'?1:0,lab=stadium==='Wondrous Labyrinth Prism Star'?1:0;
  switch(attacker){
    case MAX:a='Max Geist';base=10+30*fieldPsychic;cost=3-valley+lab;break;
    case CLEF:a='Full Moon Rondo';base=20+20*benchCount;cost=2-valley+lab;required=1;break;
    case WALL:a='Ghost Eye';base=70;cost=2-valley+lab;required=1;counters=true;break;
    case LELE:a='Energy Drive';base=20*(energy+targetEnergy);cost=2-valley+lab;targetWeakness=false;break;
    case TD:a='Night Watch';base=150;cost=3-valley+lab;required=2;bonus=18;break;
    case LATIAS:a='Eon Blade';base=200;cost=3-valley+lab;required=2;break;
    case WOB:a='Psychic Assault';base=10+targetDamage;cost=2-valley+lab;required=1;break;
    case GIR:a='Mind Shock';base=70;cost=3-valley+lab;targetWeakness=false;break;
    case V:a='Shadow Mist';base=10;cost=1+lab;required=1;bonus=denial?90:0;break;
    case COPY:if(!copyApex||usedGX)return null;a='Copycat';base=150;cost=2-valley+lab;required=1;bonus=125;break;
    default:return null;
  }
  const ruled=[V,MAX,CLEF,LATIAS].includes(attacker);
  const damage=wall&&ruled?0:base*(targetWeakness&&!counters?2:1);
  // Pokémon-GX are not blocked by modern Safeguard. V/ex are.
  const ko=damage>=targetHP&&targetHP>0;
  const ready=energy>=Math.max(required,cost)&&psychic>=required;
  return {a,damage,ko,ready,cost:Math.max(required,cost),required,missing:Math.max(0,cost-energy,required-psychic),score:(ko?1000*targetPrizes:0)+Math.min(damage,targetHP)+bonus};
}
// The tempo layer must not consume the sole Psychic Energy manually before
// the engine layer can attach that same Energy to the same legal bench target
// through Door. Preserve historical singleDoorPath unless explicitly enabled.
function preferSameTargetDoor({enabled,bench,psychic,held,manualAvailable,deckCount,control}){
  return !!(enabled&&bench&&psychic&&held&&manualAvailable&&deckCount>2&&allowDoor({deck:deckCount,control}));
}
function installPrizeTempoPilot(ai,seat,deckIds,{singleDoorPath=false,protectControl=false,regidragoTempoV17=false,doorFirstFunding=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ChooseAttackPrompt}=engine('game/store/prompts/choose-attack-prompt');
  const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {CardType,Stage}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set(),doorTried=new Set();
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const st=s=>StateUtils.getStadiumCard(s)?.name??'';
  const drago=(s,p)=>own(other(s,p)).some(x=>/^Regidrago V/.test(printed(pokemon(x))));
  const thorns=(s,p)=>printed(pokemon(other(s,p).active))==='Iron Thorns ex';
  const hood=x=>cards(x?.tools).some(c=>c.name==='Stealthy Hood');
  const abilityLock=(s,p,x)=>(st(s)==='Path to the Peak'&&prizeValue(pokemon(x))>1)||
    (st(s)==='Silent Lab'&&pokemon(x)?.stage===Stage.BASIC)||
    (!hood(x)&&((thorns(s,p)&&prizeValue(pokemon(x))>1)||own(other(s,p)).some(y=>pokemon(y)?.powers?.some(q=>q.name==='Garbotoxin')&&cards(y.tools).length>0)));
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const get=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)}catch{return false}};
  const emit=(s,a,why,extra={})=>{if(a&&valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);if(c)return emit(s,action(p,c,t),why,{card:c.fullName});};
  const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const free=p=>p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
  const lastApex=(s,p)=>s.playerLastAttack?.[other(s,p).id]?.attack?.name==='Apex Dragon'&&cards(p.discard).some(c=>c.fullName===DIALGA);
  const attach=(s,p,t)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards?play(s,p,'Psychic Energy','tempo-manual',t):undefined;
  const estimates=(s,p,target=other(s,p).active)=>{
    const o=other(s,p),f=own(p).find(x=>name(x)===CLEF&&!abilityLock(s,p,x));
    const weakness=pokemon(target)?.weakness?.some(w=>w.type===CardType.PSYCHIC)||!!f&&pokemon(target)?.cardType?.includes(CardType.DRAGON);
    return [{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(row=>pokemon(row.x)).map(row=>{
      const n=name(row.x),blocked=name(target)===WALL&&!abilityLock(s,o,target);
      let est=attackEstimate({attacker:n,energy:nEnergy(row.x),psychic:pEnergy(row.x),fieldPsychic:own(p).reduce((a,x)=>a+pEnergy(x),0),benchCount:p.bench.filter(pokemon).length+o.bench.filter(pokemon).length,targetHP:hp(target),targetDamage:target.damage??0,targetEnergy:nEnergy(target),targetPrizes:prizeValue(pokemon(target)),targetWeakness:weakness,wall:blocked,stadium:st(s),denial:drago(s,p)&&(regidragoTempoV17?visibleMaxDragoUnits(o)<3:own(o).some(x=>/^Regidrago V/.test(printed(pokemon(x)))&&nEnergy(x)<2)),copyApex:lastApex(s,p),usedGX:p.usedGX});
      // GX are exempt from Safeguard; recompute rather than erroneously
      // suppress Night Watch. It is still blocked by other native effects.
      if(est&&blocked&&n===TD){est.damage=150;est.ko=est.damage>=hp(target);est.score=(est.ko?1000*prizeValue(pokemon(target)):0)+Math.min(est.damage,hp(target))+18;}
      return {...row,n,est};
    }).filter(row=>row.est).sort((a,b)=>b.est.score-a.est.score);
  };
  function sacrifice(s,p,ctx){return cards(p.hand).filter(c=>(!protectControl||!controlSeen(s,p)||!controlResourceProtected(c,earlyControlSeen(s,p)))&&(!regidragoTempoV17||!drago(s,p)||!protectLiveRaihan(p,c))&&c.name!=='Psychic Energy'&&![V,MAX,CLEF,LATIAS,WALL,COPY].includes(c.fullName)).map(c=>({c,v:c.fullName===DIALGA&&ctx?100:cards(p.hand).filter(q=>q.name===c.name).length>=2?65:/Teammates|Acerola|Battle Compressor/.test(c.name)?25:/Lillie|Iono|Guzma|Float Stone|Stealthy Hood|Field Blower/.test(c.name)?-10:5})).sort((a,b)=>b.v-a.v).find(x=>x.v>0)?.c;}
  function search(s,p,wanted){
    if(failed.has(wanted)||p.cannotPlayItemCards||wanted!=='Psychic Energy'&&!deckIds.includes(wanted))return;
    if(wanted!=='Psychic Energy'&&[...cards(p.discard),...cards(p.lostzone)].some(c=>c.fullName===wanted))return;
    for(const src of ['Fog Crystal','Mysterious Treasure']){
      if(src==='Mysterious Treasure'&&(wanted==='Psychic Energy'||!sacrifice(s,p,drago(s,p))))continue;
      const a=play(s,p,src,'tempo-search');if(a){pending={kind:'search',wanted};return a;}
    }
  }
  function deploy(s,p,wanted){const i=free(p);if(i<0)return;return play(s,p,wanted,'tempo-deploy',tgt(SlotType.BENCH,i))||search(s,p,wanted);}
  function choose(s,p,q){
    if(pending?.kind==='search'&&q instanceof ChooseCardsPrompt){
      if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){const c=sacrifice(s,p,drago(s,p));if(c&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);}
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){const wanted=pending.wanted;pending=null;const c=cards(q.cards).find(c=>(wanted==='Psychic Energy'?c.name===wanted:c.fullName===wanted)&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);failed.add(wanted);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);}
    }
    if(pending?.kind==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
      const t=pending.target;pending=null;const e=cards(p.hand).find(c=>c.name==='Psychic Energy'&&q.validate([{to:t,card:c}],s));
      if(e){audit.push({turn:s.turn,why:'tempo-door-target',target:t.index});return new ResolvePromptAction(q.id,[{to:t,card:e}]);}
    }
    if(q instanceof ChooseAttackPrompt&&name(p.active)===COPY&&lastApex(s,p)&&!p.usedGX){
      const c=q.cards.find(c=>c.fullName===DIALGA),a=c?.attacks.find(a=>a.name==='Timeless-GX');if(a&&q.validate(a)){audit.push({turn:s.turn,why:'tempo-copycat-timeless'});return new ResolvePromptAction(q.id,a);}
    }
    if(pending?.kind==='gust'&&q instanceof ChoosePokemonPrompt){
      if(q.playerType===PlayerType.TOP_PLAYER){const x=other(s,p).bench[pending.oppIndex];if(x&&q.validate([x],s))return new ResolvePromptAction(q.id,[x]);}
      if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[pending.ownIndex];if(x&&q.validate([x],s)){pending=null;return new ResolvePromptAction(q.id,[x]);}}
    }
    if(!thorns(s,p)&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.playerType===PlayerType.BOTTOM_PLAYER){
      const row=estimates(s,p).find(r=>r.x!==p.active&&r.est.ready&&r.est.score>=80&&q.validate([r.x],s));if(row)return new ResolvePromptAction(q.id,[row.x]);
    }
  }
  function pivot(s,p,row){
    if(row.x===p.active||p.retreatedTurn===s.turn)return;
    if(regidragoTempoV17&&drago(s,p)){
      const o=other(s,p),raw=pokemon(p.active)?.retreat?.length??99;
      const float=toolCards(p.active).some(c=>c.name==='Float Stone')&&st(s)!=='Jamming Tower'&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
      const latias=pokemon(p.active)?.stage===Stage.BASIC&&own(p).some(x=>name(x)===LATIAS&&!abilityLock(s,p,x));
      if(shouldSkipDenialPivot({visibleDrago:true,attack:row.est.a,retreatCost:float||latias?0:raw,ko:row.est.ko}))return;
    }
    const i=row.t.index;
    const a=emit(s,new RetreatAction(id,i),'tempo-pivot',{to:row.n,attack:row.est.a,score:row.est.score});if(a)return a;
    if(!cards(p.active.tools).length){const x=play(s,p,name(other(s,p).active)==='Snorlax PGO'?'Stealthy Hood':'Float Stone','tempo-mobility-tool',tgt(SlotType.ACTIVE));if(x)return x;}
    if(pokemon(p.active)?.stage===Stage.BASIC&&!own(p).some(x=>name(x)===LATIAS)&&!['Path to the Peak','Silent Lab'].includes(st(s))&&name(other(s,p).active)!=='Snorlax PGO'){
      const x=deploy(s,p,LATIAS);if(x)return x;
    }
    // Pay a one-energy short retreat instead of indefinitely funding an
    // inaccessible bench. Reserve the manual attachment if still too far.
    const retreat=pokemon(p.active)?.retreat?.length??99;
    if(retreat-nEnergy(p.active)===1&&name(other(s,p).active)!=='Snorlax PGO'){
      const x=attach(s,p,tgt(SlotType.ACTIVE))||search(s,p,'Psychic Energy');if(x)return x;
    }
  }
  function root(s,p){
    if(thorns(s,p))return; // preserve the specialized v7 wall plan
    const o=other(s,p),a=name(p.active),rows=estimates(s,p),current=rows.find(x=>x.x===p.active),ready=rows.filter(x=>x.est.ready),best=ready[0];
    const remaining=p.getPrizeLeft?.()??6;
    if(s.turn>=2&&current?.est.ready&&current.est.ko&&prizeValue(pokemon(o.active))>=remaining){const x=emit(s,new AttackAction(id,current.est.a),'tempo-winning-attack');if(x)return x;}
    // Fairy Zone and low-cost Rondo are structural answers to the nine
    // Drago lists. Only bench the tech once the archetype is public.
    if(drago(s,p)&&!own(p).some(x=>name(x)===CLEF)&&free(p)>=0&&s.turn<=16){const x=deploy(s,p,CLEF);if(x)return x;}
    // Do not turn a non-attacking Basic into a long-term active trap.
    if(best&&best.x!==p.active&&best.est.score>=80&&(!current?.est.ready||best.est.score>current.est.score+75)){
      const x=pivot(s,p,best);if(x)return x;
    }
    // If no attacker is ready yet, improve the best one-turn target.
    const funding=rows.filter(x=>!x.est.ready&&x.est.missing===1&&x.est.score>=80).sort((a,b)=>b.est.score-a.est.score||Number(b.x===p.active)-Number(a.x===p.active))[0];
    if(funding&&(!best||funding.est.score>best.est.score+75)){
      const held=!!get(p,'Psychic Energy');
      const sameTarget=preferSameTargetDoor({enabled:singleDoorPath&&doorFirstFunding,bench:funding.x!==p.active,psychic:pokemon(funding.x)?.cardType?.includes(CardType.PSYCHIC),held,manualAvailable:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,deckCount:cards(p.deck).length,control:controlSeen(s,p)});
      if(sameTarget||(!singleDoorPath&&funding.x!==p.active&&held)){
        for(const [i,x] of own(p).entries())if(name(x)===MAX&&!doorTried.has(pokemon(x))){
          if(sameTarget&&(abilityLock(s,p,x)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',pokemon(x))))continue;
          doorTried.add(pokemon(x));const t=x===p.active?tgt(SlotType.ACTIVE):tgt(SlotType.BENCH,p.bench.indexOf(x));
          const q=emit(s,new UseAbilityAction(id,'Underworld Door',t),sameTarget?'tempo-door-before-manual':'tempo-accelerate-attack-target',{recipient:funding.n,target:funding.t.index,handCount:cards(p.hand).length,deckCount:cards(p.deck).length});
          if(q){pending={kind:'door',target:funding.t};return q;}
        }
      }
      const x=attach(s,p,funding.t);if(x)return x;
      if(p.energyPlayedTurn<s.turn&&!get(p,'Psychic Energy')){const q=search(s,p,'Psychic Energy');if(q)return q;}
    }
    // A real Guzma conversion: use only if a funded bench attack can
    // take more prizes than staying. Native mandatory self-switch applies.
    if(s.turn>=2&&support(s,p)&&get(p,'Guzma')){
      let gust=null;
      for(let i=0;i<o.bench.length;i++)if(pokemon(o.bench[i])){
        for(const row of estimates(s,p,o.bench[i]).filter(x=>x.x!==p.active&&x.est.ready&&x.est.ko)){
          const value=row.est.score;if(!gust||value>gust.value)gust={value,oppIndex:i,ownIndex:row.t.index,n:row.n};
        }
      }
      if(gust&&gust.value>(current?.est.ready?current.est.score:0)+100){const x=play(s,p,'Guzma','tempo-gust-conversion');if(x){pending={kind:'gust',...gust};return x;}}
    }
  }
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    if(tactic.constructor.name==='PlaySupporterTactic')tactic.useTactic=function(s,p){
      const prev=p.supporterTurn,a=old(s,p);
      if(!a||thorns(s,p))return a;
      const card=cards(p.hand)[a.handIndex],rows=estimates(s,p),act=rows.find(x=>x.x===p.active);
      if(card?.name==='Guzma'&&!rows.some(x=>x.x!==p.active&&x.est.ready&&x.est.score>=80)){p.supporterTurn=prev;return undefined;}
      if(card?.name==='Acerola'&&act?.est.ready&&act.est.ko&&hp(p.active)>0){p.supporterTurn=prev;return undefined;}
      return a;
    };
    if(tactic.constructor.name==='PlayBasicTactic')tactic.useTactic=function(s,p){
      const a=old(s,p);if(!a||thorns(s,p))return a;
      const c=cards(p.hand)[a.handIndex];
      if(c?.fullName===DIALGA&&own(p).length>=2)return undefined;
      // Preserve the last slot for a visible archetype answer or mobility.
      if(free(p)>=0&&p.bench.filter(x=>!pokemon(x)&&cards(x).length===0).length===1&&
        drago(s,p)&&!own(p).some(x=>name(x)===CLEF)&&c?.fullName!==CLEF&&c?.fullName!==LATIAS&&c?.fullName!==V)return undefined;
      return a;
    };
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();doorTried=new Set();}
    const a=root(s,p);if(a)return a;
    const fallback=original(s);
    if(!thorns(s,p)&&s.turn>=2&&['PassTurnAction','RetreatAction','AttackAction'].includes(fallback?.constructor.name)){
      const act=estimates(s,p).find(x=>x.x===p.active);
      if(act?.est.ready&&act.est.score>=50){const q=emit(s,new AttackAction(id,act.est.a),'tempo-attack-boundary',{damageEstimate:act.est.damage,score:act.est.score});if(q)return q;}
    }
    return fallback;
  };
  return audit;
}
module.exports={installPrizeTempoPilot,attackEstimate,prizeValue,preferSameTargetDoor};
