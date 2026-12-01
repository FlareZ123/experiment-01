'use strict';
/* Thorns v4: convert a public gust target without requiring a second Thorns,
 * stage stadium/attachment before gust, and explicitly repair the deck race.
 * Root decisions use own hand/discard, public board and public counts only.
 * Never inspect identities in either deck, opponent hand or either Prize zone.
 * Card selection from a legal search prompt is delegated to v3 unless here
 * explicitly bound to a recovery action. v3 is retained for comparison. */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {installThornsPilot:installV3}=require('./agent48-native-thorns-pilot-v3.cjs');
const {power}=require('./agent48-native-thorns-pilot-v2.cjs');
const pokemon=s=>s?.getPokemonCard?.();
const isThorns=s=>pokemon(s)?.name==='Iron Thorns ex';
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const energy=s=>s?.energies?.cards??[];
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
const REFILLS=["Lillie's Determination",'N'];
const remaining=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(s=>s.cards?.length).length;

function refillPlan(name,{ownDeck,ownHand,ownPrizes,oppDeck,oppHand,oppPrizes}) {
  if(!REFILLS.includes(name))return null;
  const draw=name==='N'?ownPrizes:ownPrizes===6?8:6;
  const after=Math.max(0,ownDeck+ownHand-1-draw);
  const ownGain=after-ownDeck;
  const oppAfter=name==='N'?Math.max(0,oppDeck+oppHand-oppPrizes):oppDeck;
  const oppGain=oppAfter-oppDeck;
  return {name,draw,after,ownGain,oppGain,relativeGain:ownGain-oppGain,
    useful:after>0&&ownGain>0&&(name!=='N'||ownGain>oppGain)&&
      ((ownDeck<=2&&ownGain>=1)||(ownDeck+2<oppDeck&&ownGain-oppGain>=2))};
}
// If the acting board has no Bench, Guzma can switch only the opponent.
// Otherwise the mandatory self-switch must select a funded Bench attacker.
function gustMode(activeReady,benchReadiness) {
  if(benchReadiness.length===0)return activeReady?'solo':null;
  return benchReadiness.some(Boolean)?'bench':null;
}
function installThornsPilot(ai,seat) {
  const audit=installV3(ai,seat);
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,TrainerType}=engine('game/store/card/card-types');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202;
  let turn=-1,pending=null,gustTurn=-1,failed=new Set();
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const stadium=state=>StateUtils.getStadiumCard(state)?.name??'';
  const occupied=s=>!!pokemon(s);
  const targets=(state,p)=>other(state,p).bench.filter(s=>occupied(s)&&!wall(s));
  const ownBench=p=>p.bench.filter(occupied);
  const ready=(s,st)=>isThorns(s)&&power(energy(s),st).ready;
  const mode=(p,st)=>gustMode(ready(p.active,st),ownBench(p).map(s=>ready(s,st)));
  const wallPlan=(state,p)=>isThorns(p.active)&&wall(other(state,p)?.active);
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const has=(p,n)=>!!get(p,n);
  const inDiscard=(p,n)=>p.discard.cards.some(c=>c.name===n);
  const supportAvailable=(state,p)=>state.turn>1&&p.supporterTurn<state.turn&&!p.cannotPlaySupporterCards;
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  const emit=(state,a,why,extra={})=>{
    if(!a||!valid(state,a))return undefined;
    audit.push({turn:state.turn,why:'v4-'+why,...extra});return a;
  };
  const playable=(state,p,n,why,t=board)=>{
    const c=get(p,n);if(!c||failed.has(n))return;
    const a=emit(state,action(p,c,t),why,{card:n});
    if(!a)failed.add(n);return a;
  };
  const counts=(state,p)=>{const o=other(state,p);return {
    ownDeck:p.deck.cards.length,ownHand:p.hand.cards.length,ownPrizes:remaining(p),
    oppDeck:o.deck.cards.length,oppHand:o.hand.cards.length,oppPrizes:remaining(o)};};
  const bestRefill=(state,p,where)=>REFILLS.filter(n=>where(p,n))
    .map(n=>refillPlan(n,counts(state,p))).filter(x=>x?.useful)
    .sort((a,b)=>b.relativeGain-a.relativeGain||b.ownGain-a.ownGain)[0];
  const targetScore=s=>{
    const n=pokemon(s)?.name??'',prize=(n.includes('VMAX')||n.includes('&'))?3:/[- ]GX$| ex$| V$| VSTAR$/.test(n)?2:1;
    return (hp(s)<=140?1000:0)+100*prize+(s.damage??0)/3+20*energy(s).length-hp(s)/10;
  };
  function recover(state,p,n,why) {
    if(!inDiscard(p,n)||has(p,n))return;
    if(!p.cannotPlayItemCards&&supportAvailable(state,p)){
      const a=playable(state,p,'VS Seeker',why+'-vs');
      if(a){pending={kind:'recover',name:n,source:'VS Seeker'};return a;}
    }
    // A Supporter recovery consumes this turn's Supporter. Do not select
    // it when there is no card left for next turn's mandatory draw.
    if(!supportAvailable(state,p)||p.deck.cards.length===0)return;
    for(const source of ['Cynthia & Caitlin','Lusamine']){
      const a=playable(state,p,source,why+'-supporter');
      if(a){pending={kind:'recover',name:n,source};return a;}
    }
  }
  function choose(state,p,prompt) {
    const o=other(state,p);
    if(pending?.kind==='recover'){
      if(pending.source==='Cynthia & Caitlin'&&prompt instanceof SelectOptionPrompt&&prompt.message===GameMessage.CHOOSE_OPTION){
        // Recovery, not draw-three: keep the deck clock intact.
        return new ResolvePromptAction(prompt.id,0);
      }
      if(prompt instanceof ChooseCardsPrompt&&prompt.cards===p.discard&&prompt.message===GameMessage.CHOOSE_CARD_TO_HAND){
        const c=p.discard.cards.find(x=>x.name===pending.name);
        if(c){
          let selected=[c];
          if(pending.source==='Lusamine'&&prompt.options.max>=2){
            const names=targets(state,p).length?['Guzma','Lusamine',"Lillie's Determination",'Team Flare Grunt','Plumeria']:['Lusamine',"Team Rocket's Handiwork","Lillie's Determination",'N','Team Flare Grunt'];
            const eligible=p.discard.cards.filter(x=>x!==c&&(x.trainerType===TrainerType.SUPPORTER||x.trainerType===TrainerType.STADIUM));
            const score=x=>{const i=names.indexOf(x.name);return i<0?0:100-i;};
            eligible.sort((a,b)=>score(b)-score(a));
            const second=eligible.find(x=>prompt.validate([c,x],state));
            if(second)selected.push(second);
          }
          if(prompt.validate(selected,state)){
            audit.push({turn:state.turn,why:'v4-recover-target',source:pending.source,cards:selected.map(x=>x.name)});
            pending=null;return new ResolvePromptAction(prompt.id,selected);
          }
        }
      }
    }
    if(gustTurn===state.turn&&prompt instanceof ChoosePokemonPrompt&&
      (prompt.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH||prompt.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON)){
      if(prompt.playerType===PlayerType.TOP_PLAYER&&prompt.slots.includes(SlotType.BENCH)){
        const opts=o.bench.filter(s=>occupied(s)&&!wall(s)&&prompt.validate([s],state)).sort((a,b)=>targetScore(b)-targetScore(a));
        if(opts.length){audit.push({turn:state.turn,why:'v4-gust-target',card:pokemon(opts[0]).fullName,hp:hp(opts[0])});return new ResolvePromptAction(prompt.id,[opts[0]]);}
      }
      if(prompt.playerType===PlayerType.BOTTOM_PLAYER&&prompt.slots.includes(SlotType.BENCH)){
        const opts=p.bench.filter(s=>isThorns(s)&&prompt.validate([s],state)).sort((a,b)=>Number(ready(b,stadium(state)))-Number(ready(a,stadium(state)))||hp(b)-hp(a));
        if(opts.length)return new ResolvePromptAction(prompt.id,[opts[0]]);
      }
    }
  }
  // Existing generic tactics sometimes play Guzma into an unfunded
  // switch-in, or draw two cards on a fully funded closed-board race.
  // Suppress only these proven counterproductive choices. Keep all other
  // generic actions, including denial and recovery, available.
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    tactic.useTactic=function(s,p){
      const before=p.supporterTurn,a=old(s,p),c=a?.constructor.name==='PlayCardAction'?p.hand.cards[a.handIndex]:null;
      if(!c||!wallPlan(s,p))return a;
      const st=stadium(s),ts=targets(s,p),o=other(s,p),closed=!ts.length;
      let veto=false;
      if(c.name==='Guzma'&&!mode(p,st))veto=true;
      if(closed&&c.name==='Speed Lightning Energy'&&p.deck.cards.length+2<o.deck.cards.length){
        const funded=[p.active,...ownBench(p)].filter(x=>ready(x,st)).length;
        if(funded>=2||p.deck.cards.length<=2)veto=true;
      }
      if(closed&&REFILLS.includes(c.name)&&p.deck.cards.length+2<o.deck.cards.length){
        const plan=refillPlan(c.name,counts(s,p));
        if(plan&&!plan.useful&&p.hand.cards.length>=5)veto=true;
      }
      if(veto){p.supporterTurn=before;audit.push({turn:s.turn,why:'v4-veto-generic',card:c.name});return undefined;}
      return a;
    };
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();}
    else if(pending)pending=null;
    const o=other(state,p);
    if(gustTurn===state.turn&&!wall(o.active)&&isThorns(p.active)){
      const a=emit(state,new AttackAction(id,'Volt Cyclone'),'convert-gust');
      if(a)return a;
    }
    if(!wallPlan(state,p))return original(state);
    const st=stadium(state),ts=targets(state,p),current=mode(p,st);
    const canGust=has(p,'Guzma')||(!p.cannotPlayItemCards&&has(p,'VS Seeker')&&inDiscard(p,'Guzma'));
    if(ts.length){
      // A replacement or removal of Temple restores existing Lightning.
      // Thunder Mountain can fund an otherwise short switch-in. Prefer
      // the immediate conversion over generic Stadium churn.
      if(!current&&canGust){
        const stadiums=p.hand.cards.filter(c=>c.trainerType===TrainerType.STADIUM&&c.name!==st&&mode(p,c.name));
        stadiums.sort((a,b)=>Number(b.name.startsWith('Thunder Mountain'))-Number(a.name.startsWith('Thunder Mountain')));
        for(const c of stadiums){const a=playable(state,p,c.name,'unlock-gust-stadium');if(a)return a;}
        if(st==='Temple of Sinnoh'&&mode(p,'')&&!p.cannotPlayItemCards){
          const a=playable(state,p,'Megaton Blower','unlock-gust-megaton');if(a)return a;
        }
      }
      if(!current&&canGust&&p.energyPlayedTurn<state.turn&&!p.cannotPlayEnergyCards){
        // Only stage an attachment that completes a usable attacker
        // right now. v3 handles longer backup construction.
        const slots=ownBench(p).length?p.bench.map((s,i)=>({s,t:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i}})).filter(x=>isThorns(x.s)):[{s:p.active,t:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}}];
        for(const {s,t} of slots)for(const e of p.hand.cards.filter(x=>x.superType===SuperType.ENERGY)){
          if(!power([...energy(s),e],st).ready)continue;
          const a=emit(state,action(p,e,t),'stage-gust-energy',{card:e.name});if(a)return a;
        }
      }
      if(current&&supportAvailable(state,p)){
        if(has(p,'Guzma')){
          const a=playable(state,p,'Guzma',current==='solo'?'gust-solo':'gust-funded-bench');
          if(a){gustTurn=state.turn;return a;}
        }
        const a=recover(state,p,'Guzma','recover-gust');if(a)return a;
      }
      // Recover a counter-stadium from hand/discard if Temple prevents
      // an otherwise funded attack. Faba is a delayed unlock only; do not
      // spend it when a live gust is already possible.
      if(st==='Temple of Sinnoh'&&!current&&mode(p,'')&&supportAvailable(state,p)){
        const a=playable(state,p,'Faba','unlock-temple-faba');if(a)return a;
      }
    }
    if(supportAvailable(state,p)){
      const refill=bestRefill(state,p,has);
      if(refill){const a=playable(state,p,refill.name,'refill-deck-clock');if(a){audit.push({turn:state.turn,why:'v4-refill-plan',...refill});return a;}}
      const discarded=bestRefill(state,p,inDiscard);
      if(discarded){const a=recover(state,p,discarded.name,'recover-refill');if(a)return a;}
    }
    return original(state);
  };
  return audit;
}
module.exports={installThornsPilot,refillPlan,gustMode};
