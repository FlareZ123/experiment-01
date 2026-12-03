'use strict';
/*
 * Actor-visible developmental opening policy for fixed Shadow Rider lists.
 * No pre-search deck identity or hidden Prize reads. Native simulations only
 * test the proposed action's executability; never score opponent hidden zones.
 * This adapter is per game/seat and does not change Twinleaf or generic bots.
 */
const path=require('node:path');
const {controlSeen,earlyControlSeen}=require('./agent48-stall-resilience.cjs');
const {controlResourceProtected}=require('./agent48-control-mobility.cjs');
const engine=name=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',name));
const V='Shadow Rider Calyrex V CRE', W='Wobbuffet PHF', M='Mew FCO',
  G='Gengar & Mimikyu-GX TEU', C="Lillie's Clefairy ex JTG", WALL='Mimikyu PAL';
const F='Fog Crystal CRE', T='Mysterious Treasure FLI', Q='Quick Ball FST',
  TAG='Tag Call CEC';
const P='Psychic Energy', VMAX='Shadow Rider Calyrex VMAX CRE';
const name=c=>c?.fullName;
const pokemon=s=>s?.getPokemonCard?.();
const has=(arr,n)=>arr.some(c=>name(c)===n);
const energyCount=s=>s.cards.filter(c=>c.name===P).length;
const ownBoard=p=>[p.active,...p.bench].filter(s=>pokemon(s));
const known=(p,n)=>has(p.hand.cards,n)||ownBoard(p).some(s=>name(pokemon(s))===n);
const unavailable=(p,n)=>has(p.discard.cards,n)||
  (p.lostzone?.cards&&has(p.lostzone.cards,n));
const freeSlot=p=>p.bench.findIndex(s=>!pokemon(s)&&s.cards.length===0);
const preferredStarter=[M,G,V,W,C,WALL];
const drawNames=new Set(["Lillie's Determination M1L", "Lillie's Determination MEG",'Iono PAL','Professor\'s Research JTG']);
const drawReady=p=>p.hand.cards.some(c=>drawNames.has(name(c)));
const thornsActive=(state,p)=>name(pokemon(state.players.find(x=>x.id!==p.id)?.active))==='Iron Thorns ex TWM';

