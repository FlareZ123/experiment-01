'use strict';
// Candidate-only setup package. The exact fixed list is selected pregame.
// No deck/prize identities outside an authorized native search prompt.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',WALL='Mimikyu PAL',CLEF="Lillie's Clefairy ex JTG",LATIAS='Latias ex SSP';
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
const occupied=x=>!!pokemon(x);
const toolCards=x=>x?.tools?.cards??[];
const cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(occupied);
const count=(xs,n)=>xs.filter(x=>x===n).length;
function targetPlan({board,enemy,held,free,control=false,thorns=false,drago=false,needMobility=false}){
 // Reserve one entry-trigger/support slot whenever enough space exists.
 let room=Math.max(0,free-(free>=3?1:0));
 const out=[],eng=count(board,V)+count(board,MAX);
 const add=(name,n=1)=>{while(n-->0&&room>0){out.push(name);room--;}};
 if(room===0)return out;
 if(thorns&&!board.includes(WALL)&&!held.includes(WALL))add(WALL);
 if(eng===0)add(V);
 if(drago&&!board.includes(CLEF)&&!held.includes(CLEF))add(CLEF);
 const vWanted=Math.max(0,(control||thorns?2:3)-eng-count(out,V)-count(held,V));
 add(V,vWanted);
 if(!control&&!thorns&&needMobility&&!board.includes(LATIAS)&&!held.includes(LATIAS))add(LATIAS);
 // If no held Basic can back up a lone board, one safe wall is a valid
 // insurance target, not a gratuitous liability.
 if(!control&&board.length===1&&out.length===0&&!held.includes(WALL)&&!board.includes(WALL))add(WALL);
 return out;
}
function chooseTargets(ordered,authorized,limit,validate){
 const selected=[];
 for(const n of ordered){
  if(selected.length>=limit)break;
  const c=authorized.find(c=>c.fullName===n&&!selected.includes(c)&&validate([...selected,c]));
  if(c)selected.push(c);
 }
 return validate(selected)?selected:null;
}
function arvenItemOrder({trolleyEnabled=true,needsEvolution=false}={}){
 return [...(trolleyEnabled?['Precious Trolley']:[]),...(needsEvolution?['Evolution Incense']:[]),'Fog Crystal','Mysterious Treasure'];
}
function shouldTryIncenseArven({trolleyEnabled,needsEvolution,itemBlocked,heldArven,heldIncense,spentIncense,ending}){
 return !trolleyEnabled&&needsEvolution&&!itemBlocked&&heldArven&&!heldIncense&&!spentIncense&&ending;
}
function installTrolleySetup(ai,seat,{trolleyEnabled=true}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {TrainerType}=engine('game/store/card/card-types');
 const {controlSeen}=require('../2026-11/agent48-stall-resilience.cjs');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const boardTarget={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const slots=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>occupied(r.x));
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const statePlan=(s,p)=>{
  const o=other(s,p),board=rows(p).map(full),enemy=rows(o).map(full),held=cards(p.hand).map(c=>c.fullName),free=p.bench.filter(x=>!occupied(x)&&cards(x).length===0).length;
  const thorns=enemy.length>0&&enemy.every(x=>x==='Iron Thorns ex TWM'),drago=enemy.some(x=>/^Regidrago V/.test(x??''));
  const control=controlSeen(s,p);
  const needMobility=!control&&!thorns&&!!pokemon(p.active)&&pokemon(p.active).stage===0&&(pokemon(p.active).retreat?.length??0)>0&&!toolCards(p.active).some(c=>c.name==='Float Stone')&&!get(p,'Float Stone');
  return {board,enemy,held,free,thorns,drago,control,needMobility};
 };
 let pending=null,turn=-1,missedTrolley=false,lastPrizes=null,attempted=new Set();
 const emit=(s,a,why,extra={})=>{if(!valid(s,a))return;attempted.add(why);audit.push({turn:s.turn,why,...extra});return a;};
 const play=(s,p,n,why,t=boardTarget)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const hasTrolley=p=>!!get(p,'Precious Trolley');
 const trolleyGone=p=>cards(p.discard).some(c=>c.name==='Precious Trolley')||cards(p.lostZone).some(c=>c.name==='Precious Trolley');
 const needEvolution=(s,p)=>s.turn>=3&&s.turn<=10&&rows(p).some(x=>full(x)===V)&&!get(p,'Shadow Rider Calyrex VMAX');
 const targetNeeded=(s,p,info)=>s.turn<=6&&info.free>0&&targetPlan(info).length>0&&
  (count(info.board,V)+count(info.board,MAX)<2||info.thorns&&!info.board.includes(WALL)||info.drago&&!info.board.includes(CLEF));
 function toolOrder(p,info){
  const x=[];
  if(info.thorns&&!get(p,'Stealthy Hood'))x.push('Stealthy Hood');
  if(info.needMobility&&!get(p,'Float Stone'))x.push('Float Stone');
  if(!p.usedVSTAR&&!get(p,'Forest Seal Stone')&&!rows(p).some(r=>toolCards(r).some(c=>c.name==='Forest Seal Stone')))x.push('Forest Seal Stone');
  return [...x,'Stealthy Hood','Float Stone','Forest Seal Stone'];
 }
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt)||q.cards!==p.deck)return;
  if(pending==='trolley'&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
   const info=statePlan(s,p),order=targetPlan(info);
   const selected=chooseTargets(order,cards(q.cards),q.options.max,a=>q.validate(a,s));
   pending=null;
   if(selected){audit.push({turn:s.turn,why:'trolley-settlement',selected:selected.map(c=>c.fullName),free:info.free,control:info.control,thorns:info.thorns,drago:info.drago});return new ResolvePromptAction(q.id,selected);}
   return;
  }
  if(pending==='incense'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.fullName===MAX&&q.validate([c],s));
   pending=null;
   const xs=c?[c]:[];
   if(q.validate(xs,s)){audit.push({turn:s.turn,why:'incense-settlement',selected:xs.map(c=>c.fullName)});return new ResolvePromptAction(q.id,xs);}
  }
  if(pending==='alchemy'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name==='Precious Trolley'&&q.validate([c],s));
   pending=null;
   if(c){audit.push({turn:s.turn,why:'alchemy-to-trolley',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   missedTrolley=true;
   // Do not turn a failed any-card search into a fictional fail-to-find.
   const wanted=needEvolution(s,p)?MAX:V;
   const alternate=cards(q.cards).find(c=>c.fullName===wanted&&q.validate([c],s));
   if(alternate){audit.push({turn:s.turn,why:'alchemy-trolley-miss',selected:alternate.fullName});return new ResolvePromptAction(q.id,[alternate]);}
   return;
  }
  if(pending==='arven'&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const info=statePlan(s,p),xs=cards(q.cards),names=arvenItemOrder({trolleyEnabled,needsEvolution:needEvolution(s,p)});
   const toolNames=toolOrder(p,info),tools=xs.filter(c=>c.trainerType===TrainerType.TOOL);
   pending=null;
   if(trolleyEnabled&&!xs.some(c=>c.name==='Precious Trolley'))missedTrolley=true;
   for(const name of names){
    const item=xs.find(c=>c.name===name&&c.trainerType===TrainerType.ITEM);
    if(!item)continue;
    for(const n of toolNames)for(const t of tools.filter(c=>c.name===n)){
     if(q.validate([item,t],s)){audit.push({turn:s.turn,why:'arven-package',selected:[item.fullName,t.fullName]});return new ResolvePromptAction(q.id,[item,t]);}
    }
    if(q.validate([item],s)){audit.push({turn:s.turn,why:'arven-package',selected:[item.fullName]});return new ResolvePromptAction(q.id,[item]);}
   }
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;attempted=new Set();pending=null;const pr=p.getPrizeLeft?.()??null;if(pr!==lastPrizes){lastPrizes=pr;missedTrolley=false;}}
  const info=statePlan(s,p),need=targetNeeded(s,p,info);
  if(trolleyEnabled&&!p.cannotPlayItemCards&&need&&hasTrolley(p)&&!attempted.has('play-trolley')){
   const a=play(s,p,'Precious Trolley','play-trolley');if(a){pending='trolley';return a;}
  }
  if(!p.cannotPlayItemCards&&needEvolution(s,p)&&get(p,'Evolution Incense')&&!attempted.has('play-incense')){
   const a=play(s,p,'Evolution Incense','play-incense');if(a){pending='incense';return a;}
  }
  if(trolleyEnabled&&need&&!hasTrolley(p)&&!trolleyGone(p)&&!missedTrolley&&!p.cannotPlayItemCards&&s.turn<=4){
   // A supporter is not consumed by an impossible turn-one play: native validation.
   if(get(p,'Arven')&&!attempted.has('arven-trolley')){
    const a=play(s,p,'Arven','arven-trolley');if(a){pending='arven';return a;}
   }
   if(!p.usedVSTAR){
    const hosts=slots(p).filter(r=>[V,MAX].includes(full(r.x)));
    for(const r of hosts.filter(r=>toolCards(r.x).some(c=>c.name==='Forest Seal Stone'))){
     if(attempted.has('alchemy-trolley'))break;
     const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'alchemy-trolley',{host:full(r.x)});
     if(a){pending='alchemy';return a;}
    }
    if(!info.thorns&&get(p,'Forest Seal Stone')&&!attempted.has('attach-fss-trolley')){
     for(const r of hosts.filter(r=>!toolCards(r.x).length)){
      const a=play(s,p,'Forest Seal Stone','attach-fss-trolley',r.t);if(a)return a;
     }
    }
   }
  }
  const a=original(s);
  // Prime Catcher arm: never spend Star Alchemy searching an absent ACE SPEC.
  // Only rescue a real idle pass, after the common policy has had its chance.
  const spentIncense=[...cards(p.discard),...cards(p.lostZone??p.lostzone)].some(c=>c.name==='Evolution Incense');
  if(shouldTryIncenseArven({trolleyEnabled,needsEvolution:needEvolution(s,p),itemBlocked:p.cannotPlayItemCards,heldArven:!!get(p,'Arven'),heldIncense:!!get(p,'Evolution Incense'),spentIncense,ending:a?.constructor.name==='PassTurnAction'})&&!attempted.has('arven-incense')){
   const b=play(s,p,'Arven','arven-incense');if(b){pending='arven';return b;}
  }
  return a;
 };
 return audit;
}
module.exports={targetPlan,chooseTargets,arvenItemOrder,shouldTryIncenseArven,installTrolleySetup};
