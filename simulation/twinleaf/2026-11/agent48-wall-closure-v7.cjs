'use strict';
/* Candidate-only outer closure/recovery planner. Never reads hidden cards
 * except the contents of an actor-authorized search prompt. No opponent
 * hand, deck or prize identities. Works with unchanged wall2 as control. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const occupied=s=>!!pokemon(s);
const nP=s=>(s?.energies?.cards??[]).filter(c=>c.name==='Psychic Energy').length;
const {pickupScore}=require('./agent48-wall-closure-pilot.cjs');
function refillGain(hand,prizes,kind,oppHand=0,oppPrizes=0){
  if(kind==="Lillie's Determination")return hand-1-(prizes===6?8:6);
  if(kind==='Iono')return hand-1-prizes-(oppHand-oppPrizes);
  return -Infinity;
}
function installWallClosureV7(ai,seat,deckIds){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {TrainerType}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set();
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const on=(s,p)=>deckIds.includes('Mimikyu PAL')&&pokemon(other(s,p)?.active)?.name==='Iron Thorns ex'&&
    other(s,p).bench.filter(occupied).every(x=>pokemon(x)?.name==='Iron Thorns ex')&&
    (wall(p.active)||p.bench.some(wall));
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const has=(p,n)=>!!get(p,n);
  const inDiscard=(p,n)=>p.discard.cards.some(c=>c.name===n);
  const nPrizes=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const exposed=p=>[...p.bench.filter(x=>occupied(x)&&!wall(x)),...(p.bench.some(wall)&&!wall(p.active)?[p.active]:[])].sort((a,b)=>pickupScore(b)-pickupScore(a));
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),board);
  const emit=(s,a,why,extra={})=>{try{if(!a||!ai.isValidAction(s,a))return; audit.push({turn:s.turn,why,...extra});return a;}catch{return undefined;}};
  const play=(s,p,n,why)=>{if(failed.has(n)||!has(p,n))return;const a=emit(s,action(p,get(p,n)),why,{card:n});if(!a)failed.add(n);return a;};
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const need=s=>stadium(s).startsWith('Wondrous Labyrinth')?3:stadium(s)==='Dimension Valley'?1:2;
  const planRefill=(s,p)=>["Lillie's Determination",'Iono'].map(n=>({n,gain:refillGain(p.hand.cards.length,nPrizes(p),n,other(s,p).hand.cards.length,nPrizes(other(s,p)))})).filter(x=>x.gain>=2).sort((a,b)=>b.gain-a.gain);
  function recover(s,p,wanted){
    if(!inDiscard(p,wanted)||has(p,wanted)||!canSupport(s,p))return;
    if(!p.cannotPlayItemCards){const a=play(s,p,'VS Seeker','v7-recover-vs');if(a){pending={kind:'recover',wanted,source:'VS Seeker'};return a;}}
    if(p.deck.cards.length>0){const a=play(s,p,'Lusamine','v7-recover-lusamine');if(a){pending={kind:'recover',wanted,source:'Lusamine'};return a;}}
  }
  function choose(s,p,prompt){
    if(!pending)return;
    if(pending.kind==='cassius'&&prompt instanceof ChoosePokemonPrompt&&prompt.message===GameMessage.CHOOSE_POKEMON_TO_SHUFFLE&&prompt.playerType===PlayerType.BOTTOM_PLAYER){
      const xs=exposed(p).filter(x=>prompt.validate([x],s));const x=xs.includes(pending.target)?pending.target:xs[0];
      if(x){pending=null;audit.push({turn:s.turn,why:'v7-shuffle-target',card:pokemon(x).fullName});return new ResolvePromptAction(prompt.id,[x]);}
    }
    if(pending.kind==='recover'&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.discard&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const eligible=p.discard.cards.filter(c=>c.trainerType===TrainerType.SUPPORTER||c.trainerType===TrainerType.STADIUM);
      const priorities=[pending.wanted,'Lusamine',"Lillie's Determination",'Cassius','Iono','Temple of Sinnoh','Dimension Valley','Guzma','Arven'];
      const score=c=>{const i=priorities.indexOf(c.name);return i<0?0:100-i;};
      eligible.sort((a,b)=>score(b)-score(a));const selected=[];
      for(const c of eligible){if(selected.length>=prompt.options.max)break;const next=[...selected,c];if(next.length<prompt.options.min||prompt.validate(next,s))selected.push(c);}
      if(prompt.validate(selected,s)&&selected.some(c=>c.name===pending.wanted)){audit.push({turn:s.turn,why:'v7-recovery-selection',cards:selected.map(c=>c.name)});pending=null;return new ResolvePromptAction(prompt.id,selected);}
    }
    if(pending.kind==='arven'&&prompt instanceof ChooseCardsPrompt&&prompt.cards===p.deck&&prompt.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
      const items=['Scoop Up Cyclone','Super Rod','Fog Crystal','Hisuian Heavy Ball','VS Seeker'];
      const tools=['Float Stone','Stealthy Hood','Forest Seal Stone'];
      const selected=[];for(const ns of [items,tools])for(const n of ns){const c=prompt.cards.cards.find(c=>c.name===n);if(c&&prompt.validate([...selected,c],s)){selected.push(c);break;}}
      if(prompt.validate(selected,s)){pending=null;audit.push({turn:s.turn,why:'v7-arven-selection',cards:selected.map(c=>c.name)});return new ResolvePromptAction(prompt.id,selected);}
    }
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();}
    if(!on(state,p))return original(state);
    const xs=exposed(p),o=other(state,p),deck=p.deck.cards.length;
    if(xs.length&&canSupport(state,p)){
      // Shuffle removes a target from BOTH forced-bench source zones.
      const a=play(state,p,'Cassius','v7-shuffle-liability');if(a){pending={kind:'cassius',target:xs[0]};return a;}
      const r=recover(state,p,'Cassius');if(r)return r;
      // Use Arven to fetch the ACE and mobility tool only if not already
      // held or publicly discarded; Prize uncertainty remains unresolved.
      if(deckIds.includes('Scoop Up Cyclone TWM')&&!has(p,'Scoop Up Cyclone')&&!inDiscard(p,'Scoop Up Cyclone')&&!p.cannotPlayItemCards&&deck>2){
        const q=play(state,p,'Arven','v7-search-pickup');if(q){pending={kind:'arven'};return q;}
      }
    }
    if(canSupport(state,p)&&deck<=14){
      for(const r of planRefill(state,p)){
        if(has(p,r.n)){const a=play(state,p,r.n,'v7-refill-hand');if(a)return a;}
        const a=recover(state,p,r.n);if(a)return a;
      }
    }
    // A one-card deck plus a large hand may need shuffle/draw now even
    // when the wall is ready. Otherwise maintain the v6 attack clock.
    return original(state);
  };
  return audit;
}
module.exports={installWallClosureV7,refillGain};
