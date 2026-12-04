'use strict';
// Immediate prize conversion on publicly recognizable ordinary Psychic mirrors.
// A separate seal-placement guard is usable across matchups. No root deck/prize
// identity inspection; only actual authorized ChooseCardsPrompt may see deck.
const path=require('node:path');
const MAX='Shadow Rider Calyrex VMAX CRE',V='Shadow Rider Calyrex V CRE';
const FSS='Forest Seal Stone',BOSS="Boss's Orders";
const value=new Map([
 [V,2],[MAX,3],["Lillie's Clefairy ex JTG",2],['Trevenant & Dusknoir-GX SMP',3],
 ['Tapu Lele-GX GRI',2],['Latias ex SSP',2],['Girafarig LOT',1],['Marshadow UNB',1],
 ['Radiant Eternatus CRZ',1],['Wobbuffet PHF',1],['Mimikyu GRI',1],['Dialga-GX UPR',2]
]);
const safeStadium=new Set(['','Sky Field','Dimension Valley','Temple of Sinnoh','Silent Lab','Path to the Peak']);
const safeTool=new Set(['Float Stone','Forest Seal Stone','Stealthy Hood','Air Balloon']);
const sealHost=name=>name===V||name===MAX;
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function targetScore({name,hp,damage,tools=[],totalPsychic,energy=0,stadium=''}) {
 const prizes=value.get(name);
 if(!prizes||!safeStadium.has(stadium)||tools.some(t=>!safeTool.has(t))||!(hp>damage))return null;
 // All targets use conservative -30, including those without Psychic resistance.
 // The actor's Max Geist cannot hurt Safeguard Mimikyu; it is deliberately absent.
 const lower=10+30*totalPsychic-30;
 return lower>=hp-damage?{prizes,lower,energy,remaining:hp-damage}:null;
}
function choosePrizePlan({left,active,bench,activeEnergy}) {
 if(!Number.isInteger(left)||left<1||left>6)return null;
 if(active&&active.prizes>=left)return {kind:'direct-terminal',target:active};
 const sorted=bench.filter(Boolean).sort((a,b)=>b.prizes-a.prizes||b.energy-a.energy||a.index-b.index);
 const terminal=sorted.find(t=>t.prizes>=left);
 if(terminal)return {kind:'gust-terminal',target:terminal};
 // A low-energy, one-prize active is a poor use of a funded Max Geist
 // if a known ordinary multi-prize bench target is already in reach.
 const improvement=sorted.find(t=>active&&left<=4&&activeEnergy<=1&&active.prizes===1&&t.prizes>=2);
 if(improvement)return {kind:'gust-increment',target:improvement};
 // No larger prize target is presently reachable. Do not spend a two-sided
 // gust just to return to the same attacker and take a weaker/equal prize.
 if(active&&active.prizes>=2&&sorted.every(t=>t.prizes<=active.prizes))
  return {kind:'preserve-gust',target:active};
 return null;
}
function installPrizeClosure(ai,seat,{seal=false,closure=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const attack=()=>new AttackAction(id,'Max Geist');
 const plainMirror=o=>rows(o).every(x=>value.has(full(x))||full(x)==='Mimikyu PAL');
 const total=p=>rows(p).reduce((a,r)=>a+nP(r),0);
 const score=(s,p,x)=>targetScore({name:full(x),hp:pk(x)?.hp??0,damage:x.damage??0,tools:toolCards(x).map(c=>c.name),totalPsychic:total(p),energy:cards(x.energies).length,stadium:st(s)});
 const getPlan=(s,p,o)=>{
  if(!plainMirror(o)||full(p.active)!==MAX||!valid(s,attack())||toolCards(p.active).some(c=>!safeTool.has(c.name)))return null;
  const active=score(s,p,o.active);
  const bench=o.bench.map((x,index)=>{const r=score(s,p,x);return r?{...r,index,name:full(x)}:null;});
  return choosePrizePlan({left:p.getPrizeLeft?.()??99,active,bench,activeEnergy:cards(o.active.energies).length});
 };
 let turn=-1,pending=null,failedSeal=false;
 // Do not block a viable mobility tool in order to attach the seal. If a
 // legal bench V is available, redirect the actual FSS proposal there.
 if(seal)for(const tactic of ai.tactics??[]){
  if(tactic.constructor.name!=='AttachToolTactic')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p){
   const a=use(s,p);if(!a||cards(p.hand)[a.handIndex]?.name!==FSS)return a;
   const dest=a.target?.slot===SlotType.ACTIVE?p.active:p.bench[a.target?.index];
   if(!p.usedVSTAR&&sealHost(full(dest)))return a;
   if(!p.usedVSTAR)for(const r of loc(p).filter(r=>sealHost(full(r.x))&&!toolCards(r.x).length&&r.x!==p.active)){
    const b=new PlayCardAction(p.id,a.handIndex,r.t);
    if(valid(s,b)){audit.push({turn:s.turn,why:'seal-host-redirect',from:full(dest),to:full(r.x)});return b;}
   }
   audit.push({turn:s.turn,why:'seal-host-veto',from:full(dest)});return;
  };
 }
 function resolve(s,p,o,q){
  if(pending?.kind==='boss'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)){
   const t=pending.target,x=o.bench[t.index];const r=score(s,p,x);
   if(full(x)===t.name&&r&&r.prizes>=t.prizes&&q.validate([x],s)){
    pending=null;audit.push({turn:s.turn,why:'closure-gust-target',name:t.name,index:t.index,prizes:t.prizes});return new ResolvePromptAction(q.id,[x]);
   }
  }
  if(pending?.kind==='vs'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   pending=null;const c=cards(q.cards).find(c=>c.name===BOSS&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'closure-vs-boss'});return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending?.kind==='seal'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const wanted=pending.wanted;pending=null;
   const c=cards(q.cards).find(c=>c.name===wanted&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'closure-seal-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   failedSeal=true; // unrestricted search: let native base choose a real card.
  }
 }
 function root(s,p,o,plan){
  if(plan.kind==='direct-terminal')return emit(s,attack(),'closure-direct-terminal',{prizes:plan.target.prizes,damageLower:plan.target.lower});
  if(!['gust-terminal','gust-increment'].includes(plan.kind)||!support(s,p))return;
  const b=play(s,p,BOSS,'closure-boss');if(b){pending={kind:'boss',target:plan.target};return b;}
  if(plan.kind!=='gust-terminal')return;
  const discarded=cards(p.discard).some(c=>c.name===BOSS);
  if(discarded&&!p.cannotPlayItemCards){
   const a=play(s,p,'VS Seeker','closure-vs-seeker');if(a){pending={kind:'vs'};return a;}
  }
  if(failedSeal||p.usedVSTAR||p.stadiumAndToolHaveNoEffectTurnsRemaining>0||st(s)==='Jamming Tower'||discarded&&p.cannotPlayItemCards)return;
  // Do not spend seal when Boss is known publicly lost or when both Boss
  // and its only VS Seeker are unavailable in visible zones.
  if(cards(p.lostzone).some(c=>c.name===BOSS))return;
  if(discarded&&(cards(p.discard).some(c=>c.name==='VS Seeker')||cards(p.lostzone).some(c=>c.name==='VS Seeker')))return;
  for(const r of loc(p).filter(r=>sealHost(full(r.x))&&toolCards(r.x).some(c=>c.name===FSS))){
   const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'closure-star-alchemy',{wanted:discarded?'VS Seeker':BOSS});if(a){pending={kind:'seal',wanted:discarded?'VS Seeker':BOSS};return a;}
  }
  for(const r of loc(p).filter(r=>sealHost(full(r.x))&&!toolCards(r.x).length).sort((a,b)=>Number(a.x===p.active)-Number(b.x===p.active))){
   const a=play(s,p,FSS,'closure-seal-host',r.t);if(a)return a;
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failedSeal=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){if(pending.kind==='seal')failedSeal=true;pending=null;}
  const plan=closure&&getPlan(s,p,o);
  if(plan){const a=root(s,p,o,plan);if(a)return a;}
  const a=old(s);
  if(plan?.kind==='preserve-gust'&&a?.constructor.name==='PlayCardAction'&&['Prime Catcher','Guzma',BOSS].includes(cards(p.hand)[a.handIndex]?.name)){
   const b=emit(s,attack(),'closure-preserve-gust',{avoided:cards(p.hand)[a.handIndex]?.name,prizes:plan.target.prizes});if(b)return b;
  }
  return a;
 };
 return audit;
}
module.exports={targetScore,choosePrizePlan,sealHost,installPrizeClosure};
