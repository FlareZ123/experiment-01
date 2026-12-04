'use strict';
// Direct evolution item, only actual actor-owned V and authorized native
// prompts. No hidden deck inspection, no rank/seed or opponent hand.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function planEvolutionItem({turn,held,hasV,hasMax,knownMax,eligibleV,ending,activeLock=false}){
 if(!hasV||activeLock)return null;
 if(held.includes('Evosoda')&&turn>=3&&eligibleV&&knownMax<4&&!held.includes(MAX)&&(!hasMax||turn<=6))return 'Evosoda';
 if(held.includes('Boost Shake')&&turn<=2&&ending&&!hasMax&&knownMax<4)return 'Boost Shake';
 return null;
}
function chooseEvolutionCard(authorized,validate){
 const c=authorized.find(x=>x.fullName===MAX&&validate([x]));
 return c?[c]:validate([])?[]:null;
}
function chooseHost(rows,validate){
 return rows.filter(r=>full(r.x)===V&&validate([r.x])).sort((a,b)=>nP(b.x)-nP(a.x)||Number(b.active)-Number(a.active))[0]?.x??null;
}
function installEvolutionItems(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=p=>[{x:p.active,active:true},...p.bench.map(x=>({x,active:false}))].filter(r=>pk(r.x));
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const itemNames=new Set(['Boost Shake','Evosoda']);
 // Suppress opportunistic generic use: Boost Shake is turn-ending.
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&itemNames.has(cards(p.hand)[a.handIndex]?.name))return undefined;
   return a;
  };
 }
 let pending=null,turn=-1,failed=new Set();
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=chooseEvolutionCard(cards(q.cards),xs=>q.validate(xs,s));
    if(c){audit.push({turn:s.turn,why:'evolution-item-search',item:pending,selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if(pending&&q instanceof ChoosePokemonPrompt){
    const x=chooseHost(loc(p),xs=>q.validate(xs,s));
    if(x){audit.push({turn:s.turn,why:'evolution-item-host',item:pending,host:full(x),active:x===p.active,energy:nP(x)});return new ResolvePromptAction(q.id,[x]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;failed=new Set();pending=null;}
  if(pending)pending=null;
  const rows=loc(p),hh=cards(p.hand),knownMax=rows.filter(r=>full(r.x)===MAX).length+[...hh,...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===MAX).length;
  const activeLock=['Path to the Peak','Silent Lab','Wondrous Labyrinth Prism Star'].includes(st(s))||
   ['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||
   loc(o).some(r=>pk(r.x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(r.x).length>0));
  const hasV=rows.some(r=>full(r.x)===V),hasMax=rows.some(r=>full(r.x)===MAX);
  const proposal=ending=>planEvolutionItem({turn:s.turn,held:hh.filter(c=>!failed.has(c.name)).flatMap(c=>[c.name,c.fullName]),hasV,hasMax,knownMax,eligibleV:hasV,ending,activeLock});
  const play=n=>{
   if(!n||p.cannotPlayItemCards)return null;
   const i=hh.findIndex(c=>c.name===n),a=new PlayCardAction(id,i,board);
   if(i>=0&&valid(s,a)){pending=n;failed.add(n);audit.push({turn:s.turn,why:'evolution-item-play',item:n});return a;}
   failed.add(n);return null;
  };
  // Evosoda can accelerate before draw/attachment. Native validation
  // decides whether an evolution-eligible V actually exists this turn.
  const early=proposal(false);if(early){const a=play(early);if(a)return a;}
  const a=old(s);
  if(a?.constructor.name==='PassTurnAction'){const n=proposal(true);if(n){const b=play(n);if(b)return b;}}
  return a;
 };
 return audit;
}
module.exports={planEvolutionItem,chooseEvolutionCard,chooseHost,installEvolutionItems};
