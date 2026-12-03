'use strict';
// Preserve an actual denial clock or convert to Safeguard before donating
// three prizes. Pure visible Thorns board only; no deck identity or rank.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',WALL='Mimikyu PAL';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function energyUnits(names,stadium){
 return names.reduce((n,c)=>n+(stadium!=='Temple of Sinnoh'&&['Double Colorless Energy','Double Turbo Energy'].includes(c)?2:1),0);
}
function wallCost(stadium){return stadium==='Dimension Valley'?1:stadium.startsWith('Wondrous Labyrinth')?3:2;}
function holdMist({active,psychic,damage,opponentRows,stadium,toolNames}){
 // Only a conservative insufficient-energy window; not a claim that the
 // opponent cannot attach Basic Energy or bypass with a Trainer.
 const need=stadium.startsWith('Thunder Mountain')?2:stadium.startsWith('Wondrous Labyrinth')?4:3;
 return active===V&&psychic>=1&&damage<140&&opponentRows.length>0&&opponentRows.every(xs=>energyUnits(xs,stadium)<need)&&!toolNames.includes('Jamming Tower');
}
function installThornsWallClock(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,orig=ai.decodeNextAction.bind(ai),audit=[];
 const t=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active=t(SlotType.ACTIVE);
 const own=p=>[{x:p.active,t:active},...p.bench.map((x,i)=>({x,t:t(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const find=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const on=o=>full(o.active)==='Iron Thorns ex TWM'&&o.bench.filter(pk).every(x=>full(x)==='Iron Thorns ex TWM');
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'wallclock-'+why,...extra});return a;}}catch{}};
 const play=(s,p,n,why,target=board)=>{const c=find(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),target),why,{card:c.fullName});};
 let pending=null,turn=-1,tried=new Set();
 function resolve(s,p,q){
   if(pending?.kind==='raihan'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&q.message===GameMessage.ATTACH_ENERGY_CARDS){
     for(const c of cards(p.discard).filter(c=>c.name==='Psychic Energy')){
       const a=[{to:pending.target,card:c}];if(q.validate(a,s)){audit.push({turn:s.turn,why:'wallclock-raihan-attachment',target:pending.target});return new ResolvePromptAction(q.id,a);}
     }
   }
   if(pending?.kind==='raihan'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const x=own(p).find(r=>r.t.slot===pending.target.slot&&r.t.index===pending.target.index)?.x;
     const order=wallCost(st(s))>nP(x)?['Dimension Valley','Psychic Energy','Float Stone','Night Stretcher']:full(p.active)!==WALL?['Float Stone','Prime Catcher','Guzma','Dimension Valley']:['Penny','Dimension Valley','Psychic Energy','Night Stretcher'];
     const c=order.map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean)??cards(q.cards).find(c=>q.validate([c],s));pending=null;
     if(c){audit.push({turn:s.turn,why:'wallclock-raihan-tutor',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   }
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const c=cards(q.cards).find(c=>c.name==='Psychic Energy'&&q.validate([c],s));pending=null;
     if(c){audit.push({turn:s.turn,why:'wallclock-fog-energy'});return new ResolvePromptAction(q.id,[c]);}
     if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
 }
 function root(s,p,o,hold){
   const rows=own(p),ws=rows.filter(r=>full(r.x)===WALL).sort((a,b)=>Number(b.x===p.active)-Number(a.x===p.active)||nP(b.x)-nP(a.x));
   if(!ws.length)return;
   const wall=ws[0],need=wallCost(st(s)),activeWall=wall.x===p.active;
   if(!activeWall&&!hold&&p.retreatedTurn!==s.turn&&s.turn>1){
     const free=toolCards(p.active).some(c=>c.name==='Float Stone');
     if(free||(nP(wall.x)>=need&&p.active.damage>=140)){
       const a=emit(s,new RetreatAction(id,wall.t.index),'early-pivot',{funded:nP(wall.x)>=need});if(a)return a;
     }
     if(!toolCards(p.active).length&&find(p,'Float Stone')){const a=play(s,p,'Float Stone','exit-tool',active);if(a)return a;}
   }
   if(nP(wall.x)<need){
     // A genuine post-KO native Raihan window, not a free energy oracle.
     const rh=find(p,'Raihan');
     if(rh&&!tried.has('raihan')&&s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&p.marker?.hasMarker?.('RAIHAN_MARKER',rh)&&cards(p.discard).some(c=>c.name==='Psychic Energy')&&cards(p.deck).length>3){
       tried.add('raihan');const a=play(s,p,'Raihan','post-ko-acceleration');if(a){pending={kind:'raihan',target:wall.t};return a;}
     }
     if(manual(s,p)){
       const a=play(s,p,'Psychic Energy','fund-wall',wall.t);if(a)return a;
       if(find(p,'Fog Crystal')&&!p.cannotPlayItemCards&&cards(p.deck).length>3&&!tried.has('fog')){
         tried.add('fog');const a=play(s,p,'Fog Crystal','search-wall-energy');if(a){pending={kind:'fog'};return a;}
       }
     }
   }
   // Valley permits an immediate protected attack and replaces Fan/Temple
   // cost pressure; no Lab on a Safeguard active.
   if(activeWall&&nP(wall.x)>=1&&nP(wall.x)<need&&find(p,'Dimension Valley')&&s.turn>1&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&!['Chaotic Swell','Dimension Valley'].includes(st(s))){
     const a=play(s,p,'Dimension Valley','wall-discount');if(a)return a;
   }
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return orig(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||orig(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return orig(s);
   if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}pending=null;
   if(!on(o))return orig(s);
   const hold=holdMist({active:full(p.active),psychic:nP(p.active),damage:p.active.damage??0,opponentRows:own(o).map(r=>cards(r.x.energies).map(c=>c.name)),stadium:st(s),toolNames:[]});
   const a=root(s,p,o,hold);if(a)return a;
   const b=orig(s),kind=b?.constructor.name,c=kind==='PlayCardAction'?p.hand.cards[b.handIndex]:null;
   if(hold&&s.turn>1&&(kind==='PassTurnAction'||kind==='RetreatAction'||c?.fullName===MAX&&b.target?.slot===SlotType.ACTIVE)){
     const a=emit(s,new AttackAction(id,'Shadow Mist'),'preserve-denial',{replaced:kind});if(a)return a;
   }
   return b;
 };
 return audit;
}
module.exports={installThornsWallClock,holdMist,wallCost,energyUnits};
