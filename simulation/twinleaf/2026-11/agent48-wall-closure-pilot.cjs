'use strict';
/* Candidate-only outer pilot: preserve a closed Safeguard board against
 * publicly identified Iron Thorns, including recovery after forced gust.
 * Uses own hand/discard and public field; no deck/prize identity lookahead.
 * No intervention against other matchups. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const isP=c=>c?.name==='Psychic Energy';
const nP=s=>(s?.energies?.cards??[]).filter(isP).length;
const occupied=s=>!!pokemon(s);
const prizeLiability=s=>{const p=pokemon(s);if(!p)return -1;
  const n=p.name??'';return (n.includes('VMAX')||n.includes('&'))?3:(/[- ]GX$| ex$| V$| VSTAR$/.test(n)?2:1);};
function pickupScore(s){const p=pokemon(s);return 100*prizeLiability(s)+(s.damage??0)+Math.max(0,170-(p?.hp??170))/2-12*nP(s);}
function installWallClosurePilot(ai,seat,deckIds){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,PassTurnAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {Stage,SuperType}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let pending=null,turn=-1;
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const emit=(state,a,why,extra={})=>{
    if(!a||!valid(state,a))return undefined;
    audit.push({turn:state.turn,why,...extra});return a;
  };
  const enabled=(state,p)=>{
    const o=other(state,p);
    return deckIds.some(c=>typeof c==='string'&&c.includes('Mimikyu PAL'))&&pokemon(o?.active)?.name==='Iron Thorns ex'&&
      o.bench.filter(occupied).every(s=>pokemon(s)?.name==='Iron Thorns ex');
  };
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const canItem=p=>!p.cannotPlayItemCards;
  const exposed=p=>p.bench.filter(s=>occupied(s)&&!wall(s));
  const walls=p=>p.bench.filter(wall);
  function choosePickup(state,p,prompt){
    if(!pending||!['Penny','Scoop Up Cyclone','Acerola'].includes(pending.kind))return;
    if(prompt.message!==GameMessage.CHOOSE_POKEMON_TO_PICK_UP||prompt.playerType!==PlayerType.BOTTOM_PLAYER)return;
    const cands=[...p.bench,...(walls(p).length&&!wall(p.active)?[p.active]:[])].filter(s=>occupied(s)&&!wall(s)&&prompt.validate([s],state));
    const s=cands.includes(pending.slot)?pending.slot:cands.sort((a,b)=>pickupScore(b)-pickupScore(a))[0];
    if(s){audit.push({turn:state.turn,why:'closure-pickup-target',card:pokemon(s).fullName});pending=null;return new ResolvePromptAction(prompt.id,[s]);}
  }
  function pickup(state,p,s,kind){
    const c=get(p,kind);if(!c)return;
    if(kind==='Penny'&&(pokemon(s).stage!==Stage.BASIC||!canSupport(state,p)))return;
    if(kind==='Acerola'&&(!(s.damage>0)||!canSupport(state,p)))return;
    if(kind==='Scoop Up Cyclone'&&!canItem(p))return;
    const a=emit(state,action(p,c),'closure-pickup',{kind,target:pokemon(s).fullName});if(a){pending={kind,slot:s};return a;}
  }
  function choose(state,p,prompt){
    if(!(prompt instanceof ChoosePokemonPrompt))return;
    const a=choosePickup(state,p,prompt);if(a)return a;
    if(pending?.kind==='guzma'){
      if(prompt.playerType===PlayerType.TOP_PLAYER&&prompt.slots.includes(SlotType.BENCH)){
        const o=other(state,p),cands=o.bench.filter(s=>occupied(s)&&prompt.validate([s],state));
        cands.sort((a,b)=>(b.damage??0)-(a.damage??0)||nP(a)-nP(b));
        if(cands.length)return new ResolvePromptAction(prompt.id,[cands[0]]);
      }
      if(prompt.playerType===PlayerType.BOTTOM_PLAYER&&prompt.slots.includes(SlotType.BENCH)){
        const s=walls(p).find(s=>prompt.validate([s],state));
        if(s){pending=null;return new ResolvePromptAction(prompt.id,[s]);}
      }
    }
    // When the engine asks for our new active after a pickup or KO,
    // a valid immune wall is safer than an exposed support Basic.
    if(enabled(state,p)&&prompt.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&prompt.playerType===PlayerType.BOTTOM_PLAYER&&prompt.slots.includes(SlotType.BENCH)){
      const s=walls(p).find(s=>prompt.validate([s],state));if(s)return new ResolvePromptAction(prompt.id,[s]);
    }
  }
  // Suppress only the generic tactic choices that directly undo the
  // closed-board plan. Let other tactics run rather than forcing pass.
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    if(tactic.constructor.name==='PlaySupporterTactic')tactic.useTactic=function(s,p){
      const before=p.supporterTurn,a=old(s,p),c=p.hand.cards[a?.handIndex];
      if(enabled(s,p)&&wall(p.active)&&c&&['Guzma','Penny','Acerola'].includes(c.name)){p.supporterTurn=before;return undefined;}
      return a;
    };
    if(tactic.constructor.name==='PlayBasicTactic')tactic.useTactic=function(s,p){
      if(enabled(s,p)&&(wall(p.active)||walls(p).length))return undefined;
      return old(s,p);
    };
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;}
    if(!enabled(state,p))return original(state);
    if(!wall(p.active)&&walls(p).length){
      // A gusted support Pokemon must not strand the wall on Bench.
      const i=p.bench.findIndex(wall);
      if(p.retreatedTurn!==state.turn){
        const a=emit(state,new RetreatAction(id,i),'closure-retreat-to-wall');if(a)return a;
        const f=get(p,'Float Stone');
        if(f&&!(p.active.tools?.cards??[]).length){
          const a=emit(state,action(p,f,target(SlotType.ACTIVE)),'closure-free-retreat-tool');if(a)return a;
        }
      }
      for(const kind of ['Penny','Acerola','Scoop Up Cyclone']){
        const a=pickup(state,p,p.active,kind);if(a)return a;
      }
      if(canSupport(state,p)&&other(state,p).bench.some(occupied)){
        const g=get(p,'Guzma');if(g){const a=emit(state,action(p,g),'closure-guzma-to-wall');if(a){pending={kind:'guzma'};return a;}}
      }
      if(p.retreatedTurn!==state.turn&&p.energyPlayedTurn<state.turn&&nP(p.active)<(pokemon(p.active)?.retreat?.length??0)){
        const e=p.hand.cards.find(isP);if(e){const a=emit(state,action(p,e,target(SlotType.ACTIVE)),'closure-pay-retreat');if(a)return a;}
      }
      return original(state);
    }
    if(!wall(p.active))return original(state);
    const targets=exposed(p).sort((a,b)=>pickupScore(b)-pickupScore(a));
    // Remove known liabilities before taking the attack opportunity.
    // Basic-only pickup first so the ACE can later recover an evolution.
    for(const kind of ['Penny','Acerola','Scoop Up Cyclone'])for(const s of targets){
      const a=pickup(state,p,s,kind);if(a)return a;
    }
    // A closed board needs a fast clock, not a gratuitous defensive
    // stadium that raises our own attack cost. With exposed targets,
    // Temple denies all special-energy-only Thorns attacks.
    if(!targets.length&&nP(p.active)===1&&StateUtils.getStadiumCard(state)?.name!=='Dimension Valley'){
      const v=get(p,'Dimension Valley');if(v){const a=emit(state,action(p,v),'closure-valley-clock');if(a)return a;}
    }
    // If the previous turn's gust left an empty bench, do not gratuitously
    // expose another Basic. Also veto native generic self-gusts/switches.
    const a=original(state);
    const c=a?.constructor.name==='PlayCardAction'?p.hand.cards[a.handIndex]:null;
    const harmful=a?.constructor.name==='RetreatAction'||(c&&(
      (c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC)||
      ['Guzma','Switch','Escape Rope','Penny','Scoop Up Cyclone','Acerola'].includes(c.name)));
    if(harmful){
      const atk=emit(state,new AttackAction(id,'Ghost Eye'),'closure-veto-unnecessary-exposure',{rejected:c?.name??a.constructor.name});
      if(atk)return atk;
      audit.push({turn:state.turn,why:'closure-pass-instead-of-exposure',rejected:c?.name??a.constructor.name});
      return new PassTurnAction(id);
    }
    return a;
  };
  return audit;
}
module.exports={installWallClosurePilot,pickupScore};
