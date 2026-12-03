'use strict';
// Opt-in fixed-Wall2 anti-deckout policy; counts and opposing public cards only.
function isControlCard(c){return ['Snorlax PGO','Galarian Stunfisk SSH','Vileplume AOR','Stoutland BCR'].includes(c?.fullName);}
// Opt-in, per actual state object and player. No rank or hidden-card access.
const earlyStates=new WeakMap();
function earlyControlSignals(prints,names){
 const strong=['Bunnelby PRC'].filter(n=>prints.includes(n));
 for(const n of ['Plumeria','Team Flare Grunt',"Team Rocket's Handiwork",'Bellelba & Brycen-Man'])if(names.includes(n))strong.push(n);
 if(names.includes('Lusamine')&&names.includes('Faba'))strong.push('Lusamine+Faba');
 if(prints.includes('Oddish UNB')&&prints.some(n=>['Pidgey MEW','Pidgey FLF','Lillipup CEC','Gloom UNB'].includes(n)))strong.push('Oddish+control line');
 return strong;
}
function earlySignals(state,player){
 const o=state.players.find(x=>x.id!==player.id);if(!o)return [];
 const visible=[...[o.active,...o.bench].map(x=>x?.getPokemonCard?.()).filter(Boolean),...(o.discard?.cards??[]),...(o.lostzone?.cards??[])];
 return earlyControlSignals(visible.map(c=>c.fullName),visible.map(c=>c.name));
}
function markEarlyControl(s,p){
 let players=earlyStates.get(s);if(!players){players=new Set();earlyStates.set(s,players);}
 players.add(p.id);
}
function earlyControlSeen(s,p){return !!earlyStates.get(s)?.has(p.id);}
function installEarlyControl(ai,seat){
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 let recognized=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);
  if(p){
   if(!recognized){const signals=earlySignals(s,p);if(signals.length){recognized=true;audit.push({turn:s.turn,why:'early-control-recognition',signals});}}
   if(recognized)markEarlyControl(s,p);
  }
  return original(s);
 };
 return audit;
}
function controlSeen(state,player){if(earlyControlSeen(state,player))return true;const o=state.players.find(x=>x.id!==player.id);return !!o&&[o.active,...o.bench].some(s=>isControlCard(s?.getPokemonCard?.()))||!!o&&(o.discard?.cards??[]).some(isControlCard);}
function projectedDeck({deck,hand,prizes,kind}){const returned=Math.max(0,hand-1),draw=kind==="Lillie's Determination"?(prizes===6?8:6):kind==='Iono'?prizes:null;return draw===null?null:Math.max(0,deck+returned-draw);}
function refillChoice({deck,hand,prizes,held,discard,canRecover,threshold=8}){if(deck>threshold)return null;const rows=[];for(const name of ["Lillie's Determination","Iono"]){const after=projectedDeck({deck,hand,prizes,kind:name});if(after-deck<2)continue;if(held.includes(name))rows.push({name,after,source:'hand'});else if(canRecover&&discard.includes(name))rows.push({name,after,source:'VS Seeker'});}return rows.sort((a,b)=>b.after-a.after||Number(b.source==='hand')-Number(a.source==='hand'))[0]??null;}
function suppressDraw({deck,hand,prizes,kind}){if(deck>5)return false;const after=projectedDeck({deck,hand,prizes,kind});if(after!==null)return after<Math.max(3,deck);return ["Professor's Research","Professor Juniper","Professor Sycamore","Bill","Hau","Hop","Nemona","Youngster","Cynthia","N","Colress","Shauna","Bruno","Judge","Roxanne","Guzma & Hala"].slice(0,-1).includes(kind);}
function allowDoor({deck,control}){return !control||deck>5;}
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function installStallResilience(ai,seat){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
  const names=x=>(x?.cards??[]).map(c=>c.name);
  const remaining=p=>p.getPrizeLeft?.()??p.prizes.cards.filter(x=>x.cards?.length).length;
  const inputs=p=>({deck:p.deck.cards.length,hand:p.hand.cards.length,prizes:remaining(p)});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  let pending=null,turn=-1,recoveryTried=false;
  function play(s,p,n,reason,extra={}){
    const c=p.hand.cards.find(c=>c.name===n);if(!c)return;
    const a=new PlayCardAction(id,p.hand.cards.indexOf(c),board);
    try{if(!ai.isValidAction(s,a))return;}catch{return;}
    audit.push({turn:s.turn,why:reason,card:n,...inputs(p),...extra});return a;
  }
  for(const tactic of ai.tactics??[]){
    if(tactic.constructor.name!=='PlaySupporterTactic')continue;
    const old=tactic.useTactic?.bind(tactic);if(!old)continue;
    tactic.useTactic=function(s,p){
      const before=p.supporterTurn,a=old(s,p);
      if(!a||!controlSeen(s,p))return a;
      const c=p.hand.cards[a.handIndex];
      if(c&&suppressDraw({...inputs(p),kind:c.name})){
        p.supporterTurn=before;audit.push({turn:s.turn,why:'stall-veto-depleting-supporter',card:c.name,...inputs(p)});return undefined;
      }
      return a;
    };
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id);if(!p)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q){
      if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
        const c=p.discard.cards.find(c=>c.name===pending&&q.validate([c],s));
        if(c){audit.push({turn:s.turn,why:'stall-recover-refill',card:pending});pending=null;return new ResolvePromptAction(q.id,[c]);}
        pending=null;
      }
      return original(s);
    }
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;pending=null;recoveryTried=false;}
    if(!controlSeen(s,p)||s.turn<=1||p.supporterTurn>=s.turn||p.cannotPlaySupporterCards)return original(s);
    const choice=refillChoice({...inputs(p),held:names(p.hand),discard:names(p.discard),canRecover:!recoveryTried&&!p.cannotPlayItemCards&&names(p.hand).includes('VS Seeker')});
    if(choice){
      if(choice.source==='hand'){
        const a=play(s,p,choice.name,'stall-refill',{projectedDeck:choice.after});if(a)return a;
      }else{
        recoveryTried=true;const a=play(s,p,'VS Seeker','stall-find-refill',{wanted:choice.name,projectedDeck:choice.after});if(a){pending=choice.name;return a;}
      }
    }
    return original(s);
  };
  return audit;
}
module.exports={installStallResilience,controlSeen,projectedDeck,refillChoice,suppressDraw,allowDoor,earlyControlSignals,earlyControlSeen,installEarlyControl};
