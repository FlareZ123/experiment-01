'use strict';
/* Candidate wall endgame: preserve actual cards and maintain attack clock.
 * All decisions use public board/counts or own hand/discard. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const isP=c=>c?.name==='Psychic Energy';
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
function installWallEndurancePilot(ai,seat){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {StateUtils}=engine('game/store/state-utils');
  const {GamePhase}=engine('game/store/state/state');
  const {SuperType}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let pending=null,turn=-1;
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const onPlan=(state,p)=>wall(p.active)&&pokemon(other(state,p)?.active)?.name==='Iron Thorns ex';
  const stadium=state=>StateUtils.getStadiumCard(state)?.name??'';
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),board);
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const emit=(state,a,why,extra={})=>{
    if(!a||!valid(state,a))return undefined;
    audit.push({turn:state.turn,why,...extra});return a;
  };
  const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.length;
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    if(tactic.constructor.name==='UseStadiumTactic')tactic.useTactic=function(state,p){
      if(onPlan(state,p)&&/Player.?s Ceremony|Tropical Beach/i.test(stadium(state))&&
         (p.deck.cards.length<=14||p.hand.cards.length>=5))return undefined;
      return old(state,p);
    };
    if(tactic.constructor.name==='PlaySupporterTactic')tactic.useTactic=function(state,p){
      const before=p.supporterTurn,a=old(state,p),c=p.hand.cards[a?.handIndex];
      if(onPlan(state,p)&&c&&p.deck.cards.length<=14&&
         /Lillie.?s Determination|Iono/i.test(c.name)){
        const draw=c.name==='Iono'?nPrizes(p):nPrizes(p)===6?8:6;
        if(p.hand.cards.length<=draw+1){p.supporterTurn=before;return undefined;}
      }
      return a;
    };
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt){
      if(pending&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.discard){
        const cards=p.discard.cards.filter(c=>isP(c)||(pending==='rod'&&c.superType===SuperType.POKEMON));
        cards.sort((a,b)=>Number(isP(b))*10-Number(isP(a))*10);
        let selected=[];
        for(const c of cards){
          if(selected.length>=prompt.options.max)break;
          const next=[...selected,c];
          if(next.length<prompt.options.min||prompt.validate(next,state))selected=next;
        }
        pending=null;
        if(prompt.validate(selected,state)){audit.push({turn:state.turn,why:'recycle-public-discard',cards:selected.map(c=>c.name)});return new ResolvePromptAction(prompt.id,selected);}
      }
      return original(state);
    }
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;}
    if(!onPlan(state,p))return original(state);
    const opp=other(state,p),dc=p.deck.cards.length,hc=p.hand.cards.length;
    const discardP=p.discard.cards.filter(isP).length;
    if(!p.cannotPlayItemCards&&state.turn>=2){
      const recycler=p.hand.cards.find(c=>c.name==='Energy Recycler');
      if(recycler&&discardP>=4&&(dc<=20||!p.hand.cards.some(isP))){
        const a=emit(state,action(p,recycler),'recycle-five-psychic',{discardP,deck:dc});if(a){pending='recycler';return a;}
      }
      const rod=p.hand.cards.find(c=>c.name==='Super Rod'),validCount=p.discard.cards.filter(c=>isP(c)||c.superType===SuperType.POKEMON).length;
      if(rod&&validCount>=3&&(dc<=16||(!p.hand.cards.some(isP)&&discardP>=2))){
        const a=emit(state,action(p,rod),'recycle-three-resources',{discardP,deck:dc});if(a){pending='rod';return a;}
      }
    }
    if(state.turn>1&&p.supporterTurn<state.turn&&!p.cannotPlaySupporterCards&&dc<=14){
      const ld=p.hand.cards.find(c=>c.name==="Lillie's Determination"),draw=nPrizes(p)===6?8:6;
      if(ld&&hc-1-draw>=2){const a=emit(state,action(p,ld),'refill-own-deck-with-hand',{gain:hc-1-draw});if(a)return a;}
      const iono=p.hand.cards.find(c=>c.name==='Iono'),ownGain=hc-1-nPrizes(p),oppGain=opp.hand.cards.length-nPrizes(opp);
      if(iono&&ownGain>=3&&ownGain-oppGain>=2){
        const a=emit(state,action(p,iono),'iono-improve-deck-race',{ownGain,oppGain});if(a)return a;
      }
    }
    const pEnergy=(p.active.energies?.cards??[]).filter(isP).length;
    // Once funded, take the actual Ghost Eye clock before generic draw
    // or a wasteful additional manual attachment.
    if(state.turn>=2&&pEnergy>=(stadium(state)==='Dimension Valley'?1:2)){
      const a=emit(state,new AttackAction(id,'Ghost Eye'),'funded-ghost-eye-before-draw');if(a)return a;
    }
    // When about to lose to deckout, do not allow a gratuitous draw effect.
    if(dc<=2&&pEnergy===0)return new PassTurnAction(id);
    return original(state);
  };
  return audit;
}
module.exports={installWallEndurancePilot};
