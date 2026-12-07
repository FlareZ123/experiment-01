'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const MOON='Lunala Prism Star UPR',V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',CLEF="Lillie's Clefairy ex";
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,full=x=>pk(x)?.fullName;
const rows=p=>[{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>pk(r.x));
const basic=c=>['Psychic Energy','Basic Psychic Energy'].includes(c?.name);
const energy=x=>cards(x?.energies).filter(basic).length;
const core=x=>[V,MAX,CLEF].includes(name(x));
function allocation(targets,n){
 if(!targets.length||n<1)return [];
 // Exact integer allocations, maximizing funded attackers before surplus.
 // One spare on a V/VMAX also increases next-turn Underworld Door flexibility.
 let best=null,score=-Infinity;
 function rec(i,left,counts){
  if(i===targets.length){
   if(left!==0)return;
   let v=0;
   targets.forEach((t,j)=>{
    const value=e=>(e>=t.cost?8:0)+(e>=t.cost-1?3:0)+Math.min(e,t.cost)+0.01*Math.min(e,5);
    v+=(value(t.energy+counts[j])-value(t.energy))*t.weight+0.001*Number(counts[j]>0);
   });
   if(v>score){score=v;best=counts.slice()}return;
  }
  for(let k=0;k<=left;k++){counts.push(k);rec(i+1,left-k,counts);counts.pop();}
 }
 rec(0,n,[]);
 return best?best.flatMap((k,i)=>Array(k).fill(targets[i].i)):[];
}
function routeWorth({opponentCount,fuel,compressor,underfunded,ready,activeMoon,canFund,canPivot,canFind,turn}){
 return turn>=2&&turn<=6&&opponentCount>=2&&underfunded>=1&&!ready&&canFund&&(activeMoon||(canPivot&&canFind))&&(fuel>=2||compressor);
}
function installMoonPilot(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage,CardType}=native('game/store/card/card-types');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const cost=(s,x)=>Math.max(1,(name(x)===CLEF?2:3)-(st(s)==='Dimension Valley'?1:0)+(st(s).startsWith('Wondrous Labyrinth')?1:0));
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const target=i=>({player:PlayerType.BOTTOM_PLAYER,slot:i===-1?SlotType.ACTIVE:SlotType.BENCH,index:Math.max(0,i)});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const ok=(q,a,s)=>{try{return q.validate(a,s)}catch{return false}};
 let turn=-1,tried=new Set(),pending=null;
 const log=(s,why,extra={})=>audit.push({turn:s.turn,why,...extra});
 function emit(s,a,why,extra={}){
  if(tried.has(why)||!valid(s,a))return;tried.add(why);log(s,why,extra);return a;
 }
 function play(s,p,c,t,why,extra={}){
  if(c)return emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,extra);
 }
 function free(s,p,o){
  return p.retreatedTurn!==s.turn&&cards(p.active.energies).length===0&&(
    (pk(p.active)?.retreat?.length??99)===0||
    (st(s)!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name==='Float Stone')&&!toolCards(o.active).some(c=>c.name==='Tool Jammer'))||
    (pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(st(s))&&rows(p).some(r=>name(r.x)==='Latias ex')&&!rows(o).some(r=>['Iron Thorns ex','Garbodor','Alolan Muk','Galarian Weezing','Klefki','Wobbuffet'].includes(name(r.x)))));
 }
 function choose(s,p,o,q){
  if(pending==='moon-search'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   pending=null;const c=cards(q.cards).find(c=>c.fullName===MOON);
   if(c&&ok(q,[c],s)){log(s,'moon-found');return new ResolvePromptAction(q.id,[c]);}
   if(ok(q,[],s))return new ResolvePromptAction(q.id,[]);
  }
  if(pending==='compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   pending=null;const n=Math.min(3,Math.max(0,rows(o).length-cards(p.discard).filter(basic).length));
   const pool=cards(q.cards).filter(basic);
   for(let k=Math.min(n,pool.length);k>=0;k--){const a=pool.slice(0,k);if(ok(q,a,s)){log(s,'moon-compressed',{count:k});return new ResolvePromptAction(q.id,a);}}
  }
  if(full(p.active)===MOON&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
   const pool=cards(q.cardList).filter(basic);
   const n=Math.min(pool.length,q.options.max);
   const dragon=pk(o.active)?.cardType?.includes(CardType.DRAGON);
   const ts=rows(p).filter(r=>core(r.x)).map(r=>({i:r.i,energy:energy(r.x),cost:cost(s,r.x),weight:name(r.x)===CLEF?(dragon?1.35:0.95):name(r.x)===MAX?1.2:1}));
   if(!ts.length)ts.push({i:-1,energy:energy(p.active),cost:4,weight:1});
   const alloc=allocation(ts,n);
   const choice=alloc.map((i,k)=>({card:pool[k],to:target(i)}));
   if(choice.length===n&&ok(q,choice,s)){log(s,'moon-allocation',{count:n,distinct:new Set(alloc).size});return new ResolvePromptAction(q.id,choice);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const a=old(s),kind=a?.constructor?.name,end=['AttackAction','PassTurnAction','RetreatAction'].includes(kind);
  const activeMoon=full(p.active)===MOON,mi=p.bench.findIndex(x=>full(x)===MOON);
  const h=cards(p.hand),fuel=cards(p.discard).filter(basic).length,heldEnergy=h.find(basic),bc=hand(p,'Battle Compressor');
  const heldMoon=hand(p,MOON),fog=hand(p,'Fog Crystal'),item=!p.cannotPlayItemCards,canPivot=free(s,p,o);
  const targets=rows(p).filter(r=>core(r.x)),ready=targets.some(r=>[MAX,CLEF].includes(name(r.x))&&energy(r.x)>=cost(s,r.x));
  const need=targets.filter(r=>energy(r.x)<cost(s,r.x)).length;
  const canFund=activeMoon?energy(p.active)>0||manual(s,p)&&!!heldEnergy:mi>=0&&energy(p.bench[mi])>0||manual(s,p)&&!!heldEnergy;
  const open=p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
  const heldOrFind=mi>=0||open>=0&&(!!heldMoon||item&&!!fog);
  const c=routeWorth({opponentCount:rows(o).length,fuel,compressor:item&&!!bc&&cards(p.deck).length>=15,underfunded:need,ready,activeMoon,canFund,canPivot,canFind:heldOrFind,turn:s.turn});
  if(!c)return a;
  const manualProposed=kind==='PlayCardAction'&&basic(h[a.handIndex]);
  // A low-value attack or pass is a real opportunity; don't interrupt other setup.
  const weak=end&&(kind!=='AttackAction'||['Shadow Mist','Get Lost','Full Moon Star'].includes(a?.name));
  if(activeMoon){
   if(energy(p.active)===0&&manual(s,p)&&heldEnergy&&(manualProposed||end)){const x=play(s,p,heldEnergy,target(-1),'moon-fund');if(x)return x;}
   if((end||manualProposed)&&fuel<Math.min(3,rows(o).length)&&item&&bc&&cards(p.deck).length>=15){const x=play(s,p,bc,board,'moon-compressor');if(x){pending='compress';return x}}
   if(end&&fuel>=2&&energy(p.active)>0){const x=emit(s,new AttackAction(id,'Full Moon Star'),'moon-attack',{fuel,opponentCount:rows(o).length});if(x)return x;}
  }else if(weak||manualProposed){
   if(mi>=0){const x=emit(s,new RetreatAction(id,mi),'moon-pivot');if(x)return x;}
   if(open>=0&&heldMoon){const x=play(s,p,heldMoon,target(open),'moon-bench');if(x)return x;}
   if(weak&&item&&open>=0&&fog){const x=play(s,p,fog,board,'moon-search');if(x){pending='moon-search';return x;}}
  }
  return a;
 };
 return audit;
}
module.exports={allocation,routeWorth,installMoonPilot};
