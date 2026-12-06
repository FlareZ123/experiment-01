'use strict';
// A single-prize attacker conversion overlay. It may inspect only public
// board, actor hand, and actor-authorized search/attach prompts.
const path=require('node:path');
const GEO='Xerneas M4', MAX='Shadow Rider Calyrex VMAX';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,full=x=>pk(x)?.fullName;
const isGeo=x=>full(x)===GEO||pk(x)?.set==='CRI'&&String(pk(x)?.setNumber)==='42';
const isGeoCard=c=>c?.fullName===GEO||c?.name==='Xerneas'&&c?.set==='CRI'&&String(c?.setNumber)==='42';
const isP=c=>c?.name==='Psychic Energy'||c?.name==='Basic Psychic Energy';
const nP=x=>cards(x?.energies).filter(isP).length;
const rows=p=>[p.active,...p.bench].filter(pk);
const hp=x=>Math.max(0,(pk(x)?.hp??0)+(x?.hpBonus??0)-(x?.damage??0));
const prize=x=>/ VMAX$|Mega .* ex$/.test(name(x)??'')?3:/ V$| VSTAR$| ex$|-GX$| GX$|-EX$/.test(name(x)??'')?(/ & /.test(name(x))?3:2):1;
function geoDamage(total,retreatPaid=0,resistance=0){return Math.max(0,30*Math.max(0,total-retreatPaid)-resistance);}
function canConvert({funded,total,retreatPaid=0,resistance=0,targetHP,targetPrizes,ownPrizes,activePrizes=0,activeGeo=false,baselinePass=false}){
 return funded>=3&&targetHP>0&&(targetPrizes>=2||targetPrizes>=ownPrizes)&&geoDamage(total,retreatPaid,resistance)>=targetHP&&(activeGeo||activePrizes>=2||baselinePass);
}
function fundingUseful({funded,total,handEnergy,targetHP,targetPrizes,ownPrizes,engineCount,otherReady,activeGeo=false,resistance=0}){
 if(funded>=3||handEnergy<=0||targetHP<=0||targetPrizes<2&&targetPrizes<ownPrizes)return false;
 const need=3-funded;
 return (activeGeo||engineCount>=1&&otherReady)&&handEnergy>=1&&geoDamage(total+Math.min(handEnergy,Math.max(1,engineCount+1)),0,resistance)>=targetHP&&need<=engineCount+1;
}
function installGeoStorm(ai,seat){
 const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=load('game/store/actions/game-actions');
 const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=load('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=load('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=load('game/store/state/state');
 const {StateUtils}=load('game/store/state-utils');
 const {GameMessage}=load('game/game-message');
 const {CardType}=load('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tools=x=>Array.isArray(x?.tools)?x.tools:x?.tools?.cards??[];
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const validate=(q,a,s)=>{try{return q.validate(a,s)===true}catch{return false}};
 const emit=(s,a,why,detail={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...detail});return a;}};
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const slot=(p,x)=>x===p.active?{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const resistance=x=>(pk(x)?.resistance??[]).filter(r=>r.type===CardType.PSYCHIC).reduce((n,r)=>n+Math.abs(r.value??30),0);
 const targetSafe=x=>!(pk(x)?.powers??[]).some(a=>/prevent all damage|takes? .*less damage|isn't affected|is not affected/i.test(a.text??'')&&!/Pokémon with a Rule Box|Pokémon ex|Pokémon V|Pokémon that have an Ability|Pokémon with an Ability/i.test(a.text??''));
 let turn=-1,tried=new Set(),pendingSearch=false;
 function context(s,p,o){
  const rr=rows(p),total=rr.reduce((n,x)=>n+nP(x),0),engineCount=rr.filter(x=>name(x)===MAX).length,handEnergy=cards(p.hand).filter(isP).length;
  const target=o.active,targetHP=hp(target),targetPrizes=prize(target),ownPrizes=p.getPrizeLeft(),resist=resistance(target);
  const maxCost=Math.max(1,3+(st(s)==='Dimension Valley'?-1:st(s).startsWith('Wondrous Labyrinth')?1:0));
  const otherReady=rr.some(x=>name(x)===MAX&&nP(x)>=maxCost);
  const fund=x=>targetSafe(target)&&fundingUseful({funded:nP(x),total,handEnergy,targetHP,targetPrizes,ownPrizes,engineCount,otherReady,activeGeo:x===p.active,resistance:resist});
  return {rr,total,engineCount,handEnergy,target,targetHP,targetPrizes,ownPrizes,resist,otherReady,fund};
 }
 function retreatCost(s,p,x){
  const stad=st(s);
  if(stad!=='Jamming Tower'&&tools(x).some(c=>c.name==='Float Stone'))return 0;
  if(pk(x)?.stage===0&&rows(p).some(y=>name(y)==='Latias ex')&&!['Silent Lab','Path to the Peak'].includes(stad))return 0;
  return (pk(x)?.retreat??[]).length+(stad==='Galar Mine'?2:0);
 }
 function resolve(s,p,o,q){
  const c=context(s,p,o);
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH&&c.engineCount){
   const geo=p.bench.find(isGeo);
   if(geo&&c.fund(geo))for(const e of cards(q.cardList).filter(isP)){
    const answer=[{to:slot(p,geo),card:e}];
    if(validate(q,answer,s)){audit.push({turn:s.turn,why:'geo-door-reserve',before:nP(geo),total:c.total,target:name(c.target)});return new ResolvePromptAction(q.id,answer);}
   }
  }
  if(pendingSearch&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const geo=cards(q.cards).find(isGeoCard);
   if(geo&&validate(q,[geo],s)){pendingSearch=false;audit.push({turn:s.turn,why:'geo-search-selection',card:geo.fullName});return new ResolvePromptAction(q.id,[geo]);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pendingSearch=false;}
  const c=context(s,p,o),own=p.active,held=cards(p.hand),geo=c.rr.find(isGeo),free=p.bench.find(x=>!pk(x)),target=c.target;
  const activeGeo=isGeo(own),remaining=c.targetHP;
  // Do not infer the contents of the deck: search only from a strong public
  // reserve position; if the card is prized, resolve the genuine prompt normally.
  if(!geo&&free&&c.otherReady&&c.engineCount>=2&&c.total+c.handEnergy>=7&&c.targetPrizes>=2&&c.handEnergy>=2&&targetSafe(target)){
   const h=held.find(isGeoCard);
   if(h){const a=emit(s,new PlayCardAction(id,held.indexOf(h),slot(p,free)),'geo-bench-reserve');if(a)return a;}
   const item=held.find(x=>x.name==='Fog Crystal'||x.name==='Mysterious Treasure');
   if(item&&!tried.has(item)){tried.add(item);const a=emit(s,new PlayCardAction(id,held.indexOf(item),board),'geo-search-reserve');if(a){pendingSearch=true;return a;}}
  }
  if(geo&&activeGeo&&nP(geo)===2&&c.handEnergy&&targetSafe(target)&&geoDamage(c.total+1,0,c.resist)>=remaining){
   const e=held.find(isP),a=emit(s,new PlayCardAction(id,held.indexOf(e),slot(p,geo)),'geo-manual-terminal-funding');if(a)return a;
  }
  // Existing policy retains priority for search, draw, and acceleration.
  // Change only a terminal attack/pass choice, never consume a Supporter intent.
  const a=old(s);
  if(!geo||!targetSafe(target)||!(a instanceof AttackAction||a instanceof PassTurnAction))return a;
  const retreatPaid=activeGeo?0:retreatCost(s,p,own);
  if(!canConvert({funded:nP(geo),total:c.total,retreatPaid,resistance:c.resist,targetHP:remaining,targetPrizes:c.targetPrizes,ownPrizes:c.ownPrizes,activePrizes:prize(own),activeGeo,baselinePass:a instanceof PassTurnAction}))return a;
  if(activeGeo)return emit(s,new AttackAction(id,'Geo Storm'),'geo-terminal-attack',{damage:geoDamage(c.total,0,c.resist),target:name(target),targetPrizes:c.targetPrizes})||a;
  const move=emit(s,new RetreatAction(id,p.bench.indexOf(geo)),'geo-prize-efficient-retreat',{from:name(own),target:name(target),retreatPaid,damage:geoDamage(c.total,retreatPaid,c.resist),targetPrizes:c.targetPrizes});
  return move||a;
 };
 return audit;
}
module.exports={geoDamage,canConvert,fundingUseful,installGeoStorm};
