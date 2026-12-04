'use strict';
// Max Elixir is a physical extra attachment from a six-card revealed window.
// No hidden deck composition/ordering is consulted to decide whether to play it.
const path=require('node:path');
function targetScore(name,energy,stadium,engineCount,hasHeldMax,dragon,fairy=false){
 const mod=stadium==="Dimension Valley"?-1:stadium.startsWith("Wondrous Labyrinth")?1:0;
 if(name==="Shadow Rider Calyrex V CRE"){
  const need=Math.max(1,3+mod);
  if(energy>=need)return null;
  return 100+Number(hasHeldMax)*45+Number(energy===need-1)*25+Number(engineCount===0)*25-energy;
 }
 if(['Galarian Rapidash V CRE','Dragapult V RCL'].includes(name)&&dragon&&fairy){
  const need=2+Number(stadium.startsWith('Wondrous Labyrinth'));
  if(energy>=need)return null;
  return 120+Number(energy===need-1)*60-energy;
 }
 if(name==="Lillie's Clefairy ex JTG"&&dragon){
  const need=Math.max(1,2+mod);
  if(energy>=need)return null;
  return 110+Number(energy===need-1)*30-energy;
 }
 return null;
}

function authorizedWindow(xs,blocked,wholeDeck){
 if(!Array.isArray(xs)||!Array.isArray(blocked))return [];
 const visible=xs.filter((_,i)=>!blocked.includes(i));
 if(wholeDeck&&visible.length>6)return [];
 if(visible.length>6)return [];
 return visible;
}

function pickAttach({energyCards,targets,validate}){
 for(const t of targets.slice().sort((a,b)=>b.score-a.score)){
  for(const card of energyCards){
   if(card.name!=="Psychic Energy")continue;
   const ans=[{to:t.target,card}];
   if(validate(ans))return ans;
  }
 }
 return undefined;
}

function elixirPlan({turn,itemLock,deckSize,knownEnergy,totalEnergy,targets}){
 return turn>=1&&turn<=8&&!itemLock&&deckSize>0&&knownEnergy<totalEnergy&&targets.length>0;
}
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const ELIXIR='Max Elixir';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function installElixir(ai,seat,{energyCopies=12}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rows=p=>[p.active,...p.bench].filter(pk);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const targets=(s,p,o)=>p.bench.map((x,i)=>({x,target:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i},
  score:targetScore(full(x),nP(x),st(s),rows(p).filter(y=>full(y)===MAX).length,cards(p.hand).some(c=>c.fullName===MAX),rows(o).some(y=>/^Regidrago V/.test(pk(y)?.name??'')),rows(p).some(y=>full(y)===CLEF)&&!['Silent Lab','Path to the Peak'].includes(st(s)))})).filter(r=>pk(r.x)&&r.score!==null);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const validate=(q,x,s)=>{try{return q.validate(x,s)===true}catch{return false}};
 let pending=false,turn=-1,tried=new Set();
 // Do not let generic tactics consume the Item when no useful receiver exists.
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name===ELIXIR)return undefined;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof AttachEnergyPrompt){
    const visible=authorizedWindow(cards(q.cardList),q.options?.blocked??[],q.cardList===p.deck);
    const a=pickAttach({energyCards:visible,targets:targets(s,p,o),validate:x=>validate(q,x,s)});
    if(a){audit.push({turn:s.turn,why:'elixir-attach-choice',target:a[0].to.index,card:a[0].card.fullName});return new ResolvePromptAction(q.id,a);}
    if(visible.length&&!visible.some(c=>c.name==='Psychic Energy'))audit.push({turn:s.turn,why:'elixir-revealed-miss',window:visible.length});
   }
   if(pending&&q instanceof ChooseCardsPrompt){
    const visible=authorizedWindow(cards(q.cards),q.options?.blocked??[],q.cards===p.deck);
    const c=visible.find(c=>c.name==='Psychic Energy'&&validate(q,[c],s));
    if(c){audit.push({turn:s.turn,why:'elixir-energy-choice',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}
  pending=false;
  const hh=cards(p.hand),knownEnergy=rows(p).reduce((a,x)=>a+nP(x),0)+[...hh,...cards(p.discard),...cards(p.lostzone)].filter(c=>c.name==='Psychic Energy').length;
  if(elixirPlan({turn:s.turn,itemLock:!!p.cannotPlayItemCards,deckSize:cards(p.deck).length,knownEnergy,totalEnergy:energyCopies,targets:targets(s,p,o)})){
   const c=hh.find(c=>c.name===ELIXIR&&!tried.has(c));
   if(c){tried.add(c);const a=new PlayCardAction(id,hh.indexOf(c),board);if(valid(s,a)){pending=true;audit.push({turn:s.turn,why:'elixir-play',eligible:targets(s,p,o).map(t=>({name:full(t.x),energy:nP(t.x)}))});return a;}}
  }
  return old(s);
 };
 return audit;
}
module.exports={targetScore,authorizedWindow,pickAttach,elixirPlan,installElixir};
