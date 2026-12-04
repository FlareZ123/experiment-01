'use strict';
// A single FSS must reach a Pokémon V, and a gust/pivot must not strand
// the only attacker. No private-zone reads except native owner search.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const FSS='Forest Seal Stone';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function eligibleSealHost(name,toolCount,usedVstar){return [V,MAX].includes(name)&&toolCount===0&&!usedVstar;}
function sealGoal({turn,hasV,hasMax,heldMax,heldEnergy,benchCount,knownMax,knownEnergy,totalEnergy,lock,usedVstar}){
 if(turn>8||lock||usedVstar)return null;
 if(hasV&&!hasMax&&!heldMax&&knownMax<4)return MAX;
 if(hasMax&&benchCount>0&&!heldEnergy&&knownEnergy<totalEnergy)return 'Psychic Energy';
 return null;
}
// Do not force evolution when the one-use search competes with the missing fuel/draw.
function guardedSealGoal(s){
 const g=sealGoal(s);
 if(g===MAX&&(!s.heldEnergy||!s.benchCount||s.heldDraw))return null;
 if(g==='Psychic Energy'&&s.heldDraw)return null;
 return g;
}
function readyAttack({name,energy,stadium,ownEnergyCount,benchCount}){
 const mod=stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0;
 if(name===V)return energy>=1;
 if(name===MAX)return energy>=Math.max(1,3+mod)&&ownEnergyCount>=3;
 if(name===CLEF)return energy>=Math.max(1,2+mod)&&benchCount>=2;
 if(name==='Mimikyu PAL'||name==='Wobbuffet PHF'||name==='Tapu Lele-GX GRI')return energy>=Math.max(1,2+mod);
 if(name==='Latias ex SSP')return energy>=Math.max(2,3+mod);
 return false;
}
function reservePrime({turn,dragonReady,readyCount,hasUnpoweredWall,activeReady,activeThreatened}){
 return turn>=3&&dragonReady&&!readyCount&&!activeReady&&!hasUnpoweredWall&&activeThreatened;
}
function installResourceReservation(ai,seat,{seal=false,prime=false,sealHost=seal,goalMode=seal?'legacy':'off',energyCopies=12}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const rows=p=>[p.active,...p.bench].filter(pk);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,t,why)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const lock=(s,p,o)=>['Path to the Peak','Silent Lab','Jamming Tower'].includes(st(s))||p.stadiumAndToolHaveNoEffectTurnsRemaining>0||
   ['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||
   rows(o).some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 const goal=(s,p,o)=>(goalMode==='guarded'?guardedSealGoal:sealGoal)({heldDraw:['Lillie\'s Determination','Iono'].some(n=>!!hand(p,n)),turn:s.turn,hasV:rows(p).some(x=>full(x)===V),hasMax:rows(p).some(x=>full(x)===MAX),heldMax:!!hand(p,MAX),heldEnergy:!!hand(p,'Psychic Energy'),benchCount:p.bench.filter(pk).length,knownMax:rows(p).filter(x=>full(x)===MAX).length+[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===MAX).length,knownEnergy:rows(p).reduce((a,x)=>a+energy(x),0)+[...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length,totalEnergy:energyCopies,lock:lock(s,p,o),usedVstar:p.usedVSTAR});
 const ready=(s,p,o,x)=>readyAttack({name:full(x),energy:energy(x),stadium:st(s),ownEnergyCount:rows(p).reduce((a,x)=>a+energy(x),0),benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length});
 const dragonReady=(s,o)=>rows(o).some(x=>pk(x)?.name==='Regidrago VSTAR'&&apexMissing(cards(x.energies).map(c=>c.name),st(s)==='Temple of Sinnoh')===0);
 const bypass=o=>cards(o.discard).some(c=>c.attacks?.some(a=>['Shred','Phantom Dive','Trifrost'].includes(a.name)));
 const veto=(s,p,o)=>reservePrime({turn:s.turn,dragonReady:dragonReady(s,o),readyCount:p.bench.filter(x=>pk(x)&&ready(s,p,o,x)).length,hasUnpoweredWall:!bypass(o)&&p.bench.some(x=>full(x)==='Mimikyu PAL'),activeReady:ready(s,p,o,p.active),activeThreatened:[MAX,V,CLEF,'Latias ex SSP','Tapu Lele-GX GRI'].includes(full(p.active))});
 let turn=-1,pending=null,failed=false;
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args),o=s.players.find(x=>x.id!==p?.id);
   if(p?.id!==id||!o||a?.constructor.name!=='PlayCardAction')return a;
   const name=cards(p.hand)[a.handIndex]?.name;
   if(sealHost&&name===FSS){
    const x=a.target?.slot===SlotType.ACTIVE?p.active:p.bench[a.target?.index];
    if(!eligibleSealHost(full(x),x?toolCards(x).length:0,p.usedVSTAR)){
     for(const r of loc(p).filter(r=>eligibleSealHost(full(r.x),toolCards(r.x).length,p.usedVSTAR))){
      const b=new PlayCardAction(id,a.handIndex,r.t);if(valid(s,b)){audit.push({turn:s.turn,why:'seal-host-redirect',from:full(x),to:full(r.x)});return b;}
     }
     audit.push({turn:s.turn,why:'seal-host-reserve',from:full(x)});return;
    }
   }
   if(prime&&name==='Prime Catcher'&&veto(s,p,o)){audit.push({turn:s.turn,why:'prime-zero-payoff-reserve'});return;}
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const n=pending;pending=null;const c=cards(q.cards).find(c=>(c.fullName===n||c.name===n)&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'seal-goal-search',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    failed=true;
    // Star Alchemy mandatory one card; if wanted unavailable delegate native.
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=false;}
  if(pending){pending=null;failed=true;}
  if(goalMode!=='off'&&!failed){
   const n=goal(s,p,o);
   if(n){
    for(const r of loc(p).filter(r=>[V,MAX].includes(full(r.x))&&toolCards(r.x).some(c=>c.name===FSS))){
     const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'seal-goal-use',{wanted:n,host:full(r.x)});if(a){pending=n;return a;}
    }
    for(const r of loc(p).filter(r=>eligibleSealHost(full(r.x),toolCards(r.x).length,p.usedVSTAR))){
     const a=play(s,p,FSS,r.t,'seal-goal-host');if(a)return a;
    }
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={eligibleSealHost,sealGoal,guardedSealGoal,readyAttack,reservePrime,installResourceReservation};
