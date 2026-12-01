'use strict';
// A policy-side repair: native strict validation is unchanged.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const key=t=>t&&[t.player,t.slot,t.index].join(':');
function admissible(xs,o,f){
 if(xs===null)return !!o.allowCancel;
 if(!Array.isArray(xs)||xs.length<o.min||xs.length>(o.max??Infinity))return false;
 const ids=new Set(),ts=new Set(),types=new Map();
 for(const x of xs){if(!x?.card||!x[f]||ids.has(x.card))return false;ids.add(x.card);ts.add(key(x[f]));const t=x.card.provides?.[0];types.set(t,(types.get(t)??0)+1);if(o.maxPerType&&types.get(t)>o.maxPerType||o.differentTypes&&types.get(t)>1||o.validCardTypes&&!x.card.provides?.some(y=>o.validCardTypes.includes(y)))return false;}
 return !(o.sameTarget&&ts.size>1||o.differentTargets&&ts.size!==xs.length);
}
function chooseAssignments(pool,o,f,validate,preferred=[]){
 const want=Math.max(o.min,Math.min(o.max??pool.length,Array.isArray(preferred)?preferred.length:o.min));
 const match=x=>preferred.some(y=>y.card===x.card&&key(y[f])===key(x[f]));
 const order=pool.slice().sort((a,b)=>Number(match(b))-Number(match(a)));
 let visits=0;
 for(let size=want;size>=o.min;size--){
  function visit(i,chosen){if(++visits>20000)return;if(chosen.length===size)return admissible(chosen,o,f)&&validate(chosen)?chosen:undefined;if(order.length-i<size-chosen.length)return;
   for(let j=i;j<order.length;j++){const next=[...chosen,order[j]];if(!admissible(next,{...o,min:0},f))continue;const found=visit(j+1,next);if(found)return found;if(visits>20000)return;}
  }
  const r=visit(0,[]);if(r)return r;if(visits>20000)break;
 }
 if(o.allowCancel&&validate(null))return null;
}
function installEnergyPromptRepair(ai,seat){
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt'),{DiscardEnergyPrompt}=engine('game/store/prompts/discard-energy-prompt'),{ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action'),{PlayerType}=engine('game/store/actions/play-card-action'),{SuperType}=engine('game/store/card/card-types');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 function choices(s,q){
  const pid=q.getPerspectivePlayerId(),p=s.players.find(x=>x.id===pid),o=s.players.find(x=>x.id!==pid);if(!p||!o)return [];
  const attaching=q instanceof AttachEnergyPrompt,out=[];
  const emit=(owner,side)=>owner.forEachPokemon(side,(slot,pokemon,target)=>{
   if(!q.slots.includes(target.slot)||!pokemon)return;
   if((attaching?q.options.blockedTo:q.options.blockedFrom).some(t=>key(t)===key(target)))return;
   if(attaching){for(const card of q.cardList.filter(q.filter))if(card.superType===SuperType.ENERGY&&!q.options.blocked.includes(q.cardList.cards.indexOf(card)))out.push({to:target,card});}
   else{const blocked=q.options.blockedMap.find(x=>key(x.source)===key(target))?.blocked??[];for(const card of slot.filter(q.filter))if(card.superType===SuperType.ENERGY&&!blocked.includes(slot.cards.indexOf(card)))out.push({from:target,card});}
  });
  if([PlayerType.ANY,PlayerType.BOTTOM_PLAYER].includes(q.playerType))emit(p,PlayerType.BOTTOM_PLAYER);
  if([PlayerType.ANY,PlayerType.TOP_PLAYER].includes(q.playerType))emit(o,PlayerType.TOP_PLAYER);
  return out;
 }
 ai.decodeNextAction=function(s){
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(!(q instanceof AttachEnergyPrompt||q instanceof DiscardEnergyPrompt))return original(s);
  const f=q instanceof AttachEnergyPrompt?'to':'from',pool=choices(s,q);
  let a;try{a=original(s);}catch(error){audit.push({turn:s.turn,kind:q.constructor.name,reason:'original-threw',message:String(error.message)});}
  const validate=xs=>{try{return q.validate(xs,s)===true;}catch{return false;}};
  const fits=xs=>admissible(xs,q.options,f)&&validate(xs)&&(xs===null||xs.every(x=>pool.some(y=>y.card===x.card&&key(y[f])===key(x[f]))));
  if(a instanceof ResolvePromptAction&&a.id===q.id&&fits(a.result))return a;
  const preferred=Array.isArray(a?.result)?a.result:[],fixed=chooseAssignments(pool,q.options,f,validate,preferred);
  if(fixed===undefined||!fits(fixed)){audit.push({turn:s.turn,kind:q.constructor.name,reason:'no-legal-fallback',prompt:q.id,pool:pool.length});return a;}
  audit.push({turn:s.turn,kind:q.constructor.name,reason:'repaired-native-choice',prompt:q.id,originalSize:preferred.length,chosen:fixed?.map(x=>({card:x.card.fullName,target:x[f]}))??null});
  return new ResolvePromptAction(q.id,fixed);
 };
 return audit;
}
module.exports={installEnergyPromptRepair,admissible,chooseAssignments};
