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
 if(!Array.isArray(wanted)||!Number.isInteger(max)||max<1)return null;
 const out=[];
 for(const r of wanted){if(out.length>=max)break;const c=cards.find(c=>role(c)===r&&!out.includes(c));if(c)out.push(c);}
 if(out.length<max&&wanted.some(r=>['pika','volt'].includes(r))&&!out.some(c=>role(c)==='ditto')){
 const d=cards.find(c=>role(c)==='ditto');if(d)out.push(d);
 }
 while(out.length){if(valid(out))return out;out.pop();}
 return null;
}
function chooseCost(cards,n,board,funded,excluded,{turn=0,v2=false,v4=false}={}){
 const remaining=cards.filter(c=>c!==excluded);
 const urgent=v2&&board.length===1&&turn<=2&&!remaining.some(c=>['pika','volt','ditto'].includes(role(c)));
 const score=c=>{
 const r=role(c);if(r&&remaining.filter(x=>role(x)===r).length<=1&&!board.some(x=>role(x)===r))return -100;
 if(energy(c))return v2?(c.name.startsWith('Unit Energy')?(v4?0:3):12):8;
 if(v2){if(c.name==='Battle VIP Pass'&&turn>2)return 30;if(['Secret Box','Forest Seal Stone','Hisuian Heavy Ball','Redeemable Ticket'].includes(c.name))return -20;if(['Carmine',"Professor's Research","Lillie's Determination"].includes(c.name)&&remaining.filter(x=>['Carmine',"Professor's Research","Lillie's Determination"].includes(x.name)).length===1)return -20;}
 if(c.name==='Battle Compressor')return -10;
 if(c.name==='Escape Rope'||c.name==='Rescue Stretcher'||c.name==='Rescue Carrier')return urgent?1:-5;
 return remaining.filter(x=>x.name===c.name).length>1?5:1;
 };
 const sorted=[...remaining].sort((a,b)=>score(b)-score(a));
 function pick(i,selected){
 if(selected.length===n){
 if(!funded&&remaining.some(energy)&&!remaining.some(c=>energy(c)&&!selected.includes(c)))return null;
 if(v2&&(!funded||v4)&&remaining.some(c=>c.name.startsWith('Unit Energy'))&&!remaining.some(c=>c.name.startsWith('Unit Energy')&&!selected.includes(c)))return null;
 for(const c of selected){const r=role(c);if(r&&!board.some(x=>role(x)===r)&&!remaining.some(x=>role(x)===r&&!selected.includes(x)))return null;}
 return selected;
 }
 for(let j=i;j<sorted.length;j++){if(score(sorted[j])<0)continue;const a=pick(j+1,[...selected,sorted[j]]);if(a)return a;}
 return null;
 }return pick(0,[])||(v4?chooseCost(cards,n,board,funded,excluded,{turn,v2,v4:false}):null);
}
function chooseSecretBox(cards,wanted,turn,activeName,board,hand,valid){
 const item=turn<=2&&wanted.some(k=>k==='pika'||k==='volt')?['Battle VIP Pass','Quick Ball','Ultra Ball','Hisuian Heavy Ball','Trainers\' Mail','Battle Compressor']:wanted.some(k=>k==='rai'||k==='ele')?['Ultra Ball','Rescue Stretcher','Trainers\' Mail','Hisuian Heavy Ball','Battle Compressor']:['Battle Compressor','Rescue Stretcher','Rescue Carrier','Trainers\' Mail','Escape Rope'];
 const tool=activeName==='Alolan Raichu'?['Telescopic Sight','U-Turn Board','Forest Seal Stone']:['U-Turn Board','Forest Seal Stone','Telescopic Sight'];
 const supporter=turn===1?['Carmine',"Lillie's Determination","Professor's Research"]:["Lillie's Determination","Professor's Research",'Carmine','Gladion'];
 const stadium=['PokéStop','Sky Field'];
 const groups=[item,tool,supporter,stadium],selected=[];
 for(const group of groups){const c=group.map(n=>cards.find(c=>c.name===n&&!selected.includes(c))).find(Boolean);if(c)selected.push(c);}
 // Native category validation remains authoritative; try largest valid subset.
 for(let k=selected.length;k>0;k--){
  function visit(i,out){if(out.length===k)return valid(out)?out:null;for(let j=i;j<selected.length;j++){const v=visit(j+1,[...out,selected[j]]);if(v)return v;}return null;}
  const a=visit(0,[]);if(a)return a;
 }return null;
}
function chooseOwnerPayment(prompt,hand,pending,board,funded,turn,v2,v4=false){
 const pool=prompt.cards?.cards??[];
 if(!pending?.cost||!pool.every(c=>hand.includes(c)))return null;
 if(pending.cost.length===prompt.options.min&&pending.cost.every(c=>pool.includes(c)))return pending.cost;
 return chooseCost(pool,prompt.options.min,board,funded,null,{turn,v2,v4});
}
function nativeOptions(mode,seat){
 if(!['rules','tactical','setup','setup2','setup3','setup4','setup5'].includes(mode))throw Error('invalid Raichu mode');
 const base={electroRainDamageCorrection:true,electrodeGXEnergyCorrection:true};
 return mode==='rules'?base:{...base,electrodeGXPrizeTradePolicy:true,raichuSightToolPolicy:true,raichuPrizeAllocationPolicy:true,rank4RaichuCompressorSeat:seat,rank4RaichuRopePivotSeat:seat,rank4RaichuBombRecipientSeat:seat};
}
function installRaichuSetup(agent,seat,{v2=false,v3=false,v4=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=require(path.join(root,'game/store/actions/play-card-action'));
 const {UseAbilityAction,RetreatAction}=require(path.join(root,'game/store/actions/game-actions'));
 const {ResolvePromptAction}=require(path.join(root,'game/store/actions/resolve-prompt-action'));
 const {GamePhase}=require(path.join(root,'game/store/state/state'));
 const {GameMessage}=require(path.join(root,'game/game-message'));
 const {StateUtils}=require(path.join(root,'game/store/state-utils'));
 const {ChooseCardsPrompt}=require(path.join(root,'game/store/prompts/choose-cards-prompt'));
 const {ConfirmPrompt}=require(path.join(root,'game/store/prompts/confirm-prompt'));
 const {SelectOptionPrompt}=require(path.join(root,'game/store/prompts/select-option-prompt'));
 const {PutDamagePrompt}=require(path.join(root,'game/store/prompts/put-damage-prompt'));
 const {planElectroRainDamage}=require('../raichu-prize-allocation-resolver.cjs');
 const original=agent.decodeNextAction.bind(agent),id=seat===0?101:202,audit=[];
 let pending=null,lastTurn=-1,failed=new Set();
 const emit=(kind,action,detail)=>{audit.push({kind,...detail});return action;};
 agent.decodeNextAction=function(state){
 const p=state.players.find(x=>x.id===id);if(!p)return original(state);
 const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
 const hand=p.hand.cards,slots=[p.active,...p.bench],board=slots.map(x=>x.getPokemonCard()).filter(Boolean),funded=slots.some(x=>['rai','pika','ditto'].includes(role(x.getPokemonCard()))&&x.energies.cards.length>0);
 const valid=a=>{try{return agent.isValidAction(state,a)}catch{return false}};
 const resolve=(result,kind)=>{try{if(q.validate(result,state))return emit(kind,new ResolvePromptAction(q.id,result),{turn:state.turn,cards:Array.isArray(result)?result.map(c=>c.name):result});}catch{}return null;};
 if(v3&&q instanceof PutDamagePrompt){
  const plan=planElectroRainDamage(state,p,q,{attackPhase:GamePhase.ATTACK,opponentSide:PlayerType.TOP_PLAYER,activeSlot:SlotType.ACTIVE,benchSlot:SlotType.BENCH,enginePriority:true});
  if(plan){audit.push({kind:'engine-prize-allocation',turn:state.turn,plan});return new ResolvePromptAction(q.id,plan);}
 }
 if(v2&&pending?.entry&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){
  const entry=pending.entry,protectedEvolution=hand.some(x=>['rai','ele'].includes(role(x))&&!board.some(y=>role(y)===role(x)));
  const yes=entry==='Tapu Lele-GX'||entry==='Crobat V'&&hand.length<6||/Dedenne[- ]GX/.test(entry)&&!protectedEvolution&&hand.length<=4;
  const a=resolve(yes,'entry-draw-confirm');if(a){if(entry!=='Tapu Lele-GX'||!yes)pending=null;return a;}
 }
 if(v2&&pending?.recovery==='Rescue Stretcher'&&q instanceof SelectOptionPrompt){
  // Printed first option is a single Pokémon from discard into hand.
  const a=resolve(0,'recovery-to-hand');if(a)return a;
 }
 if(q instanceof ChooseCardsPrompt){
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   const b=hand.filter(c=>['pika','volt','ditto'].includes(role(c)));
   const ordered=['pika','ditto','volt'].flatMap(r=>b.filter(c=>role(c)===r));
   const chosen=ordered.slice(0,3);if(chosen.length){const a=resolve(chosen,'starting-core');if(a)return a;}
  }
  if(v2&&pending?.entry==='Tapu Lele-GX'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const names=state.turn===1?['Carmine']:["Lillie's Determination","Professor's Research",'Carmine','Gladion'];
   const c=names.map(n=>q.cards.cards.find(c=>c.name===n&&q.validate([c],state))).find(Boolean);
   pending=null;
   if(c){const a=resolve([c],'wonder-draw-bridge');if(a)return a;}
   return original(state);
  }
  if(v2&&pending?.recovery&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.cards===p.discard){
   const pool=q.cards.cards;
   const selection=chooseCore(pool,pending.wanted,pending.max,x=>q.validate(x,state));pending=null;
   if(selection){const a=resolve(selection,'recover-core');if(a)return a;}
  }
  if(pending?.cost&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&(q.cards===p.hand||v2&&q.cards!==p.deck)){
   const cost=v2?chooseOwnerPayment(q,hand,pending,board,funded,state.turn,v2,v4):pending.cost;
   if(cost){const a=resolve(cost,'core-search-cost');if(a)return a;}
  }
  if(Array.isArray(pending?.wanted)&&Number.isInteger(pending?.max)&&q.cards===p.deck&&(q.message===GameMessage.CHOOSE_CARD_TO_HAND||q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH)){
   const selection=v2&&pending.secret?chooseSecretBox(q.cards.cards,pending.wanted,state.turn,p.active.getPokemonCard()?.name,board,hand,x=>q.validate(x,state)):chooseCore(q.cards.cards,pending.wanted,pending.max,x=>q.validate(x,state));pending=null;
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
 if(v2&&wanted.length){
 for(const name of ['Rescue Carrier','Rescue Stretcher']){
 const c=hand.find(x=>x.name===name),w=wanted.filter(k=>p.discard.cards.some(x=>role(x)===k&&(name==='Rescue Stretcher'||(x.hp??999)<=90)));
 if(c&&w.length&&!failed.has(name)){const a=play(c,-1,'core-recovery',{wanted:w});if(a){pending={recovery:name,wanted:w,max:name==='Rescue Carrier'?2:1};failed.add(name);return a;}}
 }
 }
 if(v2&&wanted.length){
 const c=hand.find(x=>x.name==='Secret Box');
 if(c&&!failed.has('Secret Box')){
 const cost=chooseCost(hand,3,board,funded,c,{turn:state.turn,v2,v4});
 if(cost){const a=play(c,-1,'secret-box-core-bridge',{wanted});if(a){pending={secret:true,wanted,max:4,cost};failed.add('Secret Box');return a;}}
 }
 }
 for(const [name,n,max,eligible] of [['Battle VIP Pass',0,2,['pika','volt']],['Quick Ball',1,1,['pika','volt']],['Ultra Ball',2,1,['pika','volt','rai','ele']]]){
 const c=hand.find(x=>x.name===name),w=wanted.filter(x=>eligible.includes(x));
 if(!c||!w.length||failed.has(name)||(empty<0&&w.every(x=>['pika','volt'].includes(x))))continue;
 const cost=chooseCost(hand,n,board,funded,c,{turn:state.turn,v2,v4});if(!cost)continue;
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
 if(v2){
 const incomplete=!board.some(x=>role(x)==='rai')||!board.some(x=>role(x)==='ele');
 const protectedEvolution=hand.some(x=>['rai','ele'].includes(role(x))&&!board.some(y=>role(y)===role(x)));
 if(incomplete&&empty>=0&&hand.length<=4&&!failed.has('entry-draw')){
  const c=hand.find(x=>x.name==='Crobat V'&&hand.length<5)||(!protectedEvolution?hand.find(x=>/Dedenne[- ]GX/.test(x.name)):null);
  if(c){const a=play(c,empty,'entry-draw');if(a){failed.add('entry-draw');pending={entry:c.name};return a;}}
 }
 if(incomplete&&state.turn<=2&&!p.usedSquawkAndSeizeThisTurn&&!protectedEvolution&&!failed.has('squawk')){
  const si=slots.findIndex(x=>x.getPokemonCard()?.name==='Squawkabilly ex');
  if(si>=0&&hand.length<=4){const a=new UseAbilityAction(id,'Squawk and Seize',target(si));if(valid(a)){failed.add('squawk');return emit('squawk-draw',a,{turn:state.turn});}}
 }
 if(incomplete&&hand.length<=4&&!failed.has('draw-supporter')){
  const c=hand.find(x=>x.name==="Lillie's Determination")||(!protectedEvolution?hand.find(x=>["Carmine","Professor's Research"].includes(x.name)):null);
  if(c){const a=play(c,-1,'draw-supporter');if(a){failed.add('draw-supporter');return a;}}
 }
 if(incomplete&&hand.length<=3&&!failed.has('farewell')){
  const ui=slots.findIndex((x,i)=>i>0&&x.getPokemonCard()?.name==='Unown'&&x.energies.cards.length===0);
  if(ui>0){const a=new UseAbilityAction(id,'Farewell Letter',target(ui));if(valid(a)){failed.add('farewell');return emit('farewell-draw',a,{turn:state.turn});}}
 }
 }
 if(ri>0&&slots[ri].energies.cards.length){
 const a=new RetreatAction(id,ri-1);if(valid(a))return emit('pivot-raichu',a,{turn:state.turn});
 }
 const fallback=original(state);
 if(v2&&fallback?.constructor?.name==='PlayCardAction'){
 const c=hand[fallback.handIndex];if(c&&['Crobat V','Tapu Lele-GX','Dedenne GX','Dedenne-GX'].includes(c.name))pending={entry:c.name};
 }
 return fallback;
 };
 return audit;
}
module.exports={role,need,chooseCore,chooseCost,chooseSecretBox,chooseOwnerPayment,nativeOptions,installRaichuSetup};
