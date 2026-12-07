'use strict';
// A fixed-list defensive package, not just a one-card consistency swap.
// Searchable Mr. Mime PLF + low-prize Active protects acceleration hosts
// against Electro Rain and actual damage-based Regidrago spread.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {visibleBurst}=require('./agent48-raichu-defense.cjs');
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const name=x=>pc(x)?.name;
const rows=p=>[p.active,...p.bench].filter(pc);
const names=x=>cards(x).map(c=>c.name);
const mime=x=>pc(x)?.fullName==='Mr. Mime PLF';
const low=n=>['Wobbuffet','Mimikyu','Girafarig','Marshadow','Mr. Mime'].includes(n);
const priority=(n,raichu)=>n==='Wobbuffet'&&raichu?8:n==='Mimikyu'?7:n==='Girafarig'?5:n==='Wobbuffet'?4:n==='Marshadow'?2:n==='Mr. Mime'?1:0;
function barrierThreat({source,discard,sourcePrizes,candidatePrizes}){
 const seen=source.map(x=>x.name).concat(discard);
 const raichu=seen.some(n=>n==='Pikachu'||n==='Alolan Raichu')&&seen.some(n=>n==='Electrode-GX'||n==='Voltorb'||n==='Reversal Energy');
 const plan=raichu?visibleBurst({source,discard,sourcePrizes,candidatePrizes}):null;
 const dragon=source.some(x=>/^Regidrago V(?:STAR)?$/.test(x.name))&&discard.includes('Kyurem');
 const threat=!!(plan&&plan.potential>=7)||dragon;
 return {raichu,dragon,threat,packets:plan?.potential??0};
}
function selectLowPrize(bench,raichu,valid=()=>true){
 return bench.map((n,i)=>({n,i,score:priority(n,raichu)})).filter(x=>x.score>0&&valid(x.i)).sort((a,b)=>b.score-a.score||a.i-b.i)[0]??null;
}
// A defensive promotion cannot be allowed to trade away the attack clock.
// Treat unknown retreat costs as unsafe; free Float Stone and prepaid costs
// are public board resources. Held cards are not guaranteed off-turn exits.
function mobilityTier({name,tools=[],energyCount=0,latias=false,heldFloat=false}){
 const cost=({Wobbuffet:2,Mimikyu:1,Girafarig:1,Marshadow:1,'Mr. Mime':1})[name];
 if(cost===undefined)return 0;
 if(tools.includes('Float Stone'))return 3;
 if(energyCount>=cost)return 2;
 if(latias)return 1;
 if(heldFloat&&!tools.length)return 1;
 return 0;
}
function installBenchBarrier(ai,seat,{guarded=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {UseAbilityAction,AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,kind,detail={})=>{if(!valid(s,a))return null;audit.push({turn:s.turn,kind,...detail});return a};
 const target=i=>i<0?{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:i===0?SlotType.ACTIVE:SlotType.BENCH,index:i===0?0:i-1};
 const get=(p,n)=>cards(p.hand).findIndex(c=>c.name===n);
 const hp=x=>Math.max(0,(x.hp||pc(x)?.hp||0)-(x.damage||0));
 const forecast=(p,o)=>barrierThreat({source:rows(o).map(x=>({name:name(x),energy:names(x.energies)})),discard:names(o.discard),sourcePrizes:o.getPrizeLeft(),candidatePrizes:p.getPrizeLeft()});
 const inPlay=p=>rows(p).some(mime);
 const mobility=(p,x)=>mobilityTier({name:name(x),tools:names(x.tools),energyCount:names(x.energies).length,latias:rows(p).some(y=>name(y)==='Latias ex'),heldFloat:get(p,'Float Stone')>=0});
 const pickLow=(p,raichu,check=()=>true)=>guarded?p.bench.map((x,i)=>({n:name(x),i,tier:mobility(p,x)})).filter(y=>low(y.n)&&y.tier>=2&&check(y.i)).sort((a,b)=>priority(b.n,raichu)-priority(a.n,raichu)||b.tier-a.tier||a.i-b.i)[0]??null:selectLowPrize(p.bench.map(name),raichu,check);
 let turn=-1,tried=new Set(),pending=null;
 function lethal(s,p,o){
  const n=name(p.active),energy=rows(p).flatMap(x=>names(x.energies)).filter(n=>/^(Basic )?Psychic Energy$/.test(n)).length;
  let attack,damage;
  if(n==='Shadow Rider Calyrex VMAX'){attack='Max Geist';damage=10+30*energy-30;}
  else if(n==="Lillie's Clefairy ex"){attack='Full Moon Rondo';damage=20+20*(rows(p).length+rows(o).length-2)-30;}
  else if(n==='Mimikyu'){attack='Ghost Eye';damage=70;}
  return attack&&damage>=hp(o.active)&&valid(s,new AttackAction(id,attack));
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const plan=forecast(p,o),q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='mime'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=null;const c=q.cards.cards.find(c=>c.fullName==='Mr. Mime PLF'&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,kind:'barrier-search-target'});return new ResolvePromptAction(q.id,[c]);}
   }
   if(q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
    if(pending?.kind==='switch'&&q.playerType===PlayerType.TOP_PLAYER){
     const idx=o.bench.map((x,i)=>({x,i,v:({Voltorb:9,Electrode:8,'Electrode-GX':8,Pikachu:7,'Alolan Raichu':6,'Ditto Prism Star':5})[name(x)]||0})).filter(y=>pc(y.x)&&q.validate([y.x],s)).sort((a,b)=>b.v-a.v||a.i-b.i)[0]?.i;
     if(idx!==undefined){audit.push({turn:s.turn,kind:'barrier-gust-target',name:name(o.bench[idx])});return new ResolvePromptAction(q.id,[o.bench[idx]]);}
    }
    const forced=q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON||q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH&&s.players[s.activePlayer]?.id!==id;
    if(q.playerType===PlayerType.BOTTOM_PLAYER&&((pending?.kind==='switch')||(!guarded&&forced&&plan.threat&&inPlay(p)))){
     const pick=pickLow(p,plan.raichu,i=>q.validate([p.bench[i]],s));
     if(pick){pending=null;audit.push({turn:s.turn,kind:forced?'barrier-promotion':'barrier-switch-target',name:pick.n});return new ResolvePromptAction(q.id,[p.bench[pick.i]]);}
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  if(!plan.threat||s.turn>20||p.getPrizeLeft()<=1&&lethal(s,p,o))return old(s);
  const stadium=StateUtils.getStadiumCard(s)?.name??'';
  if(stadium==='Silent Lab')return old(s);
  const empty=p.bench.findIndex(x=>!pc(x)),held=get(p,'Mr. Mime'),fog=get(p,'Fog Crystal');
  if(!inPlay(p)&&empty>=0){
   if(held>=0&&!tried.has('bench')){
    tried.add('bench');const b=emit(s,new PlayCardAction(id,held,target(empty+1)),'barrier-bench',plan);if(b)return b;
   }
   // Preserve the initial attacker evolution; require established VMAX or
   // two live V bases before diverting a universal search.
   const engineCount=rows(p).filter(x=>/^Shadow Rider Calyrex V(?:MAX)?$/.test(name(x))).length;
   if(held<0&&engineCount>=2&&!cards(p.discard).some(c=>c.fullName==='Mr. Mime PLF')&&!cards(p.lostzone).some(c=>c.fullName==='Mr. Mime PLF')){
    if(fog>=0&&!tried.has('fog')){tried.add('fog');const b=emit(s,new PlayCardAction(id,fog,target(-1)),'barrier-fog',plan);if(b){pending={kind:'mime'};return b;}}
    const a=old(s);
    if(!['PassTurnAction','AttackAction'].includes(a?.constructor?.name))return a;
    if(!p.usedVSTAR&&!tried.has('alchemy')){
     tried.add('alchemy');for(const [i,x] of [p.active,...p.bench].entries())if(pc(x)&&names(x.tools).includes('Forest Seal Stone')){
      const b=emit(s,new UseAbilityAction(id,'Star Alchemy',target(i)),'barrier-alchemy',plan);if(b){pending={kind:'mime'};return b;}
     }
    }
    return a;
   }
  }
  if(!inPlay(p)||!plan.raichu||low(name(p.active)))return old(s);
  // A prepared KO of Raichu is generally better than hiding. Otherwise
  // convert the exposed three-prize host into a one-prize Active shield.
  if(lethal(s,p,o))return old(s);
  const pick=pickLow(p,true);
  if(!pick)return old(s);
  const a=old(s);
  if(!['PassTurnAction','AttackAction'].includes(a?.constructor?.name))return a;
  if(!tried.has('retreat')){
   tried.add('retreat');const b=emit(s,new RetreatAction(id,pick.i),'barrier-low-prize-retreat',{...plan,target:pick.n});if(b)return b;
  }
  if(o.bench.some(pc)){
   for(const n of ['Prime Catcher','Guzma']){
    const i=get(p,n);if(i<0||tried.has(n))continue;tried.add(n);
    const b=emit(s,new PlayCardAction(id,i,target(-1)),'barrier-low-prize-switch',{...plan,card:n,target:pick.n});if(b){pending={kind:'switch'};return b;}
   }
  }
  return a;
 };
 return audit;
}
module.exports={barrierThreat,selectLowPrize,mobilityTier,installBenchBarrier};
