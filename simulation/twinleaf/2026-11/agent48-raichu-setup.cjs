'use strict';
// Actor-visible, shared opening pilot for original ranks 4 and 17.
const path=require('path');
const root=path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output');
const role=c=>({Pikachu:'pika','Alolan Raichu':'rai',Voltorb:'volt','Electrode-GX':'ele','Ditto Prism Star':'ditto'})[c?.name]||(/Ditto.*LOT/.test(c?.fullName||'')?'ditto':null);
const energy=c=>/^(Reversal Energy|Counter Energy|Unit Energy)/.test(c?.name||'');
const need=(board,hand)=>{
 const b=new Set(board.map(role)),h=new Set(hand.map(role));
 return [!b.has('rai')&&!b.has('pika')&&!h.has('pika')?'pika':null,
 !b.has('ele')&&!b.has('volt')&&!h.has('volt')?'volt':null,
 !b.has('rai')&&(b.has('pika')||b.has('ditto'))&&!h.has('rai')?'rai':null,
 !b.has('ele')&&(b.has('volt')||b.has('ditto'))&&!h.has('ele')?'ele':null].filter(Boolean);
};
function chooseCore(cards,wanted,max,valid){
 const out=[];
 for(const r of wanted){if(out.length>=max)break;const c=cards.find(c=>role(c)===r&&!out.includes(c));if(c)out.push(c);}
 if(out.length<max&&wanted.some(r=>['pika','volt'].includes(r))&&!out.some(c=>role(c)==='ditto')){
 const d=cards.find(c=>role(c)==='ditto');if(d)out.push(d);
 }
 while(out.length){if(valid(out))return out;out.pop();}
 return null;
}
function chooseCost(cards,n,board,funded,excluded){
 const remaining=cards.filter(c=>c!==excluded);
 const score=c=>{
 const r=role(c);if(r&&remaining.filter(x=>role(x)===r).length<=1&&!board.some(x=>role(x)===r))return -100;
 if(energy(c))return 8;
 if(c.name==='Battle Compressor')return -10;
 if(c.name==='Escape Rope'||c.name==='Rescue Stretcher'||c.name==='Rescue Carrier')return -5;
 return remaining.filter(x=>x.name===c.name).length>1?5:1;
 };
 const sorted=[...remaining].sort((a,b)=>score(b)-score(a));
 function pick(i,selected){
 if(selected.length===n){
 if(!funded&&remaining.some(energy)&&!remaining.some(c=>energy(c)&&!selected.includes(c)))return null;
 for(const c of selected){const r=role(c);if(r&&!board.some(x=>role(x)===r)&&!remaining.some(x=>role(x)===r&&!selected.includes(x)))return null;}
 return selected;
 }
 for(let j=i;j<sorted.length;j++){if(score(sorted[j])<0)continue;const a=pick(j+1,[...selected,sorted[j]]);if(a)return a;}
 return null;
 }return pick(0,[]);
}
function nativeOptions(mode,seat){
 if(!['rules','tactical','setup'].includes(mode))throw Error('invalid Raichu mode');
 const base={electroRainDamageCorrection:true,electrodeGXEnergyCorrection:true};
 return mode==='rules'?base:{...base,electrodeGXPrizeTradePolicy:true,raichuSightToolPolicy:true,raichuPrizeAllocationPolicy:true,rank4RaichuCompressorSeat:seat,rank4RaichuRopePivotSeat:seat,rank4RaichuBombRecipientSeat:seat};
}
function installRaichuSetup(agent,seat){
 const {PlayCardAction,PlayerType,SlotType}=require(path.join(root,'game/store/actions/play-card-action'));
 const {UseAbilityAction,RetreatAction}=require(path.join(root,'game/store/actions/game-actions'));
 const {ResolvePromptAction}=require(path.join(root,'game/store/actions/resolve-prompt-action'));
 const {GamePhase}=require(path.join(root,'game/store/state/state'));
 const {GameMessage}=require(path.join(root,'game/game-message'));
 const {StateUtils}=require(path.join(root,'game/store/state-utils'));
 const {ChooseCardsPrompt}=require(path.join(root,'game/store/prompts/choose-cards-prompt'));
 const original=agent.decodeNextAction.bind(agent),id=seat===0?101:202,audit=[];
 let pending=null,lastTurn=-1,failed=new Set();
 const emit=(kind,action,detail)=>{audit.push({kind,...detail});return action;};
 agent.decodeNextAction=function(state){
 const p=state.players.find(x=>x.id===id);if(!p)return original(state);
 const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
 const hand=p.hand.cards,slots=[p.active,...p.bench],board=slots.map(x=>x.getPokemonCard()).filter(Boolean),funded=slots.some(x=>['rai','pika','ditto'].includes(role(x.getPokemonCard()))&&x.energies.cards.length>0);
 const valid=a=>{try{return agent.isValidAction(state,a)}catch{return false}};
 const resolve=(result,kind)=>{try{if(q.validate(result,state))return emit(kind,new ResolvePromptAction(q.id,result),{turn:state.turn,cards:Array.isArray(result)?result.map(c=>c.name):result});}catch{}return null;};
 if(q instanceof ChooseCardsPrompt){
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   const b=hand.filter(c=>['pika','volt','ditto'].includes(role(c)));
   const ordered=['pika','ditto','volt'].flatMap(r=>b.filter(c=>role(c)===r));
   const chosen=ordered.slice(0,3);if(chosen.length){const a=resolve(chosen,'starting-core');if(a)return a;}
  }
  if(pending&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const a=resolve(pending.cost,'core-search-cost');if(a)return a;
  }
  if(pending&&q.cards===p.deck&&(q.message===GameMessage.CHOOSE_CARD_TO_HAND||q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH)){
   const selection=chooseCore(q.cards.cards,pending.wanted,pending.max,x=>q.validate(x,state));pending=null;
   if(selection){const a=resolve(selection,'core-search-target');if(a)return a;}
  }
  if(pending?.ditto&&q.cards===p.hand){
   const c=hand.find(c=>role(c)===pending.ditto);pending=null;if(c){const a=resolve([c],'ditto-evolve');if(a)return a;}
  }
  return original(state);
 }
 if(state.prompts.some(x=>x.result===undefined))return original(state);
 pending=null;
 if(state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
 if(lastTurn!==state.turn){lastTurn=state.turn;failed=new Set();}
 const target=(i)=>({player:PlayerType.BOTTOM_PLAYER,slot:i===0?SlotType.ACTIVE:SlotType.BENCH,index:i===0?0:i-1});
 const play=(c,i,kind,detail={})=>{
 const a=new PlayCardAction(id,hand.indexOf(c),i===-1?{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}:target(i));return valid(a)?emit(kind,a,{turn:state.turn,card:c.name,...detail}):null;
 };
 if(state.turn>=3){
 for(let i=0;i<slots.length;i++){
 const r=role(slots[i].getPokemonCard()),e=r==='pika'?'rai':r==='volt'?'ele':null;
 const c=hand.find(c=>role(c)===e);if(e&&c){const a=play(c,i,'core-evolve');if(a)return a;}
 if(r==='ditto'){
 const wanted=['rai','ele'].find(r=>!board.some(x=>role(x)===r)&&hand.some(x=>role(x)===r)&&!board.some(x=>role(x)===(r==='rai'?'pika':'volt')));
 if(wanted){const a=new UseAbilityAction(id,'Almighty Evolution',target(i));if(valid(a)){pending={ditto:wanted};return emit('ditto-ability',a,{turn:state.turn,wanted});}}
 }
 }
 }
 const empty=slots.findIndex((x,i)=>i>0&&!x.getPokemonCard());
 if(empty>=0){
 for(const r of ['pika','volt','ditto']){
 if(board.some(c=>role(c)===r||role(c)===(r==='pika'?'rai':r==='volt'?'ele':'ditto')))continue;
 const c=hand.find(c=>role(c)===r);if(c){const a=play(c,empty,'core-bench');if(a)return a;}
 }
 }
 const wanted=need(board,hand);
 for(const [name,n,max,eligible] of [['Battle VIP Pass',0,2,['pika','volt']],['Quick Ball',1,1,['pika','volt']],['Ultra Ball',2,1,['pika','volt','rai','ele']]]){
 const c=hand.find(x=>x.name===name),w=wanted.filter(x=>eligible.includes(x));
 if(!c||!w.length||failed.has(name)||(empty<0&&w.every(x=>['pika','volt'].includes(x))))continue;
 const cost=chooseCost(hand,n,board,funded,c);if(!cost)continue;
 const a=play(c,-1,'core-search',{wanted:w});if(a){pending={wanted:w,max,cost};failed.add(name);return a;}
 }
 const ri=slots.findIndex(x=>role(x.getPokemonCard())==='rai'),pi=slots.findIndex(x=>role(x.getPokemonCard())==='pika');
 const stadium=StateUtils.getStadiumCard(state);
 if(stadium?.name==='Temple of Sinnoh'){
 const c=hand.find(x=>['Sky Field','PokéStop'].includes(x.name));if(c){const a=play(c,-1,'replace-temple');if(a)return a;}
 }
 if(!funded&&(ri>=0||pi>=0)){
 const c=hand.find(x=>x.name?.startsWith('Unit Energy'))||(ri>=0&&p.getPrizeLeft()>state.players[1-state.activePlayer].getPrizeLeft()?hand.find(energy):null);
 if(c){const a=play(c,ri>=0?ri:pi,'fund-core');if(a)return a;}
 }
 if(ri>0&&slots[ri].energies.cards.length){
 const a=new RetreatAction(id,ri-1);if(valid(a))return emit('pivot-raichu',a,{turn:state.turn});
 }
 return original(state);
 };
 return audit;
}
module.exports={role,need,chooseCore,chooseCost,nativeOptions,installRaichuSetup};
