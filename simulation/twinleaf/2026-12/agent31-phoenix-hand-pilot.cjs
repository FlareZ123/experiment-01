'use strict';
const path=require('node:path'),native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.();
const isP=c=>c?.name==='Psychic Energy',isH=c=>c?.name==='Ho-Oh V';
const core=c=>['Shadow Rider Calyrex V','Shadow Rider Calyrex VMAX',"Lillie's Clefairy ex"].includes(c?.name);
const rows=p=>[p.active,...p.bench].filter(pk);
function compressorPlan({inDiscard,inHand,inPlay,inLost,fuel,compressor,free,core,turn,locked}){
 if(turn!==1||locked||!free||!core||inPlay||inLost||!compressor)return null;
 if(inDiscard)return fuel<4?{phoenix:false,energy:Math.min(3,4-fuel)}:null;
 if(inHand)return null;
 return {phoenix:true,energy:2};
}
function handRoute({turn,heldHoOh,heldTreasure,heldCompressor,fuel,core,free,locked}){
 return turn===1&&heldHoOh&&heldTreasure&&core&&free&&!locked&&(heldCompressor||fuel>=2);
}
function installPhoenixPilot(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseAbilityAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state'),{GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 let turn=-1,pending=null,tried=new Set(),failed=false;
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}},ok=(q,a,s)=>{try{return q.validate(a,s)}catch{return false}};
 const log=(s,why,extra={})=>audit.push({turn:s.turn,why,...extra});
 function emit(s,a,why,step=null){if(tried.has(why)||!valid(s,a))return;tried.add(why);pending=step;log(s,why);return a;}
 function play(s,p,c,t,why,step=null){if(c)return emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,step);}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=new Set();failed=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='treasure'&&q instanceof ChooseCardsPrompt){
    if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){const c=cards(q.cards).find(isH);if(c&&ok(q,[c],s)){log(s,'phoenix-treasure-discard');return new ResolvePromptAction(q.id,[c]);}}
    if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const pool=cards(q.cards),h=cards(p.hand),r=rows(p);
     const desired=r.some(x=>pk(x)?.name==='Shadow Rider Calyrex V')&&!h.some(c=>c.name==='Shadow Rider Calyrex VMAX')?['Shadow Rider Calyrex VMAX','Shadow Rider Calyrex V',"Lillie's Clefairy ex"]:['Shadow Rider Calyrex V',"Lillie's Clefairy ex",'Shadow Rider Calyrex VMAX'];
     for(const n of desired){const c=pool.find(c=>c.name===n);if(c&&ok(q,[c],s)){pending=null;log(s,'phoenix-treasure-search',{card:n});return new ResolvePromptAction(q.id,[c]);}}
     pending=null;
    }
   }
   if(pending?.kind==='compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const plan=pending;pending=null;const pool=cards(q.cards),h=pool.find(isH);
    if(plan.phoenix&&!h){failed=true;log(s,'phoenix-unlocated');return old(s);}
    const prefix=plan.phoenix?[h]:[];
    for(let n=Math.min(plan.energy,pool.filter(isP).length);n>=0;n--){const a=[...prefix,...pool.filter(isP).slice(0,n)];if(a.length&&ok(q,a,s)){log(s,'phoenix-discard',{phoenix:prefix.length,energy:n});return new ResolvePromptAction(q.id,a);}}
   }
   if(q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&pending?.kind==='revive'){
    pending=null;const i=p.bench.findIndex(x=>isH(pk(x)));
    if(i>=0){const pool=cards(q.cardList).filter(isP);for(let n=Math.min(pool.length,4);n>=0;n--){const a=pool.slice(0,n).map(card=>({card,to:target(SlotType.BENCH,i)}));if(ok(q,a,s)){log(s,'phoenix-attach',{count:n});return new ResolvePromptAction(q.id,a);}}}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||turn!==1)return old(s);
  if(pending){pending=null;failed=true;}
  const h=cards(p.hand),d=cards(p.discard),rs=rows(p),fuel=d.filter(isP).length,stadium=StateUtils.getStadiumCard(s)?.name??'';
  const locked=['Silent Lab','Path to the Peak'].includes(stadium)||['Wobbuffet','Galarian Weezing','Iron Thorns ex','Klefki'].includes(pk(o.active)?.name)||pk(p.active)?.name==='Wobbuffet';
  const free=p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(stadium==='Sky Field'?8:5)&&x.cards.length===0);
  const compressor=h.find(c=>c.name==='Battle Compressor'||c.name==='Battle Compressor Team Flare Gear');
  const plan=failed?null:compressorPlan({turn,locked,free:free.length,core:rs.some(x=>core(pk(x))),inDiscard:d.some(isH),inHand:h.some(isH),inPlay:rs.some(x=>isH(pk(x))),inLost:cards(p.lostzone).some(isH),fuel,compressor:!!compressor});
  const a=old(s);if(!a)return a;
  const treasure=h.find(c=>c.name==='Mysterious Treasure');
  const heldRoute=!p.cannotPlayItemCards&&handRoute({turn,heldHoOh:h.some(isH),heldTreasure:!!treasure,heldCompressor:!!compressor,fuel,core:rs.some(x=>core(pk(x))),free:free.length,locked});
  const proposedTreasure=a instanceof PlayCardAction&&h[a.handIndex]===treasure;
  const proposedHoOh=a instanceof PlayCardAction&&isH(h[a.handIndex]);
  if(heldRoute&&(proposedHoOh||proposedTreasure||a instanceof PassTurnAction)){
   const b=play(s,p,treasure,board,'phoenix-treasure',{kind:'treasure'});if(b)return b;
  }
  const proposedCompressor=a instanceof PlayCardAction&&h[a.handIndex]===compressor;
  if(plan&&(a instanceof PassTurnAction||proposedCompressor)&&!p.cannotPlayItemCards){const b=play(s,p,compressor,board,'phoenix-compress',{kind:'compress',...plan});if(b)return b;}
  if(a instanceof PassTurnAction&&!locked&&free.length&&rs.some(x=>core(pk(x)))&&fuel>=2&&d.some(isH)){const b=emit(s,new UseAbilityAction(id,'Reviving Flame',target(SlotType.DISCARD,d.findIndex(isH))),'phoenix-revive',{kind:'revive'});if(b)return b;}
  if(a instanceof UseAbilityAction&&a.name==='Reviving Flame'&&(!rs.some(x=>core(pk(x)))||fuel<2)){
   const b=h.find(core);if(b&&free.length>=2){const x=play(s,p,b,target(SlotType.BENCH,free[0].i),'phoenix-core');if(x)return x;}
   const pass=new PassTurnAction(id);if(valid(s,pass))return pass;
  }
  return a;
 };
 return audit;
}
module.exports={compressorPlan,handRoute,installPhoenixPilot};
