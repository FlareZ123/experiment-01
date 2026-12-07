'use strict';
// Candidate-side, actor-visible response to the observed T4 Electro Rain engine KO.
// No rank oracle, opponent hand/deck reads, or alternate 60. All root actions
// must pass the native validator. Visible burst forecast is a threat estimate.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const cards=x=>Array.isArray(x)?x:(x?.cards??[]);
const pc=x=>x?.getPokemonCard?.();
const name=x=>pc(x)?.name;
const rows=p=>[p.active,...p.bench].filter(pc);
const names=x=>cards(x).map(c=>c.name);
const host=n=>['Pikachu','Alolan Raichu','Ditto Prism Star'].includes(n);
const bomb=n=>['Voltorb','Electrode-GX','Ditto Prism Star'].includes(n);
const units=(n,behind)=>n==='Reversal Energy'?(behind?3:0):n==='Counter Energy'?(behind?2:0):n?.startsWith('Unit Energy LPM')||n==='Lightning Energy'||n==='Basic Lightning Energy'?1:0;
const top5=(ns,behind)=>ns.map(n=>units(n,behind)).sort((a,b)=>b-a).slice(0,5).reduce((a,b)=>a+b,0);
function visibleBurst({source,discard,sourcePrizes,candidatePrizes,bombSuppressed=false}){
 const afterBehind=sourcePrizes>candidatePrizes-2,nowBehind=sourcePrizes>candidatePrizes;
 const candidates=source.map((r,i)=>{
  if(!host(r.name))return null;
  const attached=r.energy.reduce((s,n)=>s+units(n,nowBehind),0);
  const canBomb=!bombSuppressed&&candidatePrizes>2&&source.some((x,j)=>j!==i&&bomb(x.name));
  const potential=canBomb?r.energy.reduce((s,n)=>s+units(n,afterBehind),0)+top5(discard,afterBehind):attached;
  return {index:i,attached,potential,canBomb};
 }).filter(Boolean);
 const best=candidates.sort((a,b)=>b.potential-a.potential)[0];
 return best?{...best,afterBehind,threat:best.potential>=7}:null;
}
function bestCut(discard,behind){
 const before=top5(discard,behind);
 let best={indices:[],before,after:before,reduction:0};
 for(let i=0;i<discard.length;i++)for(let j=i+1;j<Math.max(discard.length,2);j++){
  const indices=discard.length===1?[0]:[i,j];if(indices.some(k=>k>=discard.length||units(discard[k],behind)<=0))continue;
  const after=top5(discard.filter((_,k)=>!indices.includes(k)),behind);
  if(before-after>best.reduction)best={indices,before,after,reduction:before-after};
 }
 // A single eligible card can still make a useful cut when other discard
 // contents are non-Energy; native prompt chooses a legal count.
 for(let i=0;i<discard.length;i++){
  const after=top5(discard.filter((_,k)=>k!==i),behind);
  if(before-after>best.reduction)best={indices:[i],before,after,reduction:before-after};
 }
 return best;
}
function installRaichuDefense(ai,seat,{temple=true,wob=false,cut=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {UseAbilityAction,AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 let turn=-1,tried=new Set(),pending=null;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why,detail={})=>{if(!valid(s,a))return null;audit.push({turn:s.turn,why,...detail});return a};
 const target=i=>i<0?{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:i===0?SlotType.ACTIVE:SlotType.BENCH,index:i===0?0:i-1};
 const get=(p,n)=>cards(p.hand).findIndex(c=>c.name===n);
 const hp=x=>Math.max(0,(x.hp||pc(x)?.hp||0)-(x.damage||0));
 function threat(p,o){
  return visibleBurst({source:rows(o).map(x=>({name:name(x),energy:names(x.energies)})),discard:names(o.discard),sourcePrizes:o.getPrizeLeft(),candidatePrizes:p.getPrizeLeft(),bombSuppressed:false});
 }
 function immediateKO(s,p,o){
  const n=name(p.active),energy=rows(p).flatMap(x=>names(x.energies)).filter(n=>/^(?:Basic )?Psychic Energy$/.test(n)).length;
  let attack,damage;
  if(n==='Shadow Rider Calyrex VMAX'){attack='Max Geist';damage=10+30*energy;}
  else if(n==="Lillie's Clefairy ex"){attack='Full Moon Rondo';damage=20+20*(rows(p).length+rows(o).length-2);}
  else if(n==='Mimikyu'){attack='Ghost Eye';damage=70;}
  return attack&&damage>=hp(o.active)&&valid(s,new AttackAction(id,attack));
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending==='temple'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=null;
    const c=cards(q.cards).find(c=>c.name==='Temple of Sinnoh'&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'alchemy-temple-result'});return new ResolvePromptAction(q.id,[c]);}
   }
   if(pending==='cut'&&q instanceof ChooseCardsPrompt&&q.cards===o.discard&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    pending=null;const plan=bestCut(names(o.discard),o.getPrizeLeft()>p.getPrizeLeft()-2);
    let selected=plan.indices.map(i=>cards(q.cards)[i]);
    // Get Lost is up to two, with native legality and physical indices.
    while(selected.length&&!q.validate(selected,s))selected.pop();
    if(selected.length&&q.validate(selected,s)){audit.push({turn:s.turn,why:'get-lost-energy-result',selected:selected.map(c=>c.name),plan});return new ResolvePromptAction(q.id,selected);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const plan=threat(p,o);
  const stadium=StateUtils.getStadiumCard(s)?.name??'';
  if(!plan?.threat||s.turn>12||immediateKO(s,p,o))return old(s);
  const detail={visiblePackets:plan.potential,canBomb:plan.canBomb,stadium};
  const heldTemple=get(p,'Temple of Sinnoh'),canStadium=p.stadiumPlayedTurn!==s.turn&&!p.cannotPlayStadiumCards;
  const canChange=canStadium&&stadium!=='Temple of Sinnoh'&&stadium!=='Dimension Valley';
  if(temple&&canChange&&heldTemple>=0&&!tried.has('temple')){
   tried.add('temple');const a=emit(s,new PlayCardAction(id,heldTemple,target(-1)),'pre-burst-temple',detail);if(a)return a;
  }
  // Existing active Wobbuffet suppresses non-Psychic Extra Energy Bomb.
  // Never claim a complete attack lock: manual Reversal/Counter can still act.
  const a=old(s),typ=a?.constructor?.name;
  if(typ!=='PassTurnAction'&&typ!=='AttackAction')return a;
  // Do not discard an otherwise meaningful attack for an unproven denial.
  if(typ==='AttackAction'&&!['Shadow Mist','Get Lost'].includes(a.name??a.attackName))return a;
  if(temple&&stadium!=='Temple of Sinnoh'&&canStadium&&heldTemple>=0&&!tried.has('temple')){
   tried.add('temple');const b=emit(s,new PlayCardAction(id,heldTemple,target(-1)),'pre-burst-temple-at-commit',detail);if(b)return b;
  }
  if(temple&&stadium!=='Temple of Sinnoh'&&canStadium&&!tried.has('alchemy')&&heldTemple<0&&!p.usedVSTAR&&rows(p).some(x=>name(x)==='Shadow Rider Calyrex VMAX')&&!cards(p.discard).some(c=>c.name==='Temple of Sinnoh')&&!cards(p.lostzone).some(c=>c.name==='Temple of Sinnoh')){
   tried.add('alchemy');
   for(const [i,x] of [p.active,...p.bench].entries())if(pc(x)&&names(x.tools).includes('Forest Seal Stone')){
    const b=emit(s,new UseAbilityAction(id,'Star Alchemy',target(i)),'pre-burst-alchemy',detail);if(b){pending='temple';return b;}
   }
  }
  if(temple&&stadium==='Temple of Sinnoh'&&name(p.active)==='Shadow Rider Calyrex V'){
   const b=emit(s,new AttackAction(id,'Shadow Mist'),'temple-shadow-mist',detail);if(b)return b;
  }
  if(stadium==='Temple of Sinnoh')return a;
  if(wob&&plan.canBomb&&name(p.active)!=='Wobbuffet'&&!tried.has('wob')){
   const i=p.bench.findIndex(x=>name(x)==='Wobbuffet');
   if(i>=0&&(cards(p.active.energies).length===0||names(p.active.tools).includes('Float Stone'))){
    tried.add('wob');const b=emit(s,new RetreatAction(id,i),'pre-burst-wob-pivot',detail);if(b)return b;
   }
  }
  if(cut&&plan.canBomb){
   const c=bestCut(names(o.discard),plan.afterBehind),g=p.bench.findIndex(x=>name(x)==='Girafarig');
   if(c.reduction>=3){
    if(name(p.active)==='Girafarig'){
     const b=emit(s,new AttackAction(id,'Get Lost'),'pre-burst-get-lost',{...detail,reduction:c.reduction});if(b){pending='cut';return b;}
     if(p.energyPlayedTurn!==s.turn&&!tried.has('gir-energy')){
      tried.add('gir-energy');const e=get(p,'Psychic Energy');
      if(e>=0){const b=emit(s,new PlayCardAction(id,e,target(0)),'pre-burst-fund-cut',detail);if(b)return b;}
     }
    }
    if(g>=0&&!tried.has('gir-pivot')&&(cards(p.active.energies).length===0||names(p.active.tools).includes('Float Stone'))&&(cards(p.bench[g].energies).length||stadium==='Dimension Valley'||p.energyPlayedTurn!==s.turn&&get(p,'Psychic Energy')>=0)){
     tried.add('gir-pivot');const b=emit(s,new RetreatAction(id,g),'pre-burst-gir-pivot',detail);if(b)return b;
    }
   }
  }
  return a;
 };
 return audit;
}
module.exports={visibleBurst,bestCut,units,top5,installRaichuDefense};
