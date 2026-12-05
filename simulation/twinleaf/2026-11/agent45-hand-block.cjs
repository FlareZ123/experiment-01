'use strict';
// Actor-public Hand Block deployment. No rank, seed or opponent hidden cards.
const path=require('node:path');
const B='Binacle LOR',E='Barbaracle FCO',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const STADIUMS=['Temple of Sinnoh','Brooklet Hill','Dimension Valley','Silent Lab'];
const BASIC=/^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
const THREAT=/^(Regidrago V(STAR)?|Iron Thorns ex|Genesect V|Mew V(MAX)?|Raging Bolt ex)$/;
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function threat(names,energy){return names.some(n=>THREAT.test(n))||energy.some(n=>!BASIC.test(n));}
function deployment({enemy,energy,turn,barb,bin,core,max,free,heldBin,heldBarb,heldShake,stadiumOwn,heldStadium,blocked}){
 if(!threat(enemy,energy)||blocked)return null;
 if(barb)return !stadiumOwn&&heldStadium?'stadium':null;
 if(turn>6||!core)return null;
 if(bin)return heldBarb?'evolve':heldShake&&(stadiumOwn||heldStadium)?'shake':null;
 if(free<(max?1:2))return null;
 return heldBin?'bench':(heldShake||heldBarb)&&(stadiumOwn||heldStadium)?'search':null;
}
function installHandBlock(ai,seat){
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
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const st=s=>StateUtils.getStadiumCard(s);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const ownStadium=(s,p)=>!!st(s)&&cards(p.stadium).includes(st(s));
 const has=(p,n)=>cards(p.hand).some(c=>c.fullName===n||c.name===n);
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===n).length;
 let turn=-1,pending=null,tried=new Set();
 // Let the generic policy handle other actions, but never let it end a turn
 // early with this package's Boost Shake.
 for(const t of ai.tactics??[]){
  if(typeof t.useTactic!=='function')continue;
  const use=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Boost Shake')return;
   return a;
  };
 }
 function view(s,p,o){
  const enemy=rows(o),own=rows(p);
  const energy=enemy.flatMap(x=>cards(x.energies)).map(c=>c.name);
  const names=enemy.map(x=>pk(x).name);
  const occupied=p.bench.filter(pk).length;
  return {enemy:names,energy,turn:s.turn,barb:own.some(x=>full(x)===E),bin:own.some(x=>full(x)===B),core:own.some(x=>[V,MAX].includes(full(x))),max:own.some(x=>full(x)===MAX),free:Math.max(0,(st(s)?.name==='Sky Field'?8:5)-occupied),heldBin:has(p,B),heldBarb:has(p,E),heldShake:has(p,'Boost Shake')&&known(p,E)<2,stadiumOwn:ownStadium(s,p),heldStadium:STADIUMS.some(n=>has(p,n)&&st(s)?.name!==n),blocked:['Galarian Weezing','Wobbuffet','Klefki'].includes(pk(o.active)?.name)||enemy.some(x=>pk(x)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(x).length>0)};
 }
 function play(s,p,n,t,why,kind){
  const i=cards(p.hand).findIndex(c=>c.fullName===n||c.name===n);
  if(i<0)return null;const key=n+':'+JSON.stringify(t);if(tried.has(key))return null;
  const a=new PlayCardAction(id,i,t);
  if(!valid(s,a)){tried.add(key);return null;}
  tried.add(key);pending=kind??null;audit.push({turn:s.turn,why,card:cards(p.hand)[i].fullName,target:t});return a;
 }
 function stadium(s,p,x){
  if(x.stadiumOwn||!x.heldStadium||p.stadiumPlayedTurn>=s.turn||p.cannotPlayStadiumCards)return null;
  // Temple also disables already attached Double Dragon Energy; otherwise
  // Brooklet provides a direct Basic search and ownership for Hand Block.
  const order=x.energy.includes('Double Dragon Energy')?STADIUMS:['Brooklet Hill','Temple of Sinnoh','Dimension Valley','Silent Lab'];
  for(const n of order)if(st(s)?.name!==n){const a=play(s,p,n,board,'own-stadium');if(a)return a;}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   const validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const desired=pending==='shake'?E:B;
    const c=cards(q.cards).find(x=>x.fullName===desired&&validate([x]));
    if(c){audit.push({turn:s.turn,why:'search-choice',kind:pending,card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    // Avoid steering to an unrelated evolution when the chosen lock card is prized.
    if(validate([]))return new ResolvePromptAction(q.id,[]);
   }
   if(pending==='shake'&&q instanceof ChoosePokemonPrompt){
    const target=rows(p).find(x=>full(x)===B&&validate([x]));
    if(target){audit.push({turn:s.turn,why:'shake-host',host:B});return new ResolvePromptAction(q.id,[target]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}
  pending=null;
  const x=view(s,p,o),plan=deployment(x);
  const slots=[{x:p.active,t:loc(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:loc(SlotType.BENCH,i)}))];
  if(plan==='evolve')for(const r of slots.filter(r=>full(r.x)===B&&r.x.pokemonPlayedTurn<s.turn)){
   const a=play(s,p,E,r.t,'natural-evolve');if(a)return a;
  }
  if(plan==='stadium'||(plan==='shake'&&!x.stadiumOwn)){
   const a=stadium(s,p,x);if(a)return a;
  }
  if(plan==='bench'){
   const i=p.bench.findIndex((r,i)=>i<(st(s)?.name==='Sky Field'?8:5)&&!pk(r)&&!cards(r).length);
   if(i>=0){const a=play(s,p,B,loc(SlotType.BENCH,i),'deploy-basic');if(a)return a;}
  }
  if(plan==='search'&&!p.cannotPlayItemCards&&known(p,B)<2){
   const a=play(s,p,'Nest Ball',board,'find-basic','nest');if(a)return a;
  }
  const a=old(s);
  if(a?.constructor.name==='PassTurnAction'&&plan==='shake'&&x.stadiumOwn&&!p.cannotPlayItemCards&&s.turn<=4){
   const b=play(s,p,'Boost Shake',board,'end-turn-shake','shake');if(b)return b;
  }
  return a;
 };
 return audit;
}
module.exports={deployment,threat,installHandBlock};
