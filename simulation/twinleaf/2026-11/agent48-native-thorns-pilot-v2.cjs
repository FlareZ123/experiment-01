'use strict';
/* Developmental Iron Thorns opponent pilot, not tournament evidence.
 * Explicitly uses only the acting hand, public board, deck counts and
 * choices exposed by the engine's active prompt.
 */
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const isThorns=s=>pokemon(s)?.name==='Iron Thorns ex';
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const energyCards=s=>s?.energies?.cards??[];
const hp=s=>Math.max(0,(pokemon(s)?.hp??0)-(s?.damage??0));
function power(cards,stadium) {
  const temple=stadium==='Temple of Sinnoh', thunder=stadium?.startsWith('Thunder Mountain'),
    labyrinth=stadium?.startsWith('Wondrous Labyrinth');
  let units=0,lightning=0;
  for(const c of cards) {
    units+=!temple&&c.name==='Double Colorless Energy'?2:1;
    if(!temple&&c.name==='Speed Lightning Energy')lightning++;
  }
  const cost=(thunder?2:3)+(labyrinth?1:0);
  return {ready:units>=cost&&(thunder||lightning>0),score:Math.min(units,cost)+(lightning||thunder?2:0),units};
}
function installThornsPilot(ai,seat) {
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {StateUtils}=engine('game/store/state-utils');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {SuperType,Stage,TrainerType}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let gustTurn=-1,forcedBenchTurn=-1,loopTurn=-1;
  const stadium=state=>StateUtils.getStadiumCard(state)?.name??'';
  const powerOf=(s,state)=>power(energyCards(s),stadium(state));
  const other=(state,p)=>state.players.find(x=>x.id!==p.id);
  const target=(slot,index)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const play=(p,c,t)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const valid=(state,a)=>{try{return ai.isValidAction(state,a)}catch{return false}};
  function emit(state,a,why,extra={}) {
    if(!a||!valid(state,a))return undefined;
    audit.push({turn:state.turn,why,...extra});return a;
  }
  function choose(state,p,prompt) {
    const opp=other(state,p);
    if(prompt instanceof ChoosePokemonPrompt && prompt.options.min===1 && prompt.options.max===1) {
      // Only switch/promotion prompts; never repurpose an unrelated choice.
      if(prompt.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH||prompt.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON) {
        if(prompt.playerType===PlayerType.TOP_PLAYER && prompt.slots.includes(SlotType.BENCH) && gustTurn===state.turn) {
          const candidates=opp.bench.filter(s=>pokemon(s)&&!wall(s)&&prompt.validate([s],state));
          const score=s=>(hp(s)<=140?1000:0)+energyCards(s).length*25+(pokemon(s)?.hasRuleBox?.()?160:0)-hp(s)/10;
          candidates.sort((a,b)=>score(b)-score(a));
          if(candidates.length){audit.push({turn:state.turn,why:'gust-nonwall',target:pokemon(candidates[0]).name});return new ResolvePromptAction(prompt.id,[candidates[0]]);}
        }
        if(prompt.playerType===PlayerType.BOTTOM_PLAYER&&prompt.slots.includes(SlotType.BENCH)) {
          const candidates=p.bench.filter(s=>isThorns(s)&&prompt.validate([s],state));
          const score=s=>100*Number(powerOf(s,state).ready)+powerOf(s,state).score*10+hp(s)/20;
          candidates.sort((a,b)=>score(b)-score(a));
          if(candidates.length){audit.push({turn:state.turn,why:'promote-funded-thorns',energy:powerOf(candidates[0],state)});return new ResolvePromptAction(prompt.id,[candidates[0]]);}
        }
      }
    }
    // Volt Cyclone's required movement: maximize the number of funded
    // attackers, then keep the current attacker funded and a backup close.
    if(prompt instanceof AttachEnergyPrompt && prompt.cardList===p.active &&
       prompt.playerType===PlayerType.BOTTOM_PLAYER && prompt.slots.includes(SlotType.BENCH) &&
       prompt.options.min===1&&prompt.options.max===1) {
      const current=energyCards(p.active), st=stadium(state);
      const opts=[];
      for(let i=0;i<p.bench.length;i++){
        const s=p.bench[i];if(!isThorns(s))continue;
        const to=target(SlotType.BENCH,i);
        if(prompt.options.blockedTo.some(b=>b.player===to.player&&b.slot===to.slot&&b.index===i))continue;
        for(const c of current){
          const value=[{to,card:c}];if(!prompt.validate(value,state))continue;
          const a=power(current.filter(x=>x!==c),st),b=power([...energyCards(s),c],st);
          const score=100*(Number(a.ready)+Number(b.ready))+20*Number(a.ready)+a.score*2+b.score;
          opts.push({value,score});
        }
      }
      opts.sort((a,b)=>b.score-a.score);
      if(opts.length)return new ResolvePromptAction(prompt.id,opts[0].value);
    }
    // Opponent discard is public. Echoing Horn/Target Whistle select
    // a low-HP or multi-Prize non-wall Basic. Never inspect a hidden hand.
    if(prompt instanceof ChooseCardsPrompt&&forcedBenchTurn===state.turn&&prompt.cards===opp.discard&&prompt.options.max===1){
      const opts=opp.discard.cards.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC&&c.fullName!=='Mimikyu PAL'&&prompt.validate([c],state));
      opts.sort((a,b)=>(Number(b.hp<=140)*500+Number(b.hasRuleBox?.())*100-b.hp/10)-(Number(a.hp<=140)*500+Number(a.hasRuleBox?.())*100-a.hp/10));
      if(opts.length){audit.push({turn:state.turn,why:'force-bench-public-basic',card:opts[0].fullName});return new ResolvePromptAction(prompt.id,[opts[0]]);}
    }
    if(prompt instanceof ChooseCardsPrompt&&loopTurn===state.turn&&prompt.cards===p.discard&&prompt.options.max===2){
      const opts=p.discard.cards.filter(c=>c.trainerType===TrainerType.SUPPORTER||c.trainerType===TrainerType.STADIUM);
      const score=c=>c.name==="Team Rocket's Handiwork"?100:c.name==='Lusamine'?95:c.name==='Guzma'?60:c.name==='Faba'?40:10;
      opts.sort((a,b)=>score(b)-score(a));
      for(let i=0;i<opts.length;i++)for(let j=i+1;j<opts.length;j++){
        const choice=[opts[i],opts[j]];if(prompt.validate(choice,state)){audit.push({turn:state.turn,why:'recover-mill-loop',cards:choice.map(c=>c.name)});return new ResolvePromptAction(prompt.id,choice);}
      }
    }
    // VS Seeker search is a public discard choice. Prefer Guzma only
    // when it can be exploited; otherwise conserve denial.
    if(prompt instanceof ChooseCardsPrompt&&prompt.cards===p.discard&&
       prompt.message===GameMessage.CHOOSE_CARD_TO_HAND&&prompt.options.max===1) {
      const names=wall(opp.active)?(opp.bench.some(s=>pokemon(s)&&!wall(s))?
        ['Guzma',"Team Rocket's Handiwork",'Plumeria','Lusamine']:
        ["Team Rocket's Handiwork",'Lusamine','Plumeria','Team Flare Grunt','Guzma']):
        ['Plumeria','Team Flare Grunt','Guzma','Lusamine'];
      for(const n of names){const c=p.discard.cards.find(x=>x.name===n&&prompt.validate([x],state));if(c)return new ResolvePromptAction(prompt.id,[c]);}
    }
  }
  // Prevent a classic generic-bot failure: repeatedly draw toward
  // self-deckout while a safe opponent wall is waiting.
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    const k=tactic.constructor.name;
    if(k==='UseStadiumTactic')tactic.useTactic=function(state,p){
      const st=stadium(state);
      if(/Player.?s Ceremony|Tropical Beach/i.test(st)&&
         (p.deck.cards.length<=10||(wall(other(state,p)?.active)&&p.hand.cards.length>=6)))return undefined;
      return old(state,p);
    };
    if(k==='PlaySupporterTactic')tactic.useTactic=function(state,p){
      const before=p.supporterTurn,a=old(state,p),c=p.hand.cards[a?.handIndex];
      if(c&&p.deck.cards.length<=8&&/Lillie.?s Determination|Cynthia & Caitlin/i.test(c.name)){
        p.supporterTurn=before;return undefined;
      }
      return a;
    };
  }
  ai.decodeNextAction=function(state){
    const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const prompt=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(prompt)return choose(state,p,prompt)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    const opp=other(state,p);if(!isThorns(p.active)||!wall(opp?.active))return original(state);
    const targets=opp.bench.filter(s=>pokemon(s)&&!wall(s));
    const ownBench=p.bench.filter(isThorns);
    // When the wall is alone, create a public gust target if possible.
    if(!targets.length&&opp.bench.some(s=>!pokemon(s)&&s.cards.length===0)&&
       opp.discard.cards.some(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC&&c.fullName!=='Mimikyu PAL')&&
       ownBench.some(s=>powerOf(s,state).ready)&&!p.cannotPlayItemCards&&state.turn>1){
      const canGust=p.hand.cards.some(c=>c.name==='Guzma')||(p.hand.cards.some(c=>c.name==='VS Seeker')&&p.discard.cards.some(c=>c.name==='Guzma'));
      const c=p.hand.cards.find(c=>['Echoing Horn','Target Whistle'].includes(c.name));
      if(c&&canGust){const a=emit(state,play(p,c,board),'force-gust-target');if(a){forcedBenchTurn=state.turn;return a;}}
    }
    // Against a lone immune wall, the attack line is blocked. Use the
    // source's Handiwork + Lusamine loop to win the deck race instead.
    if(!targets.length&&state.turn>1&&p.supporterTurn<state.turn&&!p.cannotPlaySupporterCards){
      const mill=p.hand.cards.find(c=>c.name==="Team Rocket's Handiwork");
      const recover=p.hand.cards.find(c=>c.name==='Lusamine');
      const millDiscard=p.discard.cards.some(c=>c.name==="Team Rocket's Handiwork");
      if(mill){const a=emit(state,play(p,mill,board),'mill-immune-wall');if(a)return a;}
      if(recover&&millDiscard){const a=emit(state,play(p,recover,board),'start-mill-loop');if(a){loopTurn=state.turn;return a;}}
      const vs=p.hand.cards.find(c=>c.name==='VS Seeker');
      if(vs&&millDiscard&&!p.cannotPlayItemCards){const a=emit(state,play(p,vs,board),'recover-mill-supporter');if(a)return a;}
    }
    // Build a viable switch-in, rather than attacking the immune Active
    // and depleting our only attacker's Energy.
    if(targets.length&&ownBench.length===0){
      const c=p.hand.cards.find(x=>x.name==='Iron Thorns ex'),i=p.bench.findIndex(s=>!pokemon(s)&&s.cards.length===0);
      if(c&&i>=0){const a=emit(state,play(p,c,target(SlotType.BENCH,i)),'deploy-gust-attacker');if(a)return a;}
    }
    if(targets.length&&p.energyPlayedTurn<state.turn&&!p.cannotPlayEnergyCards){
      const opts=[];
      for(let i=0;i<p.bench.length;i++){
        const s=p.bench[i];if(!isThorns(s))continue;
        const before=powerOf(s,state);if(before.ready)continue;
        for(const c of p.hand.cards.filter(x=>x.superType===SuperType.ENERGY)){
          const after=power([...energyCards(s),c],stadium(state));
          const a=play(p,c,target(SlotType.BENCH,i));
          if(valid(state,a))opts.push({a,score:100*Number(after.ready)+after.score-before.score,card:c.name});
        }
      }
      opts.sort((a,b)=>b.score-a.score);
      if(opts.length&&opts[0].score>0){audit.push({turn:state.turn,why:'fund-gust-attacker',card:opts[0].card});return opts[0].a;}
    }
    if(targets.length&&ownBench.some(s=>powerOf(s,state).ready)&&state.turn>1){
      const c=p.hand.cards.find(x=>x.name==='Guzma');
      if(c&&p.supporterTurn<state.turn&&!p.cannotPlaySupporterCards){
        const a=emit(state,play(p,c,board),'gust-around-safeguard');
        if(a){gustTurn=state.turn;return a;}
      }
      const vs=p.hand.cards.find(x=>x.name==='VS Seeker');
      if(!c&&vs&&p.discard.cards.some(x=>x.name==='Guzma')&&!p.cannotPlayItemCards&&p.supporterTurn<state.turn){
        const a=emit(state,play(p,vs,board),'recover-guzma');if(a)return a;
      }
    }
    // Native attack legality remains with the engine; do not make a
    // no-damage attack unless the required transfer can build a backup.
    const a=original(state);
    if(a?.constructor.name==='AttackAction'&&(!targets.length||ownBench.length===0)){
      audit.push({turn:state.turn,why:'pass-instead-of-zero-damage-attack'});return new PassTurnAction(id);
    }
    return a;
  };
  return audit;
}
module.exports={installThornsPilot,power};
