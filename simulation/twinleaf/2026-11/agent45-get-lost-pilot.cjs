'use strict';
// Reuse the fixed Girafarig slot as a real two-card cut, not a generic
// "access" metric. All target options come from the public discard pile.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const rows=p=>[p.active,...p.bench].filter(x=>pc(x));
const hp=x=>Math.max(0,Math.max(pc(x)?.hp??0,x.hp??0,(pc(x)?.hp??0)+(x.hpBonus??0))-(x.damage??0));
const GIR='Girafarig LOT',DRAGO=/^Regidrago V(?:STAR)?$/,MAX='Shadow Rider Calyrex VMAX',WALL='Mimikyu PAL';
const payloads=new Set(['Dialga-GX','Noivern ex','Kyurem','Dragapult ex','Hisuian Goodra VSTAR','Mega Dragonite ex','Salamence ex','Koraidon ex','Regidrago V']);
const control=new Set(['Plumeria','Team Flare Grunt','Faba','Lusamine','Giacomo','Flannery','Enhanced Hammer','VS Seeker','Guzma','Boss\'s Orders']);
function valueCard(name,ctx){
  if(ctx.drago){
    if(name==='Dialga-GX')return ctx.gxUsed?0:ctx.sourcePrizes<=3?230:180;
    if(name==='Noivern ex')return ctx.wallCount?185:ctx.clefCount?140:70;
    if(name==='Kyurem')return ctx.smallCount>=3?225:ctx.smallCount>=2?155:ctx.smallCount?90:40;
    if(name==='Dragapult ex')return 110+50*Math.min(2,ctx.benchSmallCount);
    if(name==='Hisuian Goodra VSTAR')return ctx.clefCount?130:85;
    if(name==='Mega Dragonite ex')return ctx.maxCount?170:105;
    if(name==='Salamence ex')return ctx.maxCount?150:95;
    if(name==='Koraidon ex')return ctx.damagedMaxCount?150:95;
    if(name==='Regidrago V')return ctx.wallCount?40:65;
    if(name==='Double Dragon Energy')return 55;
  }
  if(ctx.mirror){
    if(name==='Guzma'||name==="Boss's Orders")return 125;
    if(name==='Psychic Energy'||name==='Basic Psychic Energy')return ctx.maxCount?100:75;
    if(name==='Acerola'||name==='Raihan')return 65;
  }
  if(ctx.control&&control.has(name))return ['Faba','Plumeria','Team Flare Grunt','Lusamine'].includes(name)?100:65;
  return 0;
}
function bestCut(names,ctx){
  const n=names.length;if(!n)return null;
  const total=new Map();for(const name of names)total.set(name,(total.get(name)??0)+1);
  let best=null;
  // Enumerate count-distinct pair options but retain exact physical indices.
  const seen=new Set(),maxBefore=Math.max(0,...[...total].map(([name])=>valueCard(name,ctx)));
  for(let i=0;i<n;i++)for(let j=i+1;j<Math.max(n,2);j++){
    const indices=n===1?[0]:[i,j];if(indices.some(k=>k>=n))continue;
    const selected=indices.map(k=>names[k]),key=selected.slice().sort().join('\u0000');
    if(seen.has(key))continue;seen.add(key);
    const rem=new Map(total);for(const name of selected)rem.set(name,rem.get(name)-1);
    let loss=0;for(const [name,count] of total){
      const removed=count-rem.get(name),w=valueCard(name,ctx);
      if(!removed)continue;
      // Dragon payload value is paid mainly by removing the last visible
      // physical copy; ordinary Energy/Supporters have per-card scarcity.
      loss+=payloads.has(name)?w*(rem.get(name)===0?1:0.1)*Math.min(removed,1):w*removed;
    }
    const maxAfter=Math.max(0,...[...rem].filter(([,count])=>count>0).map(([name])=>valueCard(name,ctx)));
    const score=loss+0.5*(maxBefore-maxAfter);
    if(!best||score>best.score)best={indices,selected,score,maxBefore,maxAfter};
  }
  return best;
}
function getLostThreshold({score,oldType,oldAttack,opponentHP,activeGirafarig}){
  if(!activeGirafarig||score<100)return false;
  if(oldType==='PassTurnAction')return true;
  if(oldType==='AttackAction'&&oldAttack==='Get Lost')return true;
  if(oldType==='AttackAction'&&oldAttack==='Mind Shock')return opponentHP>70&&score>=170;
  return false;
}
function installGetLostPilot(ai,seat,{aggressive=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {Stage}=engine('game/store/card/card-types');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  let turn=-1,tried=new Set(),pending=false,pendingFog=false;
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
  const get=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
  const ownGX=p=>!!(p.usedGX||p.gxUsed||p.usedGx);
  function context(p,o){
    const board=rows(p),ob=rows(o),names=cards(o.discard).map(c=>c.name);
    const sourcePrizes=typeof o.getPrizeLeft==='function'?o.getPrizeLeft():Array.isArray(o.prizes)?o.prizes.filter(x=>cards(x).length>0).length:6;
    return {drago:ob.some(x=>DRAGO.test(pc(x).name))||names.some(n=>DRAGO.test(n)),mirror:ob.some(x=>/^Shadow Rider Calyrex V/.test(pc(x).name)),control:ob.some(x=>['Iron Thorns ex','Snorlax','Garbodor','Vileplume','Stoutland'].includes(pc(x).name)),gxUsed:ownGX(o),sourcePrizes,
     wallCount:board.filter(x=>pc(x).fullName===WALL).length,clefCount:board.filter(x=>pc(x).name==="Lillie's Clefairy ex").length,maxCount:board.filter(x=>pc(x).name===MAX).length,damagedMaxCount:board.filter(x=>pc(x).name===MAX&&hp(x)<=300).length,smallCount:board.filter(x=>hp(x)<=110).length,benchSmallCount:p.bench.filter(x=>pc(x)&&hp(x)<=60).length};
  }
  function cut(p,o){return bestCut(cards(o.discard).map(c=>c.name),context(p,o));}
  function emit(s,a,why,extra={}){
    if(!valid(s,a))return;audit.push({turn:s.turn,why,...extra});return a;
  }
  function root(s,p,o,a){
    const typ=a?.constructor?.name,attack=a?.name??a?.attackName,plan=cut(p,o),act=pc(p.active),g=act?.fullName===GIR;
    if(s.turn<=1||!plan||plan.score<100)return a;
    if(g&&getLostThreshold({score:plan.score,oldType:typ,oldAttack:attack,opponentHP:hp(o.active),activeGirafarig:true})){
      if(typ==='AttackAction'&&attack==='Get Lost'){pending=true;return a;}
      const b=emit(s,new AttackAction(id,'Get Lost'),'get-lost-denial',plan);if(b){pending=true;return b;}
      if(typ==='PassTurnAction'&&!p.cannotPlayEnergyCards&&p.energyPlayedTurn!==s.turn&&cards(p.active.energies).length===0&&!tried.has('attach')){
        const c=cards(p.hand).find(c=>/Psychic Energy$/.test(c.name));tried.add('attach');
        if(c){const b=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),target(SlotType.ACTIVE)),'get-lost-pay',plan);if(b)return b;}
      }
    }
    // Never sacrifice a meaningful attack or a funded attacker. Only pivot
    // from a genuine pass or wall's Ghost Eye when the visible cut has high
    // value. Native validation and zero attached Energy certify no energy
    // is actually spent on the retreat.
    const wall=act?.fullName===WALL;
    if(!g&&(typ==='PassTurnAction'||aggressive&&wall&&typ==='AttackAction'&&attack==='Ghost Eye'&&hp(o.active)>70)&&plan.score>=200&&cards(p.active.energies).length===0&&!tried.has('pivot')){
      const stadium=StateUtils.getStadiumCard(s)?.name??'';
      const need=stadium==='Dimension Valley'?0:stadium==='Wondrous Labyrinth Prism Star'?2:1;
      const attachPossible=!p.cannotPlayEnergyCards&&p.energyPlayedTurn!==s.turn&&cards(p.hand).some(c=>/Psychic Energy$/.test(c.name));
      const gir=p.bench.findIndex(x=>pc(x)?.fullName===GIR);
      if(gir>=0&&cards(p.bench[gir].energies).length+Number(attachPossible)>=need){tried.add('pivot');const b=emit(s,new RetreatAction(id,gir),'get-lost-pivot',plan);if(b)return b;}
      // For a held or searchable Basic, require a visible free-retreat
      // provider, real payment capacity, and a nonfull bench.
      const freeProvider=cards(p.active.tools).some(c=>c.name==='Float Stone')||rows(p).some(x=>pc(x).name==='Latias ex')&&act?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak','Power Plant'].includes(stadium)&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pc(o.active)?.name);
      const c=get(p,GIR),i=p.bench.findIndex(x=>!pc(x)&&cards(x).length===0);
      if(aggressive&&c&&i>=0&&freeProvider&&Number(attachPossible)>=need&&!tried.has('bench')){
        tried.add('bench');const b=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),target(SlotType.BENCH,i)),'get-lost-stage-held',plan);if(b)return b;
      }
      if(aggressive&&!c&&gir<0&&i>=0&&freeProvider&&Number(attachPossible)>=need&&!p.cannotPlayItemCards&&!tried.has('fog')&&![...cards(p.discard),...cards(p.lostzone)].some(c=>c.fullName===GIR)){
        const fog=get(p,'Fog Crystal');tried.add('fog');if(fog){const b=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(fog),target(SlotType.BOARD)),'get-lost-fog-access',plan);if(b){pendingFog=true;return b;}}
      }
    }
    if(g&&typ==='AttackAction'&&attack==='Get Lost')pending=true;
    return a;
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
    if(s.turn!==turn){turn=s.turn;tried=new Set();pending=false;pendingFog=false;}
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q){
      if(pendingFog&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.cards===p.deck){
        const c=cards(q.cards).find(c=>c.fullName===GIR&&q.validate([c],s))??cards(q.cards).find(c=>/Psychic Energy$/.test(c.name)&&q.validate([c],s));
        const chosen=c?[c]:[];if(q.validate(chosen,s)){pendingFog=false;audit.push({turn:s.turn,why:'get-lost-fog-search',selected:chosen.map(c=>c.fullName)});return new ResolvePromptAction(q.id,chosen);}
      }
      // An actual exact-printing Get Lost root (own policy or fallback) is
      // the sole authority to inspect this public opponent discard prompt.
      if(pending&&pc(p.active)?.fullName===GIR&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.cards===o.discard){
        const plan=cut(p,o),chosen=plan?plan.indices.map(i=>q.cards.cards[i]):[];
        if(q.validate(chosen,s)){pending=false;audit.push({turn:s.turn,why:'get-lost-prompt',...plan,selected:chosen.map(c=>c.fullName)});return new ResolvePromptAction(q.id,chosen);}
      }
      return old(s);
    }
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
    pending=false;pendingFog=false;const a=old(s);
    if(pc(p.active)?.fullName===GIR&&a?.constructor?.name==='AttackAction'&&(a.name??a.attackName)==='Get Lost')pending=true;
    return root(s,p,o,a);
  };
  return audit;
}
module.exports={installGetLostPilot,bestCut,valueCard,getLostThreshold};
