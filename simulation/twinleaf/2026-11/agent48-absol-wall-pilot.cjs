'use strict';
// A targeted, public-board Safeguard plan, not an archetype/rank oracle.
// Terminal Period only KOs at exactly 60 damage; Claw still discards hand cards.
// Do not claim immunity to other attacks or to live ability suppression.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const wall=s=>pokemon(s)?.fullName==='Mimikyu PAL';
const isP=c=>c?.name==='Psychic Energy';
const nP=s=>(s?.energies?.cards??[]).filter(isP).length;
const hood=s=>(s?.tools?.cards??[]).some(c=>c.name==='Stealthy Hood');
const clean=s=>wall(s)&&(s.damage??0)!==60;
function installAbsolWall(ai,seat,deckIds){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {SuperType,Stage}=engine('game/store/card/card-types');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  let turn=-1,pending=null,failed=new Set();
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const on=(s,p)=>deckIds.includes('Mimikyu PAL')&&pokemon(other(s,p)?.active)?.name==='Mega Absol ex';
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const garb=s=>s.players.some(p=>[p.active,...p.bench].some(x=>(x.tools?.cards??[]).length&&pokemon(x)?.powers?.some(a=>a.name==='Garbotoxin')));
  const locked=(s,x)=>stadium(s)==='Silent Lab'||(garb(s)&&!hood(x));
  const viable=(s,x)=>clean(x)&&!locked(s,x);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
  const emit=(s,a,why,extra={})=>{try{if(!a||!ai.isValidAction(s,a))return; audit.push({turn:s.turn,why,...extra});return a;}catch{return undefined;}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c?emit(s,action(p,c,t),why,{card:n}):undefined;};
  const search=(s,p,wanted)=>{
    if(failed.has(wanted)||p.cannotPlayItemCards)return;
    const a=play(s,p,'Fog Crystal','absol-search');if(a){pending={kind:'fog',wanted};return a;}
  };
  const attack=(s,p)=>s.turn>=2?emit(s,new AttackAction(id,'Ghost Eye'),'absol-ghost-eye',{damage:p.active.damage??0}):undefined;
  const choose=(s,p,q)=>{
    if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const wanted=pending.wanted,c=q.cards.cards.find(c=>(wanted==='Psychic Energy'?isP(c):c.fullName===wanted)&&q.validate([c],s));
      pending=null;if(!c)failed.add(wanted);
      if(q.validate(c?[c]:[],s)){audit.push({turn:s.turn,why:'absol-search-result',wanted,selected:c?.fullName??null});return new ResolvePromptAction(q.id,c?[c]:[]);}
    }
    if(on(s,p)&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.playerType===PlayerType.BOTTOM_PLAYER){
      const x=p.bench.filter(x=>viable(s,x)&&q.validate([x],s)).sort((a,b)=>nP(b)-nP(a))[0];
      if(x){audit.push({turn:s.turn,why:'absol-promote-wall'});return new ResolvePromptAction(q.id,[x]);}
    }
  };
  for(const tactic of ai.tactics??[]){
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    if(tactic.constructor.name==='PlayBasicTactic')tactic.useTactic=function(s,p){if(on(s,p)&&viable(s,p.active))return undefined;return old(s,p);};
    if(tactic.constructor.name==='PlaySupporterTactic')tactic.useTactic=function(s,p){const before=p.supporterTurn,a=old(s,p),c=p.hand.cards[a?.handIndex];if(on(s,p)&&viable(s,p.active)&&['Guzma','Acerola'].includes(c?.name)){p.supporterTurn=before;return undefined;}return a;};
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q)return choose(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();}
    if(!on(s,p))return original(s);
    // Reset a live lab; don't mistake Path to the Peak for non-rule-box suppression.
    if(stadium(s)==='Silent Lab')for(const n of ['Dimension Valley','Temple of Sinnoh','Sky Field','Field Blower']){const a=play(s,p,n,'absol-unlock-stadium');if(a)return a;}
    const slots=[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))];
    if(garb(s))for(const {x,t} of slots)if(clean(x)&&!hood(x)&&!(x.tools?.cards??[]).length){const a=play(s,p,'Stealthy Hood','absol-hood',t);if(a)return a;}
    if(!viable(s,p.active)){
      const i=p.bench.findIndex(x=>viable(s,x));
      if(i>=0&&p.retreatedTurn!==s.turn){
        const a=emit(s,new RetreatAction(id,i),'absol-retreat-to-wall');if(a)return a;
        if(!(p.active.tools?.cards??[]).length){const a=play(s,p,'Float Stone','absol-float-pivot',target(SlotType.ACTIVE));if(a)return a;}
        if(p.energyPlayedTurn<s.turn&&nP(p.active)<(pokemon(p.active)?.retreat?.length??0)){
          const a=play(s,p,'Psychic Energy','absol-pay-retreat',target(SlotType.ACTIVE));if(a)return a;
        }
      }
      if(!p.bench.some(clean)&&!clean(p.active)){
        const i=p.bench.findIndex(x=>!pokemon(x)&&x.cards.length===0),w=p.hand.cards.find(c=>c.fullName==='Mimikyu PAL');
        if(i>=0){if(w){const a=emit(s,action(p,w,target(SlotType.BENCH,i)),'absol-deploy-wall');if(a)return a;}else{const a=search(s,p,'Mimikyu PAL');if(a)return a;}}
      }
      return original(s);
    }
    // Safe wall: attack before superfluous engine development; use actual
    // native attack validation, not a damage estimate. Fund two P to survive stadium changes.
    if(nP(p.active)<2&&p.energyPlayedTurn<s.turn){
      const a=play(s,p,'Psychic Energy','absol-fund-wall',target(SlotType.ACTIVE));if(a)return a;
      const b=search(s,p,'Psychic Energy');if(b)return b;
    }
    if(nP(p.active)===1&&stadium(s)!=='Dimension Valley'){
      const a=play(s,p,'Dimension Valley','absol-valley-clock');if(a)return a;
    }
    const a=attack(s,p);if(a)return a;
    const before=p.supporterTurn,fall=original(s),card=fall?.constructor.name==='PlayCardAction'?p.hand.cards[fall.handIndex]:null;
    if(fall?.constructor.name==='RetreatAction'||(card&&((card.superType===SuperType.POKEMON&&card.stage===Stage.BASIC)||['Guzma','Acerola','Switch','Escape Rope'].includes(card.name)))){
      p.supporterTurn=before;audit.push({turn:s.turn,why:'absol-avoid-exposure',rejected:card?.name??fall.constructor.name});return new PassTurnAction(id);
    }
    return fall;
  };
  return audit;
}
module.exports={installAbsolWall,clean};
