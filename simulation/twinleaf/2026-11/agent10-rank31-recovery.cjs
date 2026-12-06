'use strict';
// Preserve the convergent V3 pilot. V4 adds public discard-to-board
// recovery and an explicitly justified one-for-one lockbreaker trade.
const path=require('node:path');
const {installRank31PilotV2}=require('./agent10-rank31-source-v2.cjs');
const CH='Chimecho CIN',DU='Duskull PRE',DC='Dusclops PRE',DN='Dusknoir PRE',WALL='Mimikyu PAL',K='Koffing CEC',U='Unown AOR';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const hp=x=>Math.max(0,Number(pk(x)?.hp??0)+Number(x?.hpBonus??0)-Number(x?.damage??0));
function recoveryGoal({board,hand,discard,enemy,benchFree,canItem,opponentPrizes}){
 if(!canItem||opponentPrizes<=1)return null;
 const held=n=>hand.includes(n),lost=n=>discard.includes(n),on=n=>board.includes(n);
 const carrier=held('Rescue Carrier EVS'),stretcher=held('Rescue Stretcher GRI');
 const small=n=>carrier?{item:'Rescue Carrier EVS',target:n}:stretcher?{item:'Rescue Stretcher GRI',target:n}:null;
 if(stretcher&&on(DC)&&!held(DN)&&lost(DN))return {item:'Rescue Stretcher GRI',target:DN};
 if(on(DU)&&!held(DC)&&lost(DC)){const g=small(DC);if(g)return g;}
 const engine=enemy.some(n=>/VMAX|VSTAR/.test(n));
 if(!engine&&benchFree&&!on(CH)&&!held(CH)&&lost(CH)&&(!enemy.includes(WALL)||on(DN))){
  const g=small(CH);if(g)return g;
 }
 // Need a real Duskull host, not more cards without a deployment slot.
 if(benchFree&&!on(DU)&&!on(DC)&&!on(DN)&&!held(DU)&&lost(DU)&&(held(DC)||held(DN))){
  return small(DU);
 }
 return null;
}
function chooseStrategicBlast({ownBoard,opponentPrizes,bellReady,engineEstablished,bombs,targets}){
 if(ownBoard<=1||opponentPrizes<=1)return null;
 const plans=[];
 for(const bomb of bombs)for(const t of targets){
  if(t.hp<=0||t.hp>bomb.budget)continue;
  const terminal=targets.length===1;
  const clearWall=bellReady&&!engineEstablished&&t.name===WALL&&t.energy>=1;
  if(terminal||clearWall)plans.push({from:bomb.key,to:t.key,reason:terminal?'board-out':'preserve-bell-lock',budget:bomb.budget,targetHP:t.hp,energy:t.energy});
 }
 return plans.sort((a,b)=>Number(b.reason==='board-out')-Number(a.reason==='board-out')||b.energy-a.energy||a.budget-b.budget||a.targetHP-b.targetHP)[0]??null;
}
function installRank31Recovery(ai,seat){
 const audit=installRank31PilotV2(ai,seat,{convergent:true});
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {SelectPrompt}=native('game/store/prompts/select-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const slot=(p,x)=>x===p.active?{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,pending=null,failed=new Set();
 const emit=(s,a,kind,details={},next=null)=>{if(valid(s,a)){audit.push({turn:s.turn,kind:'v4-'+kind,...details});pending=next;return a;}};
 const play=(s,p,c,x,kind,next=null)=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),x?slot(p,x):board),kind,{card:c.fullName,target:x?full(x):undefined},next);
 function resolve(s,p,o,q){
  if(!pending)return;
  if(pending.kind==='recover'){
   if(q instanceof SelectPrompt&&q.message===GameMessage.CHOOSE_OPTION&&pending.item==='Rescue Stretcher GRI'){
    const n=q.values.indexOf(GameMessage.CHOOSE_CARD_TO_HAND);
    if(n>=0){audit.push({turn:s.turn,kind:'v4-stretcher-mode',mode:n,target:pending.target});return new ResolvePromptAction(q.id,n);}
   }
   if(q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const goal=pending;pending=null;
    const c=cards(q.cards).find(c=>c.fullName===goal.target&&q.validate([c],s));
    if(c){
     let sel=[c];
     if(goal.item==='Rescue Carrier EVS'&&cards(p.hand).some(x=>x.fullName==='Roxie CEC')){
      const extra=cards(q.cards).find(x=>x!==c&&[K,U].includes(x.fullName)&&q.validate([c,x],s));if(extra)sel.push(extra);
     }
     audit.push({turn:s.turn,kind:'v4-recover-result',item:goal.item,cards:sel.map(x=>x.fullName)});
     return new ResolvePromptAction(q.id,sel);
    }
    failed.add(goal.item+'|'+goal.target);
   }
  }
  if(pending?.kind==='bomb'&&q instanceof ChoosePokemonPrompt){
   const t=pending.target===-1?o.active:o.bench[pending.target];pending=null;
   if(t&&q.validate([t],s)){audit.push({turn:s.turn,kind:'v4-bomb-result',target:full(t),hp:hp(t)});return new ResolvePromptAction(q.id,[t]);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){if(pending.kind==='recover')failed.add(pending.item+'|'+pending.target);pending=null;}
  const h=cards(p.hand),own=rows(p),opp=rows(o);
  const ownP=x=>cards(x.energies).some(c=>c.name==='Psychic Energy'||c.name==='Telepathic Psychic Energy'||c.fullName==='Telepath [P] Energy M3');
  const bombs=p.bench.map((x,key)=>({key,budget:full(x)===DN?130:full(x)===DC?50:0})).filter(x=>x.budget>0);
  const targets=opp.map(x=>({key:x===o.active?-1:o.bench.indexOf(x),name:full(x),hp:hp(x),energy:cards(x.energies).length}));
  const plan=chooseStrategicBlast({ownBoard:own.length,opponentPrizes:o.getPrizeLeft(),bellReady:own.some(x=>full(x)===CH&&ownP(x)),engineEstablished:opp.some(x=>/VMAX|VSTAR/.test(full(x))),bombs,targets});
  if(plan){
   const a=emit(s,new UseAbilityAction(id,'Cursed Blast',slot(p,p.bench[plan.from])),'strategic-blast',plan,{kind:'bomb',target:plan.to});if(a)return a;
  }
  // Recover only cards with an existing public evolution or deployable host.
  // Evolve the recovered card before V3 may discard it again to Roxie.
  for(const x of own){
   const wanted=full(x)===DC?DN:full(x)===DU?DC:null;
   if(!wanted)continue;
   const a=play(s,p,h.find(c=>c.fullName===wanted),x,'evolve-finisher');if(a)return a;
  }
  const g=recoveryGoal({board:own.map(full),hand:h.map(c=>c.fullName),discard:cards(p.discard).map(c=>c.fullName),enemy:opp.map(full),benchFree:p.bench.some(x=>!pk(x)),canItem:!p.cannotPlayItemCards,opponentPrizes:o.getPrizeLeft()});
  if(g&&!failed.has(g.item+'|'+g.target)){
   const a=play(s,p,h.find(c=>c.fullName===g.item),null,'recover-finisher',{kind:'recover',...g});if(a)return a;
   failed.add(g.item+'|'+g.target);
  }
  // Recovered Bell or Duskull must become a real board body, not a held card.
  const free=p.bench.find(x=>!pk(x));
  if(free){
   const n=!own.some(x=>full(x)===CH)&&!opp.some(x=>/VMAX|VSTAR/.test(full(x)))?CH:!own.some(x=>[DU,DC,DN].includes(full(x)))?DU:null;
   if(n){const a=play(s,p,h.find(c=>c.fullName===n),free,'deploy-recovered');if(a)return a;}
  }
  return old(s);
 };
 return audit;
}
module.exports={recoveryGoal,chooseStrategicBlast,installRank31Recovery};
