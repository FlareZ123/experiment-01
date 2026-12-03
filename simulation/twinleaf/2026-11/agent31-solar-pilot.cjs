'use strict';
// Narrow actor-visible setup and use policy; no hidden zone inspection.
const path=require('node:path');
const EV='Espeon V EVS',EM='Espeon VMAX EVS',SR='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
const cards=x=>x?.cards??[],psych=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function installSolarPilot(ai,seat,{gate=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const t=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const own=p=>[{x:p.active,t:t(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:t(SlotType.BENCH,i)}))].filter(r=>pokemon(r.x));
 const threat=o=>own(o).some(r=>/^(Regidrago V(?:STAR)? SIT|Dragapult ex TWM)$/.test(full(r.x)));
 const find=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hp=x=>Math.max(0,(pokemon(x)?.hp??0)-(x.damage??0));
 const cost=s=>stadium(s)==='Dimension Valley'?2:stadium(s).startsWith('Wondrous Labyrinth')?4:3;
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'solar-'+why,...extra});return a;}}catch{}};
 const play=(s,p,n,why,target=board)=>{const c=find(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),target),why,{card:c.fullName});};
 let pending=null,turn=-1,tried=new Set(),doors=new Set();
 function resolve(s,p,o,q){
   if(gate&&threat(o)&&s.turn===1&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH&&q.options.max>=2&&own(p).some(r=>full(r.x)==='Radiant Eternatus CRZ')){
     const solar=cards(q.cards).find(c=>c.fullName===EM),max=cards(q.cards).find(c=>c.fullName===MAX);
     if(solar&&max&&q.validate([max,solar],s)){audit.push({turn:s.turn,why:'solar-gate-pair'});return new ResolvePromptAction(q.id,[max,solar]);}
   }
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const c=cards(q.cards).find(c=>c.fullName===EV&&q.validate([c],s));pending=null;
     if(c){audit.push({turn:s.turn,why:'solar-find-base'});return new ResolvePromptAction(q.id,[c]);}if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   if(pending?.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
     const c=cards(q.cards).find(c=>c===pending.discard&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);
   }
   if(pending?.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const c=cards(q.cards).find(c=>c.fullName===EM&&q.validate([c],s));pending=null;
     if(c){audit.push({turn:s.turn,why:'solar-find-evolution'});return new ResolvePromptAction(q.id,[c]);}if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   if(pending?.kind==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
     const target=pending.target;pending=null;for(const c of cards(p.hand).filter(c=>c.name==='Psychic Energy')){
       const a=[{to:target,card:c}];if(q.validate(a,s)){audit.push({turn:s.turn,why:'solar-protect-target',target:target.index});return new ResolvePromptAction(q.id,a);}
     }
   }
 }
 function mindstorm(s,o){return 60*own(o).reduce((n,r)=>n+cards(r.x.energies).reduce((m,c)=>m+(stadium(s)!=='Temple of Sinnoh'&&['Double Colorless Energy','Double Turbo Energy'].includes(c.name)?2:stadium(s)!=='Temple of Sinnoh'&&c.name==='Double Dragon Energy'&&/^Regidrago V/.test(full(r.x))?2:1),0),0);}
 function root(s,p,o){
   if(!threat(o))return;
   const rows=own(p),base=rows.find(r=>full(r.x)===EV),solar=rows.find(r=>full(r.x)===EM);
   const maxs=rows.filter(r=>full(r.x)===MAX),engine=maxs.length+rows.filter(r=>full(r.x)===SR).length;
   if(base&&!solar&&find(p,EM)){const a=play(s,p,EM,'evolve',base.t);if(a)return a;}
   const cap=stadium(s)==='Sky Field'?8:5,free=p.bench.map((x,i)=>({x,i})).filter(r=>r.i<cap&&!pokemon(r.x)&&cards(r.x).length===0);
   if(!base&&!solar&&engine&&free.length>=2&&find(p,EM)){
     if(find(p,EV)){const a=play(s,p,EV,'deploy',t(SlotType.BENCH,free[0].i));if(a)return a;}
     if(!tried.has('fog')&&p.deck.cards.length>5&&!p.cannotPlayItemCards){tried.add('fog');const a=play(s,p,'Fog Crystal','search-base');if(a){pending={kind:'fog'};return a;}}
   }
   if(base&&!solar&&!find(p,EM)&&maxs.length&&s.turn>=3&&!tried.has('treasure')&&p.deck.cards.length>5&&!p.cannotPlayItemCards){
     const hand=cards(p.hand),src=find(p,'Mysterious Treasure');
     const dis=hand.find(c=>c!==src&&['Mysterious Treasure','Fog Crystal','Shadow Rider Calyrex VMAX'].includes(c.name)&&hand.filter(x=>x.name===c.name).length>=3)||hand.find(c=>c.name==='Forest Seal Stone'&&p.usedVSTAR);
     if(dis){tried.add('treasure');const a=play(s,p,'Mysterious Treasure','search-evolution');if(a){pending={kind:'treasure',discard:dis};return a;}}
   }
   if(!solar)return;
   const active=full(p.active),ready=(active===MAX&&psych(p.active)>=cost(s))||(active===CLEF&&psych(p.active)>=Math.max(1,cost(s)-1))||(active===EM&&psych(p.active)>=cost(s));
   if(ready&&maxs.length&&p.deck.cards.length>4&&find(p,'Psychic Energy')){
     const receiver=rows.filter(r=>r.t.slot===SlotType.BENCH&&psych(r.x)===0&&[CLEF,SR,MAX,EM].includes(full(r.x))).sort((a,b)=>Number(full(b.x)===CLEF)-Number(full(a.x)===CLEF))[0];
     if(receiver)for(const h of maxs){const c=pokemon(h.x);if(doors.has(c)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',c)===true)continue;doors.add(c);const a=emit(s,new UseAbilityAction(id,'Underworld Door',h.t),'door-protect');if(a){pending={kind:'door',target:receiver.t};return a;}}
   }
   if(active===EM&&psych(p.active)>=cost(s)&&mindstorm(s,o)>=hp(o.active)){const a=emit(s,new AttackAction(id,'Max Mindstorm'),'mindstorm-ko');if(a)return a;}
   if(solar.x!==p.active&&psych(solar.x)>=cost(s)&&!ready&&toolCards(p.active).some(c=>c.name==='Float Stone')&&p.retreatedTurn!==s.turn&&mindstorm(s,o)>=hp(o.active)){
     const a=emit(s,new RetreatAction(id,solar.t.index),'free-ko-pivot');if(a)return a;
   }
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||original(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
   if(turn!==s.turn){turn=s.turn;tried=new Set();doors=new Set();pending=null;}pending=null;
   const a=root(s,p,o);if(a)return a;
   const b=original(s);
   if(threat(o)&&full(p.active)===EM&&b?.constructor.name==='PassTurnAction'&&psych(p.active)>=cost(s)){const a=emit(s,new AttackAction(id,'Max Mindstorm'),'mindstorm-pass-rescue');if(a)return a;}
   return b;
 };
 return audit;
}
module.exports={installSolarPilot};
