'use strict';
// A targeted native escape route, not additional generic board development.
// All information comes from visible slots, own hand/discard and authorized prompts.
const path=require('node:path');
const {toolCards}=require('./agent48-control-mobility.cjs');
const {arvenPair}=require('./agent48-connector-conversion-v16.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const full=s=>pokemon(s)?.fullName;
const occupied=s=>!!pokemon(s);
const wall=s=>full(s)==='Mimikyu PAL';
const pEnergy=s=>(s?.energies?.cards??[]).filter(c=>c.name==='Psychic Energy').length;
function escapeOrder({hasTool,floatHeld,blowerHeld,opponentBench,basic,retreatLegal,supporterAvailable}){
 if(retreatLegal)return ['retreat'];
 const rows=[];
 if(!hasTool&&floatHeld)rows.push('Float Stone');
 if(hasTool&&floatHeld&&blowerHeld)rows.push('Field Blower');
 if(opponentBench)rows.push('Prime Catcher');
 if(supporterAvailable){rows.push('Cassius','Tate & Liza');if(basic)rows.push('Penny');if(opponentBench)rows.push('Guzma');}
 return rows;
}
function mobilitySearchOrder({hasTool,floatHeld,blowerHeld,opponentBench,basic,supporterAvailable}){
 const rows=[];
 if(hasTool&&floatHeld&&!blowerHeld)rows.push('Field Blower');
 if((!hasTool||blowerHeld)&&!floatHeld)rows.push('Float Stone');
 if(opponentBench)rows.push('Prime Catcher');
 if(supporterAvailable){rows.push('Cassius','Tate & Liza');if(basic)rows.push('Penny');if(opponentBench)rows.push('Guzma');}
 return rows;
}
function installWallEscapeV20(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {TrainerType,Stage}=engine('game/store/card/card-types');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const on=(s,p)=>pokemon(other(s,p)?.active)?.name==='Iron Thorns ex'&&other(s,p).bench.filter(occupied).every(x=>pokemon(x)?.name==='Iron Thorns ex')&&p.bench.some(wall)&&!wall(p.active);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const basic=p=>pokemon(p.active)?.stage===Stage.BASIC;
 const hasTool=(x,n)=>toolCards(x).some(c=>!n||c.name===n);
 let pending=null,turn=-1,tried=new Set();
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a}};
 const play=(s,p,n,why,t=board)=>{const c=get(p,n);if(!c||tried.has(n))return;const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:n,active:full(p.active)});if(!a)tried.add(n);return a};
 const walls=p=>p.bench.map((x,index)=>({x,index})).filter(r=>wall(r.x)).sort((a,b)=>pEnergy(b.x)-pEnergy(a.x)||(a.x.damage??0)-(b.x.damage??0)||a.index-b.index);
 const opponents=o=>o.bench.map((x,index)=>({x,index})).filter(r=>occupied(r.x)).sort((a,b)=>(a.x.energies?.cards?.length??0)-(b.x.energies?.cards?.length??0)||a.index-b.index);
 function selectOne(s,q,order){for(const n of order){const c=q.cards.cards.find(c=>c.name===n&&q.validate([c],s));if(c)return [c]}return null}
 function resolve(s,p,q){
  if(!pending)return;
  const k=pending.kind,o=other(s,p);
  if(q instanceof SelectOptionPrompt){
   if(k==='Field Blower'){if(q.validate(1,s)){audit.push({turn:s.turn,why:'v20-blower-tool-mode'});return new ResolvePromptAction(q.id,1)}}
   if(k==='Tate & Liza'){if(q.validate(1,s)){audit.push({turn:s.turn,why:'v20-tate-switch-mode'});return new ResolvePromptAction(q.id,1)}}
  }
  if(q instanceof ChoosePokemonPrompt){
   if(k==='Field Blower'){
    const selected=[p.active];
    if(hasTool(o.active,'Tool Jammer')&&q.validate([...selected,o.active],s))selected.push(o.active);
    if(q.validate(selected,s)){pending=null;audit.push({turn:s.turn,why:'v20-blower-own-tool',targets:selected.map(full)});return new ResolvePromptAction(q.id,selected)}
   }
   if(['Penny','Cassius'].includes(k)&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.validate([p.active],s)){pending=null;return new ResolvePromptAction(q.id,[p.active])}
   if(['Prime Catcher','Guzma'].includes(k)&&q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)){
    const row=opponents(o).find(r=>q.validate([r.x],s));if(row)return new ResolvePromptAction(q.id,[row.x]);
   }
   if(['Prime Catcher','Guzma','Tate & Liza','Penny','Cassius'].includes(k)&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)){
    const row=walls(p).find(r=>q.validate([r.x],s));if(row){pending=null;audit.push({turn:s.turn,why:'v20-promote-wall',index:row.index});return new ResolvePromptAction(q.id,[row.x])}
   }
  }
  if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&(k==='VS Seeker'&&q.cards===p.discard||k==='alchemy'&&q.cards===p.deck)){
   const xs=selectOne(s,q,pending.wanted);
   pending=null;
   if(xs){audit.push({turn:s.turn,why:k==='alchemy'?'v20-alchemy-mobility':'v20-vs-mobility',cards:xs.map(c=>c.name)});return new ResolvePromptAction(q.id,xs)}
  }
  if(k==='Arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const xs=q.cards.cards;
   const itemNames=[...(hasTool(p.active)&&!get(p,'Field Blower')?['Field Blower']:[]),...(o.bench.some(occupied)?['Prime Catcher']:[]),'Night Stretcher','Fog Crystal'];
   const pair=arvenPair({items:xs.filter(c=>c.trainerType===TrainerType.ITEM),tools:xs.filter(c=>c.trainerType===TrainerType.TOOL),validate:a=>q.validate(a,s),itemNames,toolNames:['Float Stone','Stealthy Hood','Forest Seal Stone']});
   pending=null;if(pair){audit.push({turn:s.turn,why:'v20-arven-mobility',cards:pair.map(c=>c.name)});return new ResolvePromptAction(q.id,pair)}
  }
 }
 function root(s,p){
  const o=other(s,p),w=walls(p)[0];
  const retreat=p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,w.index));
  const args={hasTool:hasTool(p.active),floatHeld:!!get(p,'Float Stone'),blowerHeld:!!get(p,'Field Blower'),opponentBench:o.bench.some(occupied),basic:basic(p),retreatLegal:retreat,supporterAvailable:support(s,p)};
  const order=escapeOrder(args);
  if(retreat)return emit(s,new RetreatAction(id,w.index),'v20-retreat-wall');
  for(const n of order){
   if(['Field Blower','Prime Catcher'].includes(n)&&p.cannotPlayItemCards)continue;
   if(n==='Field Blower'&&!p.usedVSTAR&&hasTool(p.active,'Forest Seal Stone')&&!tried.has('alchemy')){
    const a=emit(s,new UseAbilityAction(id,'Star Alchemy',active),'v20-alchemy-before-blower');
    tried.add('alchemy');if(a){pending={kind:'alchemy',wanted:mobilitySearchOrder(args).filter(n=>!get(p,n))};return a}
   }
   const a=play(s,p,n,'v20-mobility-action',n==='Float Stone'?active:board);
   if(a){pending={kind:n};return a}
  }
  if(args.supporterAvailable&&!p.cannotPlayItemCards&&get(p,'VS Seeker')){
   const wanted=order.filter(n=>['Cassius','Tate & Liza','Penny','Guzma'].includes(n)&&p.discard.cards.some(c=>c.name===n));
   if(wanted.length){const a=play(s,p,'VS Seeker','v20-vs-route');if(a){pending={kind:'VS Seeker',wanted};return a}}
  }
  if(args.supporterAvailable&&get(p,'Arven')){const a=play(s,p,'Arven','v20-arven-route');if(a){pending={kind:'Arven'};return a}}
  if(!p.usedVSTAR&&hasTool(p.active,'Forest Seal Stone')&&!tried.has('alchemy')){
   const wanted=mobilitySearchOrder(args).filter(n=>!get(p,n)&&!p.discard.cards.some(c=>c.name===n&&['Prime Catcher','Field Blower','Cassius','Tate & Liza','Penny','Guzma'].includes(n)));
   if(wanted.length){const a=emit(s,new UseAbilityAction(id,'Star Alchemy',active),'v20-alchemy-route');tried.add('alchemy');if(a){pending={kind:'alchemy',wanted};return a}}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null}
  if(!on(s,p))return original(s);
  pending=null;
  return root(s,p)||original(s);
 };
 return audit;
}
module.exports={installWallEscapeV20,escapeOrder,mobilitySearchOrder};
