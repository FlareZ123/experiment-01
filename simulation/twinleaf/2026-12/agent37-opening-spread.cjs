'use strict';
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const TEC={mew:['Shining Mew SLG','Legendary Guidance'],cresselia:['Cresselia CRE','Crescent Glow'],voltorb:['Hisuian Voltorb ASR 2','Cheerful Charge']};
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const core=x=>[V,MAX,CLEF].includes(full(x)),energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function planAllocation(targets,max,mode){
 const n=targets.length;if(!n||max<=0)return [];
 let best=null,score=-Infinity;
 function rec(i,x,left){
  if(i===n){
   const used=x.reduce((s,k)=>s+k,0);if(used!==max)return;
   if(mode==='cresselia'&&x.filter(k=>k>0).length!==1)return;
   let val=0;
   for(let j=0;j<n;j++){const t=targets[j],k=x[j],e=t.energy+k,c=t.cost;
    const value=z=>6*Number(z>=c)+3*Number(z>=c-1)+Math.min(z,c)+Number(z>0);
    val+=(value(e)-value(t.energy))*(t.weight??1)+0.01*Number(k>0);
   }
   if(val>score){score=val;best=x.slice()}return;
  }
  for(let k=0;k<=Math.min(left,mode==='voltorb'?1:max);k++){x.push(k);rec(i+1,x,left-k);x.pop()}
 }
 rec(0,[],mode==='voltorb'?Math.min(max,n):max);
 if(!best&&mode==='voltorb'&&max>n)return planAllocation(targets,n,mode);
 return best?best.flatMap((k,i)=>Array(k).fill(targets[i].index)):[];
}
function installSpread(ai,seat,mode,guard='v1'){
 const strict=guard==='v2';
 const [tech,attack]=TEC[mode],{PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action'),{AttackAction,RetreatAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt'),{AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt'),{GamePhase}=native('game/store/state/state'),{GameMessage}=native('game/game-message'),{Stage}=native('game/store/card/card-types'),{StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'',target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active=target(SlotType.ACTIVE),bench=i=>target(SlotType.BENCH,i);
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n),rows=p=>[p.active,...p.bench].filter(pk);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const free=(s,p,o)=>!p.active?.specialConditions?.length&&p.retreatedTurn!==s.turn&&((pk(p.active)?.retreat?.length??99)===0||(st(s)!=='Jamming Tower'&&cards(p.active.tools).some(c=>c.name==='Float Stone')&&!cards(o.active.tools).some(c=>c.name==='Tool Jammer'))||(pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Galarian Weezing','Wobbuffet','Klefki','Iron Thorns ex'].includes(pk(o.active)?.name)&&rows(p).some(x=>full(x)==='Latias ex SSP')));
 const window=s=>strict||mode==='voltorb'?s.turn===2:s.turn===2||s.turn===3;
 const pureThorns=o=>rows(o).length>0&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 let pending=null,turn=-1,tried=new Set();
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a};
 const play=(s,p,n,t,why)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why)};
 const targets=(s,p)=>p.bench.map((x,index)=>({x,index})).filter(({x})=>core(x)).map(({x,index})=>({index,energy:energy(x),cost:full(x)===CLEF?Math.max(1,2-(st(s)==='Dimension Valley'?1:0)):Math.max(2,3-(st(s)==='Dimension Valley'?1:0)),weight:full(x)===CLEF?1.05:1}));
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof AttachEnergyPrompt&&q.cardList===p.deck&&full(p.active)===tech&&s.phase!==GamePhase.SETUP&&(!strict||window(s)&&targets(s,p).length>=2)){
    const ts=targets(s,p),es=cards(q.cardList).filter(c=>c.name==='Psychic Energy');
    const max=Math.min(es.length,q.options.max??2,mode==='voltorb'?ts.length:Infinity);
    const alloc=planAllocation(ts,max,strict&&mode==='mew'?'voltorb':mode),choice=alloc.map((index,i)=>({card:es[i],to:bench(index)}));
    if(choice.length&&q.validate(choice,s)){audit.push({turn:s.turn,why:'accel-prompt',count:choice.length,distinct:new Set(alloc).size});return new ResolvePromptAction(q.id,choice)}
   }
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=cards(q.cards).find(c=>c.fullName===tech);pending=null;
    try{if(c&&q.validate([c],s)){audit.push({turn:s.turn,why:'select-accelerator'});return new ResolvePromptAction(q.id,[c])}}catch{}
   }
   if(mode==='mew'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
    const h=cards(q.cards),t=h.find(c=>c.fullName===tech),cs=h.filter(c=>[V,CLEF].includes(c.fullName));
    if(t&&cs.length>=(strict?2:1)&&hand(p,'Psychic Energy'))for(const chosen of [[t,...cs.slice(0,3)],[t,cs[0]]])try{if(q.validate(chosen,s)){audit.push({turn:s.turn,why:'setup-free-retreat-mew'});return new ResolvePromptAction(q.id,chosen)}}catch{}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null}
  const a=old(s);if(!window(s)||pureThorns(o))return a;
  const kind=a?.constructor.name,end=['AttackAction','PassTurnAction'].includes(kind),ts=targets(s,p),isTech=full(p.active)===tech;
  const enough=ts.length>=(strict||mode==='voltorb'?2:1),heldEnergy=!!hand(p,'Psychic Energy'),need=mode!=='voltorb'&&energy(p.active)===0;
  if(isTech&&enough){
   // For zero-cost Voltorb preserve the manual attachment for a future attacker.
   const genericAttach=kind==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Psychic Energy';
   if(mode==='voltorb'&&manual(s,p)&&heldEnergy&&(genericAttach||end)){
    const pick=ts.slice().sort((x,y)=>(x.energy-x.cost)-(y.energy-y.cost))[0];
    const next=play(s,p,'Psychic Energy',bench(pick.index),'manual-to-core-before-zero-cost');if(next)return next;
   }
   if(need&&manual(s,p)&&heldEnergy&&(genericAttach||end)){
    const next=play(s,p,'Psychic Energy',active,'fund-accelerator');if(next)return next;
   }
   if(end){const next=emit(s,new AttackAction(id,attack),'accelerate');if(next)return next}
  }
  // Don't replace a productive Rondo/Max Geist. Earlier generic energy plays
  // can consume the one attachment needed to fund a benched accelerator.
  const attach=kind==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Psychic Energy';
  const low=kind==='PassTurnAction'||kind==='AttackAction'&&a?.name==='Shadow Mist'&&(cards(o.active.energies).length>0||rows(o).some(x=>pk(x)?.name==='Budew'));
  const ready=mode==='voltorb'||heldEnergy&&manual(s,p);
  if(!isTech&&free(s,p,o)&&ready&&(low||attach)){
   const wi=p.bench.findIndex(x=>full(x)===tech);
   const prospective=ts.length+Number(core(p.active));
   if(prospective>=(strict||mode==='voltorb'?2:1)){
    if(wi>=0){const next=emit(s,new RetreatAction(id,wi),'pivot-accelerator');if(next)return next}
    const open=p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
    if(open>=0&&hand(p,tech)){const next=play(s,p,tech,bench(open),'bench-accelerator');if(next)return next}
    const item=mode==='voltorb'?'Nest Ball':'Fog Crystal';
    if(open>=0&&low&&!p.cannotPlayItemCards&&hand(p,item)){
     const next=play(s,p,item,board,'search-accelerator');if(next){pending=true;return next}
    }
   }
  }
  return a;
 };
 return audit;
}
function observeSpread(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat];if(!p)return;
 const x={turn:s.turn,active:full(p.active),core:p.bench.filter(core).map(y=>({name:full(y),psychic:energy(y)})),activePsychic:energy(p.active)};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={planAllocation,installSpread,observeSpread};
