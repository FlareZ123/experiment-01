'use strict';
// Exact source C&C: upstream creates ChooseCardsPrompt before the Trainer
// leaves hand. blockedCardIds retains correct physical identity but
// options.blocked retains stale indices. Fix only this own-hand prompt.
const path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const PRINT='Cynthia & Caitlin CEC';
function repairCynthiaHandPrompt(p,q){
 if(!p||q?.constructor?.name!=='ChooseCardsPrompt'||q.playerId!==p.id||q.result!==undefined||q.cards!==p.hand||
    q.message!=='CHOOSE_CARD_TO_DISCARD'||q.options?.min!==1||q.options?.max!==1||
    q.options.allowCancel||!Array.isArray(q.blockedCardIds)||!Array.isArray(q.options.blocked))return null;
 const source=(p.supporter?.cards??[]).find(c=>c.fullName===PRINT&&q.blockedCardIds.includes(c.id));
 if(!source||p.hand.cards.includes(source))return null;
 if(q.blockedCardIds.some(id=>id!==source.id))return null;
 const prev=[...q.options.blocked];
 const corrected=p.hand.cards.map((c,i)=>q.blockedCardIds.includes(c.id)?i:-1).filter(i=>i>=0);
 if(JSON.stringify(prev)===JSON.stringify(corrected))return null;
 q.options.blocked=corrected;
 return {source:PRINT,oldBlocked:prev,newBlocked:corrected,eligible:p.hand.cards.length};
}
function installCynthiaDiscardContinuation(ai,seat){
 const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
 const orig=ai.decodeNextAction.bind(ai),audit=[];
 ai.decodeNextAction=s=>{
   const p=s.players[seat],q=s.prompts.find(q=>q.playerId===p.id&&q.result===undefined);
   const fixed=repairCynthiaHandPrompt(p,q);
   if(fixed){
     const a=orig(s);
     if(a?.id===q.id&&q.validate(a.result,s)&&Array.isArray(a.result)&&a.result.length===1){audit.push({...fixed,turn:s.turn,choice:a.result[0].name,method:'existing-policy'});return a;}
     const cs=p.hand.cards.filter(c=>q.validate([c],s));
     const donor=c=>c.cardType?.includes(11)&&!/^Regidrago V/.test(c.name);
     const c=cs.find(donor)??cs[0];
     if(c){audit.push({...fixed,turn:s.turn,choice:c.name,method:'legal-fallback'});return new ResolvePromptAction(q.id,[c]);}
     return a;
   }
   return orig(s);
 };
 return audit;
}
module.exports={repairCynthiaHandPrompt,installCynthiaDiscardContinuation};
