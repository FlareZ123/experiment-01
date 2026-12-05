'use strict';
/* Candidate-only native engine planner; layered before opening-pressure v3.
 * Chooses from the acting hand and public board, not the hidden draw order
 * or Prize cards. Native validation and actual prompt restrictions apply.
 */
const path=require('node:path');
const {controlSeen,allowDoor,earlyControlSeen}=require('./agent48-stall-resilience.cjs');
const {controlResourceProtected}=require('./agent48-control-mobility.cjs');
const {holdNativeDenial}=require('./agent48-regidrago-tempo-v17.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const V='Shadow Rider Calyrex V CRE',VMAX='Shadow Rider Calyrex VMAX CRE',WALL='Mimikyu PAL',
  RAD='Radiant Eternatus CRZ',MEW='Mew FCO',G='Gengar & Mimikyu-GX TEU',
  CLEF="Lillie's Clefairy ex JTG";
const pokemon=s=>s?.getPokemonCard?.(),name=c=>c?.fullName;
const isP=c=>c?.name==='Psychic Energy',nP=s=>(s?.energies?.cards??[]).filter(isP).length;
// Face-down setup: own hand only. Require independent engine and exit routes.
function preferWobStarter(names){
 const has=n=>names.includes(n),fog=names.filter(n=>n==='Fog Crystal CRE').length;
 const mobility=has('Float Stone BKT')||has('Latias ex SSP');
 return has('Wobbuffet PHF')&&(has(V)&&(mobility||fog>=1)||fog>=2||fog>=1&&mobility);
}
function installEnginePilot(ai,seat,deckIds,{tempo=false,stallResilience=false,protectControl=false,regidragoTempoV17=false,radiantGateSearch=false,wobOpening=false}={}) {
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,UseAbilityAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {StateUtils}=engine('game/store/state-utils');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,Stage,CardType}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set(),attempts=0,prizes=null,doorAttempts=new Set();
  const doorUsed=(p,s)=>{const c=pokemon(s);return !c||doorAttempts.has(c)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',c)===true;};
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c,t)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const own=p=>[{s:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((s,i)=>({s,t:target(SlotType.BENCH,i)}))].filter(x=>pokemon(x.s));
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const thorns=(state,p)=>pokemon(other(state,p)?.active)?.name==='Iron Thorns ex';
  const stadium=state=>StateUtils.getStadiumCard(state)?.name??'';
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const emit=(state,a,why,extra={})=>{
    if(!a||!valid(state,a))return undefined;
    audit.push({turn:state.turn,why,...extra});return a;
  };
  const free=p=>p.bench.findIndex(s=>!pokemon(s)&&s.cards.length===0);
  const hand=(p,n)=>p.hand.cards.find(c=>name(c)===n);
  const draw=p=>p.hand.cards.some(c=>/Lillie.?s Determination|Iono|Professor.?s Research/.test(c.name));
  function discardable(state,p,exclude) {
    const cards=p.hand.cards.filter(c=>c!==exclude);
    const score=c=>{
      if(protectControl&&controlSeen(state,p)&&controlResourceProtected(c,earlyControlSeen(state,p)))return -100;
      if(isP(c)||[V,VMAX,RAD,MEW,G,WALL].includes(name(c))||/Lillie.?s Determination|Iono|Professor.?s Research/.test(c.name))return -100;
      if(/Fog Crystal|Mysterious Treasure|Float Stone|Stealthy Hood|Dimension Valley|Temple of Sinnoh/.test(c.name))return cards.filter(x=>x.name===c.name).length>=2?15:-10;
      if(/Battle Compressor|Teammates|Raihan|Acerola|Unfair Stamp/.test(c.name))return 20;
      return c.superType===SuperType.TRAINER?10:1;
    };
    return cards.filter(c=>score(c)>0).sort((a,b)=>score(b)-score(a))[0];
  }
  function search(state,p,wanted) {
    if(p.cannotPlayItemCards||attempts>=2||failed.has(wanted))return undefined;
    const sources=(wanted===VMAX||wanted===RAD)?['Mysterious Treasure FLI']:wanted==='Psychic Energy'?['Fog Crystal CRE']:['Fog Crystal CRE','Mysterious Treasure FLI'];
    for(const n of sources){
      const c=hand(p,n);if(!c)continue;
      if(n.startsWith('Mysterious')&&!discardable(state,p,c))continue;
      const a=emit(state,action(p,c,board),'engine-search',{wanted,source:n});
      if(a){pending={kind:'search',wanted};attempts++;return a;}
    }
  }
  function choose(state,p,prompt) {
    if(prompt instanceof ChooseCardsPrompt&&prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_STARTING_POKEMONS) {
      const bs=p.hand.cards.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
      // Starter decision is made before opposing facedown cards are known.
      const prio=[V,MEW,G,WALL,CLEF,'Wobbuffet PHF','Mimikyu GRI','Girafarig LOT','Latias ex SSP','Tapu Lele-GX GRI',RAD];
      const active=wobOpening&&preferWobStarter(p.hand.cards.map(name))?bs.find(c=>name(c)==='Wobbuffet PHF'):prio.map(n=>bs.find(c=>name(c)===n)).find(Boolean)??bs[0];
      if(active){
        // Keep Wonder Tag/Climactic Gate entry triggers in hand. Bench
        // additional V only; a non-V starter is already a live receiver.
        const choice=[active,...bs.filter(c=>c!==active&&name(c)===V)].slice(0,prompt.options.max);
        if(prompt.validate(choice,state)){audit.push({turn:state.turn,why:'engine-start',active:name(active),bench:choice.slice(1).map(name)});return new ResolvePromptAction(prompt.id,choice);}
      }
    }
    if(pending?.kind==='radiant'&&prompt instanceof ConfirmPrompt&&prompt.message===GameMessage.WANT_TO_USE_ABILITY){
      audit.push({turn:state.turn,why:'confirm-climactic-gate'});return new ResolvePromptAction(prompt.id,true);
    }
    if(pending?.kind==='radiant'&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
      const cards=prompt.cards.cards.filter(c=>name(c)===VMAX);
      const opts=[];
      for(let i=0;i<cards.length&&opts.length<Math.min(2,prompt.options.max);i++){
        const next=[...opts,cards[i]];
        if(next.length<prompt.options.min||prompt.validate(next,state))opts.push(cards[i]);
      }
      pending=null;
      if(prompt.validate(opts,state)){audit.push({turn:state.turn,why:'climactic-gate-targets',count:opts.length});return new ResolvePromptAction(prompt.id,opts);}
    }
    if(pending?.kind==='door'&&prompt instanceof AttachEnergyPrompt&&prompt.cardList===p.hand&&prompt.message===GameMessage.ATTACH_ENERGY_TO_BENCH) {
      const options=[];
      for(let i=0;i<p.bench.length;i++){
        const s=p.bench[i],c=pokemon(s);if(!c?.cardType?.includes(CardType.PSYCHIC))continue;
        const to=target(SlotType.BENCH,i);
        if(prompt.options.blockedTo.some(b=>b.player===to.player&&b.slot===to.slot&&b.index===i))continue;
        for(const e of p.hand.cards.filter(isP)){
          const value=[{to,card:e}];if(!prompt.validate(value,state))continue;
          const need=stadium(state)==='Dimension Valley'?2:3;
          const clefUrgent=tempo&&name(c)===CLEF&&[other(state,p).active,...other(state,p).bench].some(x=>/^Regidrago V/.test(pokemon(x)?.name??''))&&nP(s)<(stadium(state)==='Dimension Valley'?1:2);
          const score=clefUrgent?230:name(c)===VMAX?100+(nP(s)<need?40:0)+(nP(s)===need-1?40:0):name(c)===V?75+(nP(s)===0?30:0):name(c)===CLEF?50:20;
          options.push({score,value,recipient:name(c)});
        }
      }
      options.sort((a,b)=>b.score-a.score);pending=null;
      if(options.length){audit.push({turn:state.turn,why:'door-attachment',recipient:options[0].recipient});return new ResolvePromptAction(prompt.id,options[0].value);}
    }
    if(pending?.kind==='search'&&prompt instanceof ChooseCardsPrompt){
      if(prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
        const c=discardable(state,p,null);if(c&&prompt.validate([c],state))return new ResolvePromptAction(prompt.id,[c]);
      }
      if(prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
        const wanted=pending.wanted;
        const c=prompt.cards.cards.find(c=>(wanted==='Psychic Energy'?isP(c):name(c)===wanted)&&prompt.validate([c],state));
        pending=null;
        if(!c)failed.add(wanted);
        const choice=c?[c]:[];
        if(prompt.validate(choice,state)){audit.push({turn:state.turn,why:'engine-search-resolution',wanted,selected:c?name(c):null});return new ResolvePromptAction(prompt.id,choice);}
      }
    }
    // Promote an already funded VMAX after a KO when not on the
    // deliberately selected Thorns wall plan.
    if(!thorns(state,p)&&prompt instanceof ChoosePokemonPrompt&&prompt.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&prompt.slots.includes(SlotType.BENCH)&&prompt.playerType===PlayerType.BOTTOM_PLAYER){
      const need=stadium(state)==='Dimension Valley'?2:3;
      const ready=p.bench.filter(s=>name(pokemon(s))===VMAX&&nP(s)>=need&&prompt.validate([s],state));
      ready.sort((a,b)=>(a.damage??0)-(b.damage??0));
      if(ready.length)return new ResolvePromptAction(prompt.id,[ready[0]]);
    }
  }
  function plan(state,p) {
    const active=name(pokemon(p.active)),locked=thorns(state,p),st=stadium(state);
    // Keep an established Safeguard defense and its separate pilot.
    if(locked&&active===WALL) {
      const temple=p.hand.cards.find(c=>c.name==='Temple of Sinnoh');
      if(temple&&st!=='Temple of Sinnoh'){const a=emit(state,action(p,temple,board),'temple-deny-all-source-lightning');if(a)return a;}
      const valley=p.hand.cards.find(c=>c.name==='Dimension Valley');
      if(valley&&st!=='Temple of Sinnoh'&&st!=='Dimension Valley'&&nP(p.active)===1){
        const a=emit(state,action(p,valley,board),'valley-enable-ghost-eye');if(a)return a;
      }
      return undefined;
    }
    // Leave the opening Mew/Horror line to the dedicated v3 policy.
    if(state.turn<=2&&[MEW,G].includes(active))return undefined;
    const rows=own(p),vs=rows.filter(x=>name(pokemon(x.s))===V),maxs=rows.filter(x=>name(pokemon(x.s))===VMAX);
    // Never evolve the only active denial attacker into a shut-off VMAX.
    const preserve=(locked||regidragoTempoV17&&holdNativeDenial(state,p)||tempo&&rows.some(x=>x.s!==p.active&&name(pokemon(x.s))===VMAX)&&[other(state,p).active,...other(state,p).bench].some(x=>/^Regidrago V/.test(pokemon(x)?.name??'')&&(x.energies?.cards??[]).length<2))&&active===V&&nP(p.active)>0;
    const evolve=hand(p,VMAX);
    if(evolve)for(const x of vs){
      if(preserve&&x.s===p.active)continue;
      const a=emit(state,action(p,evolve,x.t),'evolve-shadow-rider',{slot:x.t.slot,index:x.t.index});if(a)return a;
    }
    if(locked){
      const hood=p.hand.cards.find(c=>c.name==='Stealthy Hood');
      if(hood)for(const x of maxs)if(!(x.s.tools?.cards??[]).length){
        const a=emit(state,action(p,hood,x.t),'hood-unlock-underworld-door');if(a)return a;
      }
    }
    // Accelerate before manual attachment; native legality and markers
    // decide whether the particular VMAX may use its once-per-turn ability.
    if((!stallResilience||allowDoor({deck:p.deck.cards.length,control:controlSeen(state,p)}))&&p.deck.cards.length>2&&p.hand.cards.some(isP)&&p.bench.some(s=>pokemon(s)?.cardType?.includes(CardType.PSYCHIC))){
      for(const x of maxs){
        if(doorUsed(p,x.s))continue;
        const a=emit(state,new UseAbilityAction(id,'Underworld Door',x.t),'activate-underworld-door');
        if(a){doorAttempts.add(pokemon(x.s));pending={kind:'door'};return a;}
      }
    }
    if(!p.hand.cards.some(isP)&&maxs.length&&p.bench.some(s=>pokemon(s)?.cardType?.includes(CardType.PSYCHIC))&&state.turn<=12){
      const a=search(state,p,'Psychic Energy');if(a)return a;
    }
    // Use Climactic Gate on the first player's no-attack turn, only when
    // the field has room for the Radiant and its two VMAX targets.
    if(state.turn===1&&!locked&&maxs.length===0&&p.bench.filter(s=>!pokemon(s)&&s.cards.length===0).length>=3){
      const radiant=hand(p,RAD);
      // Search the Dragon-type Radiant only on turn one, with room for
      // both VMAX, and when its entry ability has a credible live window.
      // No deck inspection outside the native search prompt.
      if(radiantGateSearch&&!radiant&&!rows.some(x=>name(pokemon(x.s))===RAD)&&
         !['Path to the Peak','Silent Lab'].includes(st)&&
         ![other(state,p).active,...other(state,p).bench].some(x=>['Klefki','Galarian Weezing','Alolan Muk','Wobbuffet'].includes(pokemon(x)?.name))){
        const a=search(state,p,RAD);if(a)return a;
      }
      if(radiant){
        const e=p.hand.cards.find(isP);
        if(e&&p.energyPlayedTurn<state.turn){
          const recipient=vs[0]??rows.find(x=>pokemon(x.s)?.cardType?.includes(CardType.PSYCHIC));
          if(recipient){const a=emit(state,action(p,e,recipient.t),'attach-before-climactic-gate');if(a)return a;}
        }
        const a=emit(state,action(p,radiant,target(SlotType.BENCH,free(p))),'deploy-radiant-gate');
        if(a){pending={kind:'radiant'};return a;}
      }
    }
    // Get two engine pieces, but do not burn the last draw card or Energy.
    if(state.turn<=10&&!locked&&vs.length+maxs.length<2&&free(p)>=0){
      const c=hand(p,V);
      if(c){const a=emit(state,action(p,c,target(SlotType.BENCH,free(p))),'deploy-second-engine');if(a)return a;}
      if(p.hand.cards.length>=3){const a=search(state,p,V);if(a)return a;}
    }
    if(state.turn>=3&&state.turn<=10&&vs.length>0&&maxs.length<2&&!evolve&&p.hand.cards.length>=3&&!locked){
      const a=search(state,p,VMAX);if(a)return a;
    }
    // Fund the best real Max Geist attacker with the manual attachment.
    if(p.energyPlayedTurn<state.turn&&maxs.length){
      const e=p.hand.cards.find(isP),need=st==='Dimension Valley'?2:3;
      if(e){
        const rows=maxs.filter(x=>nP(x.s)<need).sort((a,b)=>Number(b.s===p.active)*50+10*nP(b.s)-Number(a.s===p.active)*50-10*nP(a.s));
        for(const x of rows){const a=emit(state,action(p,e,x.t),'manual-attack-funding',{slot:x.t.slot,index:x.t.index});if(a)return a;}
      }
    }
    // A real funded VMAX is preferable to a stranded tech Basic. Do not
    // force this pivot through a live Iron Thorns lock.
    if(!locked&&state.turn>=2&&active!==VMAX&&p.retreatedTurn!==state.turn){
      const need=st==='Dimension Valley'?2:3;
      const i=p.bench.findIndex(s=>name(pokemon(s))===VMAX&&nP(s)>=need);
      if(i>=0){const a=emit(state,new RetreatAction(id,i),'pivot-to-funded-vmax');if(a)return a;}
    }
  }
  // Preserve a denial-active Shadow Rider from generic EvolveTactic.
  for(const tactic of ai.tactics??[]){
    if(tactic.constructor.name==='UseAbilityTactic'){
      const old=tactic.useTactic.bind(tactic);
      tactic.useTactic=function(state,p){const a=old(state,p);
        if(a?.name==='Underworld Door'){
          if(stallResilience&&!allowDoor({deck:p.deck.cards.length,control:controlSeen(state,p)}))return undefined;
          const slot=a.target?.slot===SlotType.ACTIVE?p.active:p.bench[a.target?.index];
          if(doorUsed(p,slot))return undefined;
        }
        return a;
      };
      continue;
    }
    if(tactic.constructor.name!=='EvolveTactic')continue;
    const old=tactic.useTactic.bind(tactic);
    tactic.useTactic=function(state,p){
      const a=old(state,p);
      if(a?.target?.slot===SlotType.ACTIVE&&(thorns(state,p)||regidragoTempoV17&&holdNativeDenial(state,p))&&name(pokemon(p.active))===V&&nP(p.active)>0)return undefined;
      return a;
    };
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;attempts=0;doorAttempts=new Set();
      const n=p.prizes?.cards?.length??null;if(prizes!==n){failed=new Set();prizes=n;}}
    const a=plan(state,p);if(a)return a;
    const fallback=original(state);
    if(thorns(state,p)&&name(pokemon(p.active))===V&&state.turn>=2&&
       ['AttackAction','PassTurnAction','RetreatAction'].includes(fallback?.constructor.name)){
      const attack=emit(state,new AttackAction(id,'Shadow Mist'),'sustain-shadow-mist');if(attack)return attack;
    }
    return fallback;
  };
  return audit;
}
module.exports={installEnginePilot,preferWobStarter};
