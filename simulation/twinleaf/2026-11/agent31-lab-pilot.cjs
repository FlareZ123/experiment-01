'use strict';
// A separate Stadium channel, not a generic Lab-on-sight heuristic.
// Exact public board names, actual hand, own deck count only.
const path=require('node:path');
const WALL='Mimikyu PAL',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",TREV='Trevenant & Dusknoir-GX SMP',LATIAS='Latias ex SSP';
const LAB='Silent Lab';
const {isControlBoard,allowLabWallKO}=require('./agent45-safeguard-control-window.cjs');
function labAttack({active,psychic,fieldPsychic,benchCount,hp}){
 if(active===MAX&&psychic>=3&&10+30*fieldPsychic>=hp)return 'Max Geist';
 if(active===CLEF&&psychic>=2&&20+20*benchCount>=hp)return 'Full Moon Rondo';
 if(active===TREV&&psychic>=3&&150>=hp)return 'Night Watch';
 if(active===LATIAS&&psychic>=3&&200>=hp)return 'Eon Blade';
 return null;
}
function chooseLabPlan(x){
 if(x.oppDrago||x.ownActive===WALL)return null;
 if(x.oppActive===WALL&&x.controlBoard&&!x.targetTools&&x.attack)return 'wall-ko';
 if(x.oppActive==='Snorlax PGO'&&x.controlBoard&&x.freeFloat&&!x.targetTools&&!x.attack&&x.readyBench>=0&&x.retreatUnused)return 'block-exit';
 if(x.oppActive==='Iron Thorns ex TWM'&&x.onlyThorns&&x.ownMax>0&&x.handPsychic>0&&x.doorTarget>=0&&x.deckCount>4)return 'thorns-door';
 if(x.genesect&&x.ownMax>0&&!x.heldLele&&x.oppHand<=6&&x.stadium!=='Temple of Sinnoh')return 'genesect-denial';
 return null;
}
function installLabPilot(ai,seat,deckIds,{electrike=false}={}){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const {CardTag}=engine('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
 const psych=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const find=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const own=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pokemon(r.x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hp=x=>Math.max(0,(pokemon(x)?.hp??0)+(x?.hpBonus??0)-(x?.damage??0));
 const maxes=p=>own(p).filter(r=>full(r.x)===MAX);
 const plan=(s,p,o)=>{
   const names=[o.active,...o.bench].filter(pokemon).map(full);
   const fieldPsychic=own(p).reduce((n,r)=>n+psych(r.x),0);
   const benchCount=Math.min(5,p.bench.filter(pokemon).length)+Math.min(5,o.bench.filter(pokemon).length);
   const estimate=x=>labAttack({active:full(x),psychic:psych(x),fieldPsychic,benchCount,hp:hp(o.active)});
   const readyBench=p.bench.findIndex(x=>full(x)===MAX&&estimate(x));
   const doorTarget=p.bench.map((x,i)=>({x,i})).filter(r=>pokemon(r.x)&&['Shadow Rider Calyrex V CRE',MAX,CLEF].includes(full(r.x))).sort((a,b)=>psych(a.x)-psych(b.x))[0]?.i??-1;
   const args={oppActive:full(o.active),oppDrago:names.some(n=>/^Regidrago V/.test(n)),ownActive:full(p.active),controlBoard:isControlBoard(names,electrike),targetTools:toolCards(o.active).length,attack:estimate(p.active),freeFloat:toolCards(p.active).some(c=>c.name==='Float Stone'),readyBench,retreatUnused:p.retreatedTurn!==s.turn,onlyThorns:names.every(n=>n.startsWith('Iron Thorns ex ')),ownMax:maxes(p).length,handPsychic:cards(p.hand).filter(c=>c.name==='Psychic Energy').length,doorTarget,deckCount:cards(p.deck).length,genesect:names.some(n=>n==='Genesect V FST'),heldLele:!!find(p,'Tapu Lele-GX'),oppHand:cards(o.hand).length,stadium:stadium(s)};
   return {kind:chooseLabPlan(args),...args};
 };
 let turn=-1,pending=null,failedLab=false,doors=new Set();
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'lab-'+why,...extra});return a;}}catch{}};
 const play=(s,p,n,why,t=board)=>{const c=find(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
 function resolve(s,p,q){
   if(pending?.kind==='alchemy'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     pending=null;
     const c=cards(q.cards).find(c=>c.name===LAB&&q.validate([c],s));
     if(c){audit.push({turn:s.turn,why:'lab-alchemy-selection',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
     failedLab=true;
     // Unrestricted search requires a valid fallback, not an empty selection.
     const fallback=['Psychic Energy','Guzma','Prime Catcher',"Lillie's Determination",'Iono'].map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean)??cards(q.cards).find(c=>q.validate([c],s));
     if(fallback){audit.push({turn:s.turn,why:'lab-alchemy-fallback',selected:fallback.fullName});return new ResolvePromptAction(q.id,[fallback]);}
   }
   if(pending?.kind==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
     const t=pending.target;pending=null;for(const c of cards(p.hand).filter(c=>c.name==='Psychic Energy')){
       const value=[{to:t,card:c}];if(q.validate(value,s)){audit.push({turn:s.turn,why:'lab-door-target',index:t.index});return new ResolvePromptAction(q.id,value);}
     }
   }
 }
 function root(s,p,o){
   if(s.turn<=1)return;
   const x=plan(s,p,o);if(!x.kind)return;
   if(x.kind==='wall-ko'&&!allowLabWallKO(stadium(s),electrike))return;
   if(stadium(s)===LAB){
     if(x.kind==='wall-ko')return emit(s,new AttackAction(id,x.attack),'wall-attack',{target:x.oppActive});
     if(x.kind==='block-exit'){
       const a=emit(s,new RetreatAction(id,x.readyBench),'block-retreat',{index:x.readyBench});if(a)return a;
     }
     if(x.kind==='thorns-door'){
       for(const rr of maxes(p)){
         const c=pokemon(rr.x);if(doors.has(c)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',c)===true)continue;
         doors.add(c);
         const a=emit(s,new UseAbilityAction(id,'Underworld Door',rr.t),'thorns-unlocked-door',{index:x.doorTarget});
         if(a){pending={kind:'door',target:target(SlotType.BENCH,x.doorTarget)};return a;}
       }
     }
     return;
   }
   if(p.stadiumPlayedTurn>=s.turn||p.cannotPlayStadiumCards)return;
   const a=play(s,p,LAB,x.kind);if(a)return a;
   // Spend Alchemy only for an immediate knockout or release, not a
   // speculative future ability lock. No hidden-deck availability queries.
   if(!['wall-ko','block-exit'].includes(x.kind)||failedLab||p.usedVSTAR||!deckIds.includes('Silent Lab PRC')||
       cards(p.deck).length<=2||[...cards(p.discard),...cards(p.lostzone)].some(c=>c.name===LAB))return;
   const hosts=own(p).filter(r=>(pokemon(r.x)?.tags??[]).some(t=>[CardTag.POKEMON_V,CardTag.POKEMON_VMAX,CardTag.POKEMON_VSTAR].includes(t)));
   for(const rr of hosts.filter(r=>toolCards(r.x).some(c=>c.name==='Forest Seal Stone'))){
     const a=emit(s,new UseAbilityAction(id,'Star Alchemy',rr.t),'alchemy',{reason:x.kind});if(a){pending={kind:'alchemy'};return a;}
   }
   for(const rr of hosts.filter(r=>!toolCards(r.x).length)){
     const a=play(s,p,'Forest Seal Stone','alchemy-tool',rr.t);if(a)return a;
   }
 }
 // Keep the new Stadium out of generic, matchup-blind stadium deployment.
 for(const tactic of ai.tactics??[]){
   const old=tactic.useTactic?.bind(tactic);if(!old)continue;
   tactic.useTactic=function(s,p){const a=old(s,p);if(p.id===id&&a?.constructor.name==='PlayCardAction'&&p.hand.cards[a.handIndex]?.name===LAB)return undefined;return a;};
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
   if(turn!==s.turn){turn=s.turn;pending=null;doors=new Set();}
   if(pending?.kind==='alchemy')failedLab=true;
   pending=null;
   return root(s,p,o)||original(s);
 };
 return audit;
}
module.exports={labAttack,chooseLabPlan,installLabPilot};
