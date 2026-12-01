'use strict';
// Candidate-only actor-visible pilot; never consult opposing hidden zones.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const arr=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const isD=c=>c?.name==='Mega Diancie ex';
const isP=c=>c?.name==='Psychic Energy';
const hasBelt=s=>arr(s?.tools).some(c=>c.name==='Maximum Belt');
const pCount=s=>arr(s?.energies).filter(isP).length;
// Ignore hypothetical weakness and damage modifiers unless confirmed.
// Belt counts only against ex, and a known active prevention blocks damage.
function garlandPlan({remainingHP,ex=false,belt=false,weak=false,prevent=false,psychic=2}){
 if(!Number.isFinite(remainingHP)||remainingHP<=0||psychic<2||prevent)return {damage:0,ko:false,discard:0};
 for(const n of [1,2]){
  const damage=(120*n+(belt&&ex?50:0))*(weak?2:1);
  if(damage>=remainingHP)return {damage,ko:true,discard:n};
 }
 return {damage:(240+(belt&&ex?50:0))*(weak?2:1),ko:false,discard:2};
}
function installDianciePilot(ai,seat,deckIds){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {DiscardEnergyPrompt}=engine('game/store/prompts/discard-energy-prompt');
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
 const {CardType}=engine('game/store/card/card-types');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 let turn=-1,pending=null,failed=new Set(),doorTried=new Set();
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board=target(SlotType.BOARD);
 const safe=(s,a,reason,detail={})=>{try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,reason,...detail});return a;}}catch{}};
 const answer=(q,s,result,reason)=>{try{if(q.validate(result,s)){audit.push({turn:s.turn,reason});return new ResolvePromptAction(q.id,result);}}catch{}};
 const play=(s,p,c,t,why)=>c&&safe(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.name});
 const current=(s,p)=>s.players.find(x=>x.id!==p.id)?.active;
 const weak=(s,p,o)=>{const c=pc(o);if(!c)return false;
  if(c.weakness?.some(w=>w.type===CardType.PSYCHIC))return true;
  const stadium=StateUtils.getStadiumCard(s)?.name;
  if(['Path to the Peak','Silent Lab','Power Plant'].includes(stadium))return false;
  const opponent=s.players.find(x=>x.id!==p.id);
  if(pc(opponent?.active)?.name==='Wobbuffet'||pc(opponent?.active)?.name==='Iron Thorns ex')return false;
  if([opponent?.active,...(opponent?.bench??[])].some(x=>pc(x)?.powers?.some(a=>a.name==='Garbotoxin')&&arr(x.tools).length))return false;
  return c.cardType?.includes(CardType.DRAGON)&&[p.active,...p.bench].some(x=>pc(x)?.name==="Lillie's Clefairy ex");
 };
 const estimate=(s,p,x,beltOverride)=>{const o=current(s,p),c=pc(o);return garlandPlan({remainingHP:(c?.hp??0)-(o?.damage??0),ex:/ ex$/.test(c?.name??''),belt:beltOverride??hasBelt(x),weak:weak(s,p,o),prevent:c?.fullName==='Mimikyu PAL'||c?.name==='Mimikyu'&&c?.powers?.some(a=>a.name==='Safeguard'),psychic:2});};
 const search=(s,p,wanted)=>{if(failed.has(wanted))return;const c=p.hand.cards.find(c=>c.name==='Fog Crystal');const a=play(s,p,c,board,'diancie-search');if(a){pending={kind:'fog',wanted};return a;}};
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();doorTried=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof DiscardEnergyPrompt&&isD(pc(p.active))&&pending?.kind==='garland'){
    const n=pending.discard;pending=null;
    const es=arr(p.active.energies).filter(isP).slice(0,n).map(card=>({from:target(SlotType.ACTIVE),card}));
    const a=answer(q,s,es,'garland-payment');if(a)return a;
   }
   if(q instanceof AttachEnergyPrompt&&pending?.kind==='door'&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
    const t=pending.target;pending=null;const c=p.hand.cards.find(isP);
    if(c){const a=answer(q,s,[{to:t,card:c}],'diancie-door-choice');if(a)return a;}
   }
   if(q instanceof ChooseCardsPrompt&&pending?.kind==='fog'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const w=pending.wanted;pending=null;const c=q.cards.cards.find(c=>(w==='energy'?isP(c):isD(c))&&q.validate([c],s));
    if(!c)failed.add(w);const a=answer(q,s,c?[c]:[],'diancie-search-choice');if(a)return a;
   }
   return original(s);
  }
  if(s.players[s.activePlayer]?.id!==id||s.prompts.some(x=>x.result===undefined))return original(s);
  const o=current(s,p),opp=pc(o);if(!opp)return original(s);
  const rows=[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))];
  const d=rows.find(r=>isD(pc(r.x)));
  const belt=p.hand.cards.find(c=>c.name==='Maximum Belt');
  const manual=p.energyPlayedTurn<s.turn&&p.hand.cards.find(isP);
  const relevant=opp.name==='Mega Absol ex'||weak(s,p,o)||(/ ex$/.test(opp.name)&&((opp.hp??0)-(o.damage??0))>240&&((opp.hp??0)-(o.damage??0))<=290);
  if(d){
   const {x,t}=d,active=x===p.active,energy=pCount(x),now=estimate(s,p,x),withBelt=estimate(s,p,x,true);
   const potential=now.ko||!!belt&&!arr(x.tools).length&&withBelt.ko;
   if(belt&&!arr(x.tools).length&&withBelt.ko&&!now.ko&&(active||relevant)){
    const a=play(s,p,belt,t,'diancie-belt');if(a)return a;
   }
   if(active||relevant&&potential){
    if(energy<2){
     if(!active&&p.hand.cards.some(isP)){
      for(const row of rows.filter(r=>pc(r.x)?.name==='Shadow Rider Calyrex VMAX')){
       const card=pc(row.x);if(!card||doorTried.has(card)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',card)===true)continue;doorTried.add(card);
       const a=safe(s,new UseAbilityAction(id,'Underworld Door',row.t),'diancie-door');
       if(a){pending={kind:'door',target:t};return a;}
      }
     }
     if(manual){const a=play(s,p,manual,t,'diancie-energy');if(a)return a;}
     if(!p.hand.cards.some(isP)){const a=search(s,p,'energy');if(a)return a;}
    }
    if(energy>=2&&s.turn>=2&&active&&now.damage>0){
     const a=safe(s,new AttackAction(id,'Garland Ray'),'diancie-attack',{damageEstimate:now.damage,koEstimate:now.ko});
     if(a){pending={kind:'garland',discard:now.discard};return a;}
    }
    if(energy>=2&&!active&&now.ko){
     const a=safe(s,new RetreatAction(id,t.index),'diancie-pivot');if(a)return a;
     if(!arr(p.active.tools).length){const c=p.hand.cards.find(c=>c.name==='Float Stone');const a=play(s,p,c,target(SlotType.ACTIVE),'diancie-float');if(a)return a;}
     if(manual&&(pc(p.active)?.retreat?.length??99)-arr(p.active.energies).length===1){const a=play(s,p,manual,target(SlotType.ACTIVE),'diancie-retreat-energy');if(a)return a;}
    }
   }
  }else if(relevant&&estimate(s,p,null,!!belt).ko){
   const open=rows.find(r=>r.x!==p.active&&!pc(r.x)&&!r.x.cards.length);
   if(open){
    const card=p.hand.cards.find(isD);
    if(card){const a=play(s,p,card,open.t,'diancie-bench');if(a)return a;}
    else if(!arr(p.discard).some(isD)&&!arr(p.lostzone).some(isD)){const a=search(s,p,'pokemon');if(a)return a;}
   }
  }
  return original(s);
 };
 return audit;
}
module.exports={garlandPlan,installDianciePilot};
