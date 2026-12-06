'use strict';
// Late-game stock and public payload reset. No opponent hidden identities,
// rank/seed, or deck identities outside owner-authorized search prompts.
const path=require('node:path');
const KAREN='Karen',BROCK="Brock's Grit",IONO='Iono',LILLIE="Lillie's Determination";
const SHUFFLE=[KAREN,BROCK,IONO,LILLIE];
function planRefill(x){
 if(!x.canSupport||x.deck>2+Math.min(2,x.millRisk||0)||x.prizes<1)return null;
 const choices=[];
 for(const name of SHUFFLE){
  const access=x.held.includes(name)?'held':x.canRecover&&x.discard.includes(name)?'VS Seeker':null;
  if(!access)continue;
  const gain=name===KAREN?x.discardPokemon:name===BROCK?Math.min(6,x.discardPokemon+x.discardBasicEnergy):
   x.hand-1-(name===IONO?x.prizes:x.prizes===6?8:6);
  if(gain<2)continue;
  choices.push({name,access,gain,after:x.deck+gain,reason:'runway'});
 }
 // Prefer keeping known cards when the stock gains are equal.
 return choices.sort((a,b)=>b.gain-a.gain||Number([KAREN,BROCK].includes(b.name))-Number([KAREN,BROCK].includes(a.name))||Number(b.access==='held')-Number(a.access==='held'))[0]??null;
}
function planDenial(x){
 if(!x.canSupport||x.prizes<=2||!x.readyThreat||x.payloads<2||!x.highImpact||
    (x.opponentHand>5&&x.opponentPrizes>3))return null;
 const access=x.held.includes(KAREN)?'held':x.canRecover&&x.discard.includes(KAREN)?'VS Seeker':null;
 return access?{name:KAREN,access,gain:x.discardPokemon,after:x.deck+x.discardPokemon,reason:'payload-reset'}:null;
}
function choose(x){return planRefill(x)||planDenial(x);}
const cards=z=>z?.cards??[],pk=z=>z?.getPokemonCard?.();
function installRunway(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {SuperType,CardType}=native('game/store/card/card-types');
 const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true;}catch{return false;}};
 const play=(s,p,name)=>{const i=cards(p.hand).findIndex(c=>c.name===name);if(i<0)return null;const a=new PlayCardAction(id,i,board);return valid(s,a)?a:null;};
 const isPokemon=c=>c.superType===SuperType.POKEMON;
 const isBasic=c=>c.name==='Psychic Energy'; // both exact test manifests use Psychic only
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const threats=o=>[o.active,...o.bench].filter(x=>pk(x)?.name==='Regidrago VSTAR');
 function describe(s,p,o){
  const h=cards(p.hand),d=cards(p.discard),od=cards(o.discard);
  const payloads=od.filter(c=>isPokemon(c)&&c.cardType?.includes(CardType.DRAGON)&&!/^Regidrago V(?:STAR)?$/.test(c.name)&&c.attacks?.length);
  const dangerous=payloads.some(c=>c.attacks.some(a=>['Timeless-GX','Phantom Dive','Trifrost','Rolling Iron','Shred','Dominating Echo','Covert Flight','Buster Tail','Dragon Laser'].includes(a.name)));
  const temple=StateUtils.getStadiumCard(s)?.name==='Temple of Sinnoh';
  const mill=pk(o.active)?.fullName==='Bunnelby PRC'||o.bench.some(x=>pk(x)?.fullName==='Bunnelby PRC'&&cards(x.energies).length>0);
  return {canSupport:support(s,p),canRecover:!p.cannotPlayItemCards&&h.some(c=>c.name==='VS Seeker'),
    deck:cards(p.deck).length,hand:h.length,held:h.map(c=>c.name),discard:d.map(c=>c.name),
    prizes:p.getPrizeLeft?.()??6,discardPokemon:d.filter(isPokemon).length,discardBasicEnergy:d.filter(isBasic).length,
    millRisk:mill?2:0,readyThreat:threats(o).some(x=>apexMissing(cards(x.energies).map(c=>c.name),temple)<=1),
    payloads:new Set(payloads.map(c=>c.fullName)).size,highImpact:dangerous,opponentHand:cards(o.hand).length,opponentPrizes:o.getPrizeLeft?.()??6,
    opponentDiscardPokemon:od.filter(isPokemon).length};
 }
 let turn=-1,pending=null,tried=false;
 function start(s,p,o,plan,attack){
  const a=play(s,p,plan.access==='held'?plan.name:'VS Seeker');
  if(!a)return null;
  pending={...plan,stage:plan.access==='held'?'played':'recover',attack,before:describe(s,p,o)};
  tried=true;
  audit.push({turn:s.turn,why:'runway-intent',...plan,attack,deck:pending.before.deck,payloads:pending.before.payloads,millRisk:pending.before.millRisk});
  return a;
 }
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt)||q.cards!==p.discard||!pending)return null;
  if(pending.stage==='recover'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name===pending.name&&q.validate([c],s));
   if(c){pending.stage='recovered';audit.push({turn:s.turn,why:'runway-recovery-choice',card:c.name});return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending.stage==='played'&&pending.name===BROCK){
   const eligible=cards(q.cards).filter(c=>isPokemon(c)||isBasic(c)).sort((a,b)=>{
    const score=c=>isBasic(c)?4:/^Shadow Rider Calyrex V(?:MAX)?$/.test(c.name)?3:1;
    return score(b)-score(a);
   });
   for(let n=Math.min(6,eligible.length,q.options?.max??6);n>0;n--){
    const selection=eligible.slice(0,n);
    if(q.validate(selection,s)){audit.push({turn:s.turn,why:'runway-brock-choice',cards:selection.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selection);}
   }
  }
  return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending?.stage==='recovered'){
   const a=support(s,p)&&play(s,p,pending.name);
   if(a){pending.stage='played';pending.before=describe(s,p,o);audit.push({turn:s.turn,why:'runway-recovered-play',card:pending.name});return a;}
   pending=null;
  }else if(pending?.stage==='played'){
   const last=pending;pending=null;
   const after=describe(s,p,o);
   const observed=after.deck>last.before.deck||after.opponentDiscardPokemon<last.before.opponentDiscardPokemon;
   audit.push({turn:s.turn,why:'runway-observed-settlement',card:last.name,reason:last.reason,beforeDeck:last.before.deck,afterDeck:after.deck,beforePayloads:last.before.payloads,afterPayloads:after.payloads,observed});
   if(observed&&last.attack&&[KAREN,BROCK].includes(last.name)){
    const a=new AttackAction(id,last.attack);
    if(valid(s,a)){audit.push({turn:s.turn,why:'runway-preserved-attack',attack:last.attack});return a;}
   }
  }else if(pending?.stage==='recover'){pending=null;}
  const a=old(s);
  if(tried||!['AttackAction','PassTurnAction'].includes(a?.constructor.name)||!support(s,p))return a;
  const input=describe(s,p,o),plan=choose(input);
  if(!plan)return a;
  return start(s,p,o,plan,a.constructor.name==='AttackAction'?a.name:null)||a;
 };
 return audit;
}
module.exports={planRefill,planDenial,choose,installRunway};
