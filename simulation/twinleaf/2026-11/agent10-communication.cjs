'use strict';
// State-conditioned, one physical Communication use at a time.
// Own hand/board and actual authorized prompt only; no deck lookahead.
const path=require('node:path');
const load=p=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',p));
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,rows=p=>[p.active,...p.bench].filter(pk);
const V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX';
const COMM='Pokémon Communication';
const isComm=c=>c?.name===COMM||c?.name==='Pokemon Communication'||c?.fullName==='Pokemon Communication TEU';
function isExchangeRoot(action,held,PlayCardAction){return action instanceof PlayCardAction&&isComm(held[action.handIndex]);}
function exchangePlan(x){
 if(x.turn>5||!x.freeBench||x.hostCount>0||x.heldV||x.itemLocked||!x.heldCommunication||!x.heldVMAX)return null;
 // Do not return the only evolution if already a host in play. When there is
 // no host, exchanging stranded VMAX for V is immediate host conversion.
 return {returnName:MAX,targetName:V};
}
function installCommunication(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction}=load('game/store/actions/game-actions');
 const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=load('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=load('game/store/state/state');
 const {GameMessage}=load('game/game-message');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let pending=null,turn=-1,tried=new Set();
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const resolve=(q,cs,s)=>{try{return q.validate(cs,s)}catch{return false}};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DECK){
    const c=p.hand.cards.find(c=>c.name===pending.returnName&&resolve(q,[c],s));
    if(c){audit.push({turn:s.turn,why:'communication-return',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   }
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    // Searching is authorized by the actual prompt, not inferred hidden access.
    const c=q.cards.cards.find(c=>c.name===pending.targetName&&resolve(q,[c],s));
    if(c){audit.push({turn:s.turn,why:'communication-search',card:c.fullName});pending=null;return new ResolvePromptAction(q.id,[c]);}
    pending=null;
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const free=p.bench.findIndex(x=>!pk(x)&&x.cards.length===0),held=p.hand.cards;
  const h=held.find(c=>c.name===V);
  // If actual exchange settled, deploy V now rather than hold it through the
  // next shuffle; this root also covers an otherwise idle held host.
  const a=old(s);
  const terminal=a instanceof PassTurnAction||a instanceof AttackAction;
  if(terminal&&free>=0&&h&&!rows(p).some(x=>name(x)===V||name(x)===MAX)&&s.turn<=5){
   const b=new PlayCardAction(id,held.indexOf(h),{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:free});
   if(valid(s,b)){audit.push({turn:s.turn,why:'communication-deploy-host'});return b;}
  }
  const chosen=isExchangeRoot(a,held,PlayCardAction)?held[a.handIndex]:null;
  // Generic policy may play Communication before the terminal-action guard.
  // Steer only this actual selected card's return/search prompts when no host exists.
  if(!terminal&&!chosen)return a;
  const c=chosen||held.find(c=>isComm(c)&&!tried.has(c));
  const plan=exchangePlan({turn:s.turn,freeBench:free>=0,hostCount:rows(p).filter(x=>name(x)===V||name(x)===MAX).length,heldV:!!h,itemLocked:p.cannotPlayItemCards,heldCommunication:!!c,heldVMAX:held.some(c=>c.name===MAX)});
  if(!plan)return a;
  if(chosen){pending=plan;audit.push({turn:s.turn,why:'communication-steer-existing-root'});return a;}
  tried.add(c);const b=new PlayCardAction(id,held.indexOf(c),board);
  if(valid(s,b)){pending=plan;audit.push({turn:s.turn,why:'communication-exchange-root'});return b;}
  return a;
 };
 return audit;
}
module.exports={exchangePlan,installCommunication,isExchangeRoot};
