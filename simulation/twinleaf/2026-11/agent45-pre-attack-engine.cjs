'use strict';
// Preserve an immediately payable active attack while developing the first
// BENCHED Shadow Rider engine before handing the turn to the opponent.
// No opponent hand/deck/prize identity or candidate deck lookahead.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",FSS='Forest Seal Stone';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const name=c=>c?.name??'',same=(c,n)=>c?.fullName===n||c?.name===n;
function wantsEngine({turn,remaining,attackReady,benchV,hasVMAX,blocked}){return turn>=3&&turn<=9&&remaining>2&&attackReady&&benchV&&!hasVMAX&&!blocked;}
function discardCandidate(hand){
 const order=['Battle VIP Pass','Float Stone','Stealthy Hood','Fog Crystal','Mysterious Treasure','Psychic Energy','Guzma','Iono',"Lillie's Determination","Boss's Orders"];
 const n=x=>hand.filter(c=>name(c)===x).length;
 return hand.filter(c=>!same(c,MAX)&&!same(c,V)&&name(c)!==FSS&&name(c)!=='Arven').sort((a,b)=>{
 const score=c=>name(c)==='Battle VIP Pass'?0:n(name(c))>1?1+Math.max(0,order.indexOf(name(c))):name(c)==='Psychic Energy'?100:order.includes(name(c))?20+order.indexOf(name(c)):80;
 return score(a)-score(b);
 })[0]??null;
}
function installPreAttackEngine(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>same(c,n));
 const rows=p=>[p.active,...p.bench].filter(pk);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,tried=new Set(),pending=null,engineStarted=false;
 function emit(s,a,key,why,k=null,extra={}){if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;pending=k;audit.push({turn:s.turn,why,...extra});return a;}
 function play(s,p,n,t,why,k=null){const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),n+':'+JSON.stringify(t),why,k,{card:c.fullName,target:t});}
 function choosePrompt(s,p,q){
  if(!pending)return null;
  const validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
  let chosen=null;
  if(q instanceof ChooseCardsPrompt){
   const pool=cards(q.cards);
   if(pending.kind==='treasure'&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pool.every(c=>cards(p.hand).includes(c))){
    const c=pending.cost;if(pool.includes(c)&&validate([c]))chosen=[c];else{const d=discardCandidate(pool);if(d&&validate([d]))chosen=[d];}
   }else if(q.cards===p.deck){
    if(['treasure','seal','incense'].includes(pending.kind)){
     const c=pool.find(c=>same(c,MAX)&&validate([c]));if(c)chosen=[c];else if(validate([]))chosen=[];
    }else if(pending.kind==='arven'){
     const items=['Evolution Incense','Mysterious Treasure','Ultra Ball','Fog Crystal','Night Stretcher'].map(n=>pool.find(c=>same(c,n))).filter(Boolean);
     const tools=[...(!p.usedVSTAR?[FSS]:[]),'Float Stone','Stealthy Hood'].map(n=>pool.find(c=>same(c,n))).filter(Boolean);
     for(const i of [...items,null]){for(const t of [...tools,null]){const x=[i,t].filter(Boolean);if(x.length&&validate(x)){chosen=x;break;}}if(chosen)break;}
    }
   }
  }else if(q instanceof AttachEnergyPrompt&&pending.kind==='door'){
   const pool=cards(q.cardList),targets=p.bench.map((x,i)=>({x,i})).filter(({x})=>pk(x)&&[V,MAX,CLEF].includes(full(x))).sort((a,b)=>cards(a.x.energies).length-cards(b.x.energies).length);
   for(const {i} of targets){for(const c of pool.filter(c=>name(c)==='Psychic Energy'&&cards(p.hand).includes(c))){const x=[{card:c,to:loc(SlotType.BENCH,i)}];if(validate(x)){chosen=x;break;}}if(chosen)break;}
  }
  if(chosen!==null){audit.push({turn:s.turn,why:'pre-attack-prompt',kind:pending.kind,selected:chosen.map(c=>c.fullName??c.card?.fullName??null)});return new ResolvePromptAction(q.id,chosen);}
 }
 function attackReady(s,p){
  const n=full(p.active),a=n===CLEF?'Full Moon Rondo':n===V?'Shadow Mist':n===MAX?'Max Geist':null;
  return !!a&&valid(s,new AttackAction(id,a));
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choosePrompt(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();engineStarted=false;}pending=null;
  const st=StateUtils.getStadiumCard(s)?.name??'',activeReady=attackReady(s,p);
  const blocked=st==='Path to the Peak'||['Galarian Weezing','Iron Thorns ex'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(y).length>0);
  const bench=p.bench.map((x,i)=>({x,t:loc(SlotType.BENCH,i)})).filter(r=>full(r.x)===V&&r.x.pokemonPlayedTurn<s.turn);
  const remaining=p.getPrizeLeft?.()??p.prizes.filter(x=>cards(x).length>0).length;
  const want=wantsEngine({turn:s.turn,remaining,attackReady:activeReady,benchV:bench.length>0,hasVMAX:rows(p).some(x=>full(x)===MAX),blocked});
  if(want){
   engineStarted=true;
   if(hand(p,MAX)){for(const r of bench){const a=play(s,p,MAX,r.t,'pre-attack-evolve');if(a)return a;}}
   else{
    // One-use universal seal preserves a physical route under Item lock.
    if(!p.usedVSTAR){for(const r of bench.filter(r=>toolCards(r.x).some(c=>name(c)===FSS))){
      const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'seal-use','pre-attack-seal-use',{kind:'seal'});if(a)return a;}
     if(hand(p,FSS))for(const r of bench.filter(r=>!toolCards(r.x).length)){const a=play(s,p,FSS,r.t,'pre-attack-seal-attach');if(a)return a;}
    }
    if(!p.cannotPlayItemCards){
     const a=play(s,p,'Evolution Incense',board,'pre-attack-incense',{kind:'incense'});if(a)return a;
     const cost=discardCandidate(cards(p.hand).filter(c=>name(c)!=='Mysterious Treasure'));
     if(cost){const b=play(s,p,'Mysterious Treasure',board,'pre-attack-treasure',{kind:'treasure',cost});if(b)return b;}
    }
    if(p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards){const a=play(s,p,'Arven',board,'pre-attack-arven',{kind:'arven'});if(a)return a;}
   }
  }
  if(engineStarted&&activeReady&&hand(p,'Psychic Energy')&&!blocked){
   for(let i=0;i<p.bench.length;i++)if(full(p.bench[i])===MAX){
    const t=loc(SlotType.BENCH,i),a=emit(s,new UseAbilityAction(id,'Underworld Door',t),'door:'+i,'pre-attack-door',{kind:'door'});if(a)return a;
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={wantsEngine,discardCandidate,installPreAttackEngine};