function installOpeningPressurePolicy(ai,seat,deckIds,{maxTurn=6,protectControl=false}={}) {
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,UseAbilityAction,RetreatAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChooseAttackPrompt}=engine('game/store/prompts/choose-attack-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {Stage,SuperType}=engine('game/store/card/card-types');
  const {copiedHorrorHouseSelectable}=require('../new-moon-opening-horror-house-policy.cjs');
  if(typeof ai.isValidAction!=='function'||typeof ai.decodeNextAction!=='function')
    throw new Error('Pinned SimpleTacticsAi runtime methods unavailable');
  const original=ai.decodeNextAction.bind(ai), audit=[];
  const id=seat===0?101:202;
  let pending=null,turn=-1,searches=0,previousPrizeCount=null;
  let failedTargets=new Set();
  const deckCount=n=>deckIds.filter(x=>x===n).length;
  const isP=c=>c?.name===P;
  const availableTarget=(p,n)=>deckCount(n)>0&&!known(p,n)&&
    !(deckCount(n)===1&&unavailable(p,n))&&!failedTargets.has(n);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const play=(p,c,t)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const emit=(state,action,reason,detail={})=>{
    if(!action||!valid(state,action))return undefined;
    audit.push({turn:state.turn,reason,action:action.constructor.name,...detail});
    return action;
  };
  function sacrifice(state,p,excluded) {
    const cards=p.hand.cards.filter(c=>c!==excluded);
    // Duplicate search, narrow late-game disruption and redundant stadium
    // are preferred over Energy, the V engine, or a singleton attack donor.
    const weight=c=>{
      if(protectControl&&controlSeen(state,p)&&controlResourceProtected(c,earlyControlSeen(state,p)))return 100;
      const n=name(c);
      if(isP(c))return 100;
      if([V,VMAX,W,M,G,C,WALL].includes(n)||drawNames.has(n))return 90;
      if(n==='Raihan EVS'||n==='Teammates PRC')return 10;
      if(n==='Field Blower GRI'||n==='Unfair Stamp TWM')return 20;
      if(n==='Battle Compressor PHF'||n==='Acerola BUS')return 25;
      if([T,F,Q,TAG].includes(n))return cards.filter(x=>name(x)===n).length>1?12:65;
      if(c.superType===SuperType.POKEMON)return 75;
      return 40;
    };
    const selected=cards.sort((a,b)=>weight(a)-weight(b))[0];
    return selected&&weight(selected)<75?selected:undefined;
  }
  function search(state,p,wanted) {
    if(p.cannotPlayItemCards||searches>=(drawReady(p)||p.hand.cards.length>=6?2:1)||freeSlot(p)<0||
       !availableTarget(p,wanted))return undefined;
    // The known registered deck identifies potential targets. Actual target
    // availability is discovered only at the legally opened search prompt.
    const sources=wanted===G?[TAG,T,Q,F]:[T,Q,F];
    for(const n of sources) {
      const c=p.hand.cards.find(x=>name(x)===n);
      if(!c)continue;
      if([T,Q].includes(n)&&!sacrifice(state,p,c))continue;
      const a=emit(state,play(p,c,board),'targeted-search',{source:n,wanted});
      if(a){pending={source:n,wanted,turn:state.turn};searches++;return a}
    }
  }
  function searchEnergy(state,p) {
    if(p.cannotPlayItemCards||p.energyPlayedTurn>=state.turn||p.hand.cards.some(isP)||failedTargets.has(P))return undefined;
    const c=p.hand.cards.find(x=>name(x)===F);
    if(c){const a=emit(state,play(p,c,board),'targeted-energy-search',{source:F,wanted:P});
      if(a){pending={source:F,wanted:P,turn:state.turn};return a}}
  }
  function bench(state,p,n) {
    const c=p.hand.cards.find(x=>name(x)===n),i=freeSlot(p);
    if(c&&i>=0&&c.stage===Stage.BASIC)
      return emit(state,play(p,c,target(SlotType.BENCH,i)),'deploy-planned-basic',{card:n});
  }
  function attach(state,p,slot,i=0) {
    if(p.energyPlayedTurn>=state.turn||p.cannotPlayEnergyCards)return undefined;
    const c=p.hand.cards.find(isP);
    if(c)return emit(state,play(p,c,target(slot,i)),'planned-psychic-attachment',{slot,index:i});
  }
  function pivot(state,p,n) {
    if(p.retreatedTurn===state.turn)return undefined;
    const i=p.bench.findIndex(s=>name(pokemon(s))===n);
    if(i<0)return undefined;
    return emit(state,new RetreatAction(p.id,i),'planned-retreat',{to:n});
  }
  function chooseOwnPrompt(state,p,prompt) {
    if(prompt.playerId!==p.id)return undefined;
    if(prompt instanceof ChoosePokemonPrompt && prompt.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON && thornsActive(state,p) && prompt.slots.includes(SlotType.BENCH) && [PlayerType.BOTTOM_PLAYER,PlayerType.ANY].includes(prompt.playerType)) {
      const wall=p.bench.find(slot=>name(pokemon(slot))===WALL && prompt.validate([slot],state));
      if(wall){audit.push({turn:state.turn,reason:'promote-safeguard-after-knockout'});return new ResolvePromptAction(prompt.id,[wall]);}
    }
    if(prompt instanceof ChooseCardsPrompt&&
       prompt.message===GameMessage.CHOOSE_STARTING_POKEMONS&&prompt.cards===p.hand) {
      const basics=p.hand.cards.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
      const priority=basics.length>1&&basics.some(c=>name(c)===WALL)?[WALL,...preferredStarter]:preferredStarter;
      const starter=priority.map(n=>basics.find(c=>name(c)===n)).find(Boolean);
      if(starter) {
        const chosen=[starter,...basics.filter(c=>c!==starter)].slice(0,prompt.options.max);
        if(prompt.validate(chosen,state)) {
          audit.push({turn:state.turn,reason:'own-hand-starter',active:name(starter)});
          return new ResolvePromptAction(prompt.id,chosen);
        }
      }
    }
    if(prompt instanceof ChooseAttackPrompt&&name(pokemon(p.active))===M&&
       state.turn===2&&!p.usedGX) {
      const donor=prompt.cards.find(c=>name(c)===G);
      const a=donor?.attacks.find(x=>x.name==='Horror House-GX');
      if(a&&prompt.validate(a)) {
        audit.push({turn:state.turn,reason:'borrowed-horror-house',donor:G});
        return new ResolvePromptAction(prompt.id,a);
      }
    }
    if(prompt instanceof ChooseAttackPrompt&&name(pokemon(p.active))===M&&state.turn<=maxTurn) {
      const donor=prompt.cards.find(c=>name(c)===V);
      const a=donor?.attacks.find(x=>x.name==='Shadow Mist');
      if(a&&prompt.validate(a)) {
        audit.push({turn:state.turn,reason:'borrowed-shadow-mist',donor:V});
        return new ResolvePromptAction(prompt.id,a);
      }
    }
    if(!pending||pending.turn!==state.turn||!(prompt instanceof ChooseCardsPrompt))return undefined;
    if(prompt.cards===p.hand&&prompt.message===GameMessage.CHOOSE_CARD_TO_DISCARD) {
      const c=sacrifice(state,p,null);
      if(c&&prompt.validate([c],state))return new ResolvePromptAction(prompt.id,[c]);
    }
    if(prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND) {
      const {wanted,source}=pending;
      const chosen=[];
      const order=[wanted,...(source===TAG?['Trevenant & Dusknoir-GX SMP']:[V,WALL,W,G,M,C])];
      for(const n of order) {
        if(chosen.length>=prompt.options.max)break;
        const c=prompt.cards.cards.find(c=>(n===P?isP(c):name(c)===n)&&!chosen.includes(c));
        if(c&&prompt.validate([...chosen,c],state))chosen.push(c);
        if(source!==TAG&&chosen.length)break;
      }
      if(!(wanted===P?chosen.some(isP):has(chosen,wanted)))failedTargets.add(wanted);
      pending=null;
      audit.push({turn:state.turn,reason:'revealed-search-result',wanted,source,selected:chosen.map(name)});
      if(prompt.validate(chosen,state))return new ResolvePromptAction(prompt.id,chosen);
    }
  }
  function setup(state,p) {
    const active=name(pokemon(p.active));
    const opponent=state.players.find(x=>x.id!==p.id);
    const thorns=thornsActive(state,p);
    if(thorns&&active===WALL) {
      if(energyCount(p.active)<2) {
        const a=attach(state,p,SlotType.ACTIVE)||searchEnergy(state,p);if(a)return a;
      }
      return undefined;
    }
    if(thorns&&deckCount(WALL)>0&&active!==WALL&&(![M,V,G,W].includes(active)||state.turn>maxTurn)) {
      const a=bench(state,p,WALL)||search(state,p,WALL);
      if(a)return a;
      if(p.bench.some(s=>name(pokemon(s))===WALL)) {
        const retreat=pivot(state,p,WALL);if(retreat)return retreat;
        const float=p.hand.cards.find(c=>c.name==='Float Stone');
        if(float){const a=emit(state,play(p,float,target(SlotType.ACTIVE)),'mobility-tool-for-wall-pivot');if(a)return a;}
        if(energyCount(p.active)<(pokemon(p.active)?.retreat?.length??0)) {
          const a=attach(state,p,SlotType.ACTIVE)||searchEnergy(state,p);if(a)return a;
        }
      }
    }
    if(state.turn>maxTurn)return undefined;
    // If Mew is active, give its 1-energy denial attack a Basic donor.
    // On the first attacking turn use Horror House; otherwise Mist.
    if(active===M&&state.turn===2&&!p.usedGX&&!known(p,G)) {
      const a=search(state,p,G);if(a)return a;
    }
    if(active===M&&state.turn===2&&!p.usedGX) {
      const a=bench(state,p,G);if(a)return a;
    }
    if(active===M&&!known(p,V)) {
      const a=search(state,p,V);if(a)return a;
    }
    // Under Initialization, a Psychic non-Rule-Box Wobbuffet Active can
    // restore the Psychic engine. Preserve an already useful denial active.
    const engineReady=drawReady(p)||(
      (known(p,VMAX)||ownBoard(p).some(s=>name(pokemon(s))===VMAX))&&
      p.hand.cards.filter(isP).length>=2);
    if(thorns&&engineReady&&![M,V,G,W,WALL].includes(active)) {
      const a=bench(state,p,W)||search(state,p,W);
      if(a)return a;
      const wi=p.bench.findIndex(s=>name(pokemon(s))===W);
      if(wi>=0) {
        const retreat=pivot(state,p,W);if(retreat)return retreat;
        if(energyCount(p.active)<(pokemon(p.active)?.retreat?.length??0)) {
          const a=attach(state,p,SlotType.ACTIVE);if(a)return a;
        }
      }
    }
    // A real Shadow Rider V in play, rather than holding multiple search
    // Items indefinitely, provides the evolution/energy engine.
    if(!ownBoard(p).some(s=>name(pokemon(s))===V||name(pokemon(s))===VMAX)) {
      const a=bench(state,p,V)||search(state,p,V);if(a)return a;
    }
    if(active===M||active===V||active===G) {
      if(energyCount(p.active)===0) {
        const a=attach(state,p,SlotType.ACTIVE)||searchEnergy(state,p);if(a)return a;
      }
    }
    if(active===C&&energyCount(p.active)<2) {
      const a=attach(state,p,SlotType.ACTIVE)||searchEnergy(state,p);if(a)return a;
    }
    if(active===W) {
      const i=p.bench.findIndex(s=>name(pokemon(s))===V&&energyCount(s)===0);
      if(i>=0) {const a=attach(state,p,SlotType.BENCH,i);if(a)return a}
    }
  }
  // When the public opponent active is Iron Thorns, don't spend the
  // wall's immunity by needlessly benching a gust target or retreating.
  for(const tactic of ai.tactics??[]) {
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    const kind=tactic.constructor.name;
    if(kind==='PlayBasicTactic')tactic.useTactic=function(state,p){
      if(thornsActive(state,p)&&name(pokemon(p.active))===WALL)return undefined;
      return old(state,p);
    };
    if(kind==='RetreatTactic')tactic.useTactic=function(state,p){
      if(thornsActive(state,p)&&name(pokemon(p.active))===WALL)return undefined;
      return old(state,p);
    };
    if(kind==='EvolveTactic')tactic.useTactic=function(state,p){
      const a=old(state,p);
      if(thornsActive(state,p)&&name(pokemon(p.active))===V&&energyCount(p.active)>0&&
         a?.target?.slot===SlotType.ACTIVE&&state.turn<=maxTurn)return undefined;
      return a;
    };
  }
  ai.decodeNextAction=function(state) {
    const p=state.players.find(x=>x.id===id);
    if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt) return chooseOwnPrompt(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||
       state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;searches=0;
      const prizes=p.prizes?.cards?.length??null;
      if(previousPrizeCount!==prizes){failedTargets=new Set();previousPrizeCount=prizes}
    }
    if(state.turn>maxTurn&&!(thornsActive(state,p)&&deckCount(WALL)>0))return original(state);
    const plan=setup(state,p);if(plan)return plan;
    // Do not expose further targets once the wall is in position. Avoid drawing ourselves out.
    if(thornsActive(state,p)&&name(pokemon(p.active))===WALL&&p.deck.cards.length<=3){
      const a=emit(state,new AttackAction(id,'Ghost Eye'),'safeguard-deck-conservation-attack');if(a)return a;
      return new PassTurnAction(id);
    }
    const fallback=original(state);
    if(thornsActive(state,p)&&name(pokemon(p.active))===WALL&&state.turn>=2&&
       ['AttackAction','PassTurnAction','RetreatAction'].includes(fallback?.constructor.name)) {
      const a=emit(state,new AttackAction(id,'Ghost Eye'),'safeguard-ghost-eye');if(a)return a;
    }
    // Let generic setup, draw, and acceleration resolve first. Intervene
    // only at the attack/retreat/pass boundary of the intended carrier.
    if(state.turn>=2&&['AttackAction','PassTurnAction','RetreatAction'].includes(fallback?.constructor.name)) {
      const active=name(pokemon(p.active));
      if(active===G&&state.turn===2&&!p.usedGX) {
        const a=emit(state,new AttackAction(id,'Horror House-GX'),'native-horror-house');
        if(a)return a;
      }
      if(active===M&&state.turn===2&&!p.usedGX&&p.bench.some(s=>name(pokemon(s))===G)) {
        const a=new UseAbilityAction(id,'Memories of Dawn',target(SlotType.ACTIVE));
        if(copiedHorrorHouseSelectable(state,p,a,ai.tactics?.[0]?.options?.arbiter)) {
          const result=emit(state,a,'declare-memories-horror-house');if(result)return result;
        }
      }
      if(active===V) {
        const a=emit(state,new AttackAction(id,'Shadow Mist'),'native-shadow-mist');if(a)return a;
      }
    }
    return fallback;
  };
  return audit;
}
module.exports={installOpeningPressurePolicy};
