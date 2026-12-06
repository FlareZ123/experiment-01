'use strict';
// A single-turn tempo line, not a rank-conditioned deck or hidden-state oracle.
const path=require('node:path');
const A='Azelf FLI',V='Shadow Rider Calyrex V CRE',CLEF="Lillie's Clefairy ex JTG";
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),same=(c,n)=>c?.fullName===n||c?.name===n;
const primary=n=>/^Regidrago V(?:STAR)?$/.test(n??'')?'drago':n==="Lillie's Clefairy ex"?'clef':null;
function selectStart(hand,validate,goingSecond){
 if(!goingSecond)return null;
 const a=hand.find(c=>same(c,A));if(!a)return null;
 const core=hand.filter(c=>same(c,V)).slice(0,2);
 if(!core.length&&!hand.some(c=>['Fog Crystal','Mysterious Treasure'].includes(c.name)))return null;
 if(!hand.some(c=>['Fog Crystal','Psychic Energy','Dimension Valley'].includes(c.name)))return null;
 const choices=[a,...core,...hand.filter(c=>same(c,CLEF)).slice(0,1)];
 for(let n=choices.length;n>=1;n--)if(validate(choices.slice(0,n)))return choices.slice(0,n);
 return null;
}
function targetPlan(enemy,{canGust=false}={}){
 const out=[];
 for(const x of enemy){
  const k=primary(x.name);if(!k||x.effectProtected)continue;
  const peers=enemy.filter(y=>primary(y.name)===k);
  // Deny unique engine or meaningfully invested Energy; avoid shuffling
  // a redundant, unfunded body that the opponent can trivially replace.
  if(peers.length>1&&x.units===0)continue;
  if(k==='clef'&&x.units===0)continue;
  const score=Number(peers.length===1)*100+x.units*40;
  if(x.key!=='a')out.push({target:x.key,score,gust:null,name:x.name});
  else if(canGust){
   const b=enemy.filter(y=>y.key!=='a'&&!primary(y.name)).sort((a,b)=>a.units-b.units||b.retreat-a.retreat)[0];
   if(b)out.push({target:'a',score:score-30,gust:b.key,name:x.name});
  }
 }
 return out.sort((a,b)=>b.score-a.score)[0]??null;
}
// Count search expenditure before committing to the bridge. Fog Crystal is
// the same scarce connector for the attacker, core and manual fuel.
function fogBudget({hasA,heldA,core,heldV,funded,valley,manual,heldEnergy,fog,freeBench}){
 const basicSearch=Number(!hasA&&!heldA)+Number(!core&&!heldV);
 const energySearch=Number(!funded&&!valley&&!heldEnergy);
 const bodies=Number(!hasA)+Number(!core);
 return freeBench>=bodies&&(funded||valley||manual)&&fog>=basicSearch+energySearch;
}
function pivotGust(plan,enemy,canSwitch){
 if(!plan||plan.gust||!canSwitch)return plan;
 const other=enemy.filter(x=>x.key!=='a'&&x.key!==plan.target&&!primary(x.name)).sort((a,b)=>a.units-b.units||b.retreat-a.retreat)[0];
 return other?{...plan,gust:other.key}:plan;
}
function installAbduction(ai,seat,{v2=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active=loc(SlotType.ACTIVE);
 const hand=(p,n)=>cards(p.hand).find(c=>same(c,n));
 const open=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const valid=(s,a)=>{try{return !!ai.isValidAction(s,a)}catch{return false}};
 const get=(p,k)=>k==='a'?p.active:p.bench[Number(k.slice(1))];
 const enemy=(s,o)=>[{x:o.active,key:'a'},...o.bench.map((x,i)=>({x,key:'b'+i}))].filter(y=>pk(y.x)).map(({x,key})=>({
  key,name:pk(x).name,units:cards(x.energies).reduce((n,c)=>n+(c.name==='Double Dragon Energy'&&st(s)!=='Temple of Sinnoh'?2:1),0),
  retreat:pk(x).retreat?.length??0,effectProtected:cards(x.energies).some(c=>c.name==='Mist Energy')&&st(s)!=='Temple of Sinnoh'||!!(x.preventEffectsOfAttackNextTurn||x.preventEffectsNextTurn)}));
 let turn=-1,tried=new Set(),pending=null;
 function emit(s,a,key,why,next=null,extra={}){
  if(tried.has(key))return null;tried.add(key);
  if(!valid(s,a))return null;pending=next;audit.push({turn:s.turn,why,...extra});return a;
 }
 function play(s,p,n,t,why,next=null){const c=hand(p,n);return c?emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),n+':'+JSON.stringify(t),why,next):null;}
 function resolve(s,p,o,q){
  const validate=x=>{try{return !!q.validate(x,s)}catch{return false}};
  if(q instanceof ChooseCardsPrompt){
   let chosen=null,why=null;
   if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
    chosen=selectStart(cards(q.cards),validate,s.players[s.activePlayer]?.id!==id);why='azelf-start';
   }else if(q.cards===p.deck&&pending?.kind==='search'){
    const c=cards(q.cards).find(c=>same(c,pending.target)&&validate([c]));chosen=c?[c]:validate([])?[]:null;why='azelf-search-selected';
   }
   if(chosen===null)return null;
   pending=null;audit.push({turn:s.turn,why,selected:chosen.length>0});return new ResolvePromptAction(q.id,chosen);
  }
  if(!(q instanceof ChoosePokemonPrompt)||!pending||!q.slots.includes(SlotType.BENCH))return null;
  if(pending.kind==='abduct'&&q.playerType===PlayerType.TOP_PLAYER){
   const x=get(o,pending.target);
   if(pk(x)?.name!==pending.name||!validate([x]))return null;
   audit.push({turn:s.turn,why:'azelf-abduct-selected',target:pending.name,units:cards(x.energies).length});pending=null;return new ResolvePromptAction(q.id,[x]);
  }
  if(pending.kind==='gust'){
   if(q.playerType===PlayerType.TOP_PLAYER){
    const x=get(o,pending.target);if(!pk(x)||!validate([x]))return null;
    audit.push({turn:s.turn,why:'azelf-gust-selected',target:pk(x).name});if(pending.card==="Boss's Orders")pending=null;return new ResolvePromptAction(q.id,[x]);
   }
   if(q.playerType===PlayerType.BOTTOM_PLAYER){
    const x=p.bench.find(x=>full(x)===A&&validate([x]));if(!x)return null;
    pending=null;return new ResolvePromptAction(q.id,[x]);
   }
  }
  return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn!==2)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
  const stadium=st(s),isActive=full(p.active)===A,idx=p.bench.findIndex(x=>full(x)===A),hasA=isActive||idx>=0;
  const core=rows(p).some(x=>full(x)===V),manual=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const valley=stadium==='Dimension Valley'||p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&!!hand(p,'Dimension Valley');
  const fuel=valley||hasA&&cards((isActive?p.active:p.bench[idx]).energies).length>0||manual&&(!!hand(p,'Psychic Energy')||!!hand(p,'Fog Crystal')&&!p.cannotPlayItemCards);
  const supporter=p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const gustCard=isActive?(supporter&&hand(p,"Boss's Orders")?"Boss's Orders":null):
   !p.cannotPlayItemCards&&hand(p,'Prime Catcher')?'Prime Catcher':supporter&&hand(p,'Guzma')?'Guzma':null;
  const enemies=enemy(s,o);
  let plan=targetPlan(enemies,{canGust:!!gustCard});
  if(!plan||!fuel)return old(s);
  const freePivot=p.retreatedTurn!==s.turn&&!p.active?.cannotRetreatNextTurn&&!p.active?.specialConditions?.length&&((pk(p.active)?.retreat?.length??99)===0||(stadium!=='Jamming Tower'&&!toolCards(o.active).some(c=>c.name==='Tool Jammer')&&toolCards(p.active).some(c=>c.name==='Float Stone'))||(pk(p.active)?.stage===0&&rows(p).some(x=>full(x)==='Latias ex SSP')&&!['Silent Lab','Path to the Peak'].includes(stadium)));
  const floatReady=v2&&!isActive&&!freePivot&&p.retreatedTurn!==s.turn&&!p.active?.cannotRetreatNextTurn&&!p.active?.specialConditions?.length&&stadium!=='Jamming Tower'&&!toolCards(o.active).some(c=>c.name==='Tool Jammer')&&!toolCards(p.active).length&&!!hand(p,'Float Stone');
  if(v2){
   if(!isActive&&!freePivot&&!floatReady)plan=pivotGust(plan,enemies,!!gustCard);
   if(!isActive&&!freePivot&&!floatReady&&!plan.gust)return old(s);
   if(!fogBudget({hasA,heldA:!!hand(p,A),core,heldV:!!hand(p,V),funded:hasA&&cards((isActive?p.active:p.bench[idx]).energies).length>0,valley,manual,heldEnergy:!!hand(p,'Psychic Energy'),fog:p.cannotPlayItemCards?0:cards(p.hand).filter(c=>c.name==='Fog Crystal').length,freeBench:open(s,p).length}))return old(s);
  }
  if((isActive||v2)&&!core&&open(s,p).length){
   const z=hand(p,V)?play(s,p,V,loc(SlotType.BENCH,open(s,p)[0].i),'azelf-bench-core'):
    !p.cannotPlayItemCards?play(s,p,'Fog Crystal',board,'azelf-core-search',{kind:'search',target:V}):null;
   if(z)return z;
  }
  if(!core)return old(s);
  if(!isActive){
   if(!freePivot&&!floatReady&&!(plan.gust&&gustCard))return old(s);
   if(!hasA&&open(s,p).length){
    const z=hand(p,A)?play(s,p,A,loc(SlotType.BENCH,open(s,p)[0].i),'azelf-deploy'):
     !p.cannotPlayItemCards?play(s,p,'Fog Crystal',board,'azelf-basic-search',{kind:'search',target:A}):null;
    if(z)return z;
   }
   if(idx<0)return old(s);
   if(plan.gust&&gustCard){
    // Fund the intended attacker before consuming the gust.
    if(!cards(p.bench[idx].energies).length&&stadium!=='Dimension Valley'){
     const z=valley?play(s,p,'Dimension Valley',board,'azelf-valley'):
      manual?play(s,p,'Psychic Energy',loc(SlotType.BENCH,idx),'azelf-fund')||(!p.cannotPlayItemCards?play(s,p,'Fog Crystal',board,'azelf-fuel-search',{kind:'search',target:'Psychic Energy'}):null):null;
     if(z)return z;
    }
    const z=play(s,p,gustCard,board,'azelf-gust',{kind:'gust',target:plan.gust,card:gustCard});if(z)return z;
   } else if(floatReady){
    const z=play(s,p,'Float Stone',active,'azelf-float-pivot');if(z)return z;
   } else if(freePivot){
    const z=emit(s,new RetreatAction(id,idx),'pivot','azelf-pivot');if(z)return z;
   }
   return old(s);
  }
  if(!cards(p.active.energies).length&&stadium!=='Dimension Valley'){
   const z=valley?play(s,p,'Dimension Valley',board,'azelf-valley'):
    manual?play(s,p,'Psychic Energy',active,'azelf-fund')||(!p.cannotPlayItemCards?play(s,p,'Fog Crystal',board,'azelf-fuel-search',{kind:'search',target:'Psychic Energy'}):null):null;
   if(z)return z;
  }
  if(plan.gust&&gustCard){
   const z=play(s,p,gustCard,board,'azelf-gust',{kind:'gust',target:plan.gust,card:gustCard});if(z)return z;
   return old(s);
  }
  const a=old(s);
  if(['PassTurnAction','AttackAction','RetreatAction'].includes(a?.constructor.name)){
   const z=emit(s,new AttackAction(id,'Psychic Abduction'),'abduct','azelf-abduct',{kind:'abduct',target:plan.target,name:plan.name},{target:plan.name});if(z)return z;
  }
  return a;
 };
 return audit;
}
function observeAbduction(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,o=s.players?.[1-seat],p=s.players?.[seat];if(!o||!p||s.turn>3)return;
 const x={turn:s.turn,drago:rows(o).filter(x=>primary(pk(x).name)==='drago').length,clef:rows(o).filter(x=>primary(pk(x).name)==='clef').length,energy:rows(o).filter(x=>primary(pk(x).name)).reduce((n,x)=>n+cards(x.energies).length,0),last:s.playerLastAttack?.[p.id]?.attack?.name??null};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={targetPlan,selectStart,fogBudget,pivotGust,installAbduction,observeAbduction};
