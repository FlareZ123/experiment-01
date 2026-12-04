'use strict';
// Preserve normal candidate policy; one-prize Rondo conversion via actual
// Memories of Dawn menu, and turn-end Shadow Mist from an evolved VMAX.
// Only public board, actor hand and authorized prompts.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',MEW='Mew FCO',CLEF="Lillie's Clefairy ex JTG";
const CAPSULE='Memory Capsule',GLASS='Supereffective Glasses';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const energy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function rondoChoice({benchCount,remaining,glass=false,canGlass=false,reduction=0,prevented=false,noWeakness=false}){
 if(prevented||remaining<=0)return null;
 const bare=(20+20*benchCount)*(noWeakness?1:glass?3:2)-reduction;
 if(bare>=remaining)return {needsGlass:false,damage:bare};
 const boosted=(20+20*benchCount)*(noWeakness?1:3)-reduction;
 return !glass&&canGlass&&boosted>=remaining?{needsGlass:true,damage:boosted}:null;
}
function denialTarget({dragonSeen,thornsSeen,mirrorSeen,opponentEnergyCount,stadium}){
 // Only when there is plausible denial value, never replace an offered
 // payoff attack. Mirror stadium denial is not a full energy lock.
 return (dragonSeen||thornsSeen)&&opponentEnergyCount<3||mirrorSeen&&stadium!=='Dimension Valley';
}
function selectCopy(q,wanted,s){
 for(const c of q.cards??[])if(c.fullName===wanted.donor){
  const a=c.attacks?.find(x=>x.name===wanted.attack);if(a&&q.validate(a,s))return a;
 }
 return null;
}
function installCopyDenial(ai,seat,{mew=false,capsule=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseAttackPrompt}=native('game/store/prompts/choose-attack-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const rows=p=>[p.active,...p.bench].filter(pk);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active=tgt(SlotType.ACTIVE);
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const fog=(s,p)=>!p.cannotPlayItemCards&&hand(p,'Fog Crystal');
 const locks=(s,p,o)=>['Path to the Peak','Silent Lab','Jamming Tower'].includes(st(s))||
   ['Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||pk(p.active)?.name==='Klefki'||
   rows(o).some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 const toolLock=(s,p,o)=>st(s)==='Jamming Tower'||p.stadiumAndToolHaveNoEffectTurnsRemaining>0||toolCards(o.active).some(c=>c.name==='Tool Jammer');
 const safeTarget=x=>toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Stealthy Hood','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses'].includes(c.name));
 const drago=x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'');
 let turn=-1,pending=null,attempted=false,failedFog=false;
 function mewPlan(s,p,o){
  if(!mew||attempted||s.turn<=1||locks(s,p,o)||pk(o.active)?.name==='Iron Thorns ex'||!drago(o.active)||!safeTarget(o.active)||!rows(p).some(x=>full(x)===CLEF))return null;
  const rs=[{x:p.active,t:active,active:true},...p.bench.map((x,index)=>({x,t:tgt(SlotType.BENCH,index),active:false}))].filter(r=>full(r.x)===MEW);
  const target=o.active,remaining=(pk(target)?.hp??Infinity)+Math.max(0,target?.hpBonus??0)-(target?.damage??0);
  const need=Math.max(1,2-(st(s)==='Dimension Valley'?1:0)+(st(s).startsWith('Wondrous Labyrinth')?1:0));
  for(const r of rs){
   const miss=Math.max(0,need-energy(r.x)),tools=toolCards(r.x);
   const prevent=target?.preventDamageNextTurn;
   const prevented=!!prevent&&!(Object.keys(prevent).length===1&&'sourceStage'in prevent&&prevent.sourceStage!==pk(r.x)?.stage);
   const q=rondoChoice({benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length,remaining,glass:!toolLock(s,p,o)&&tools.some(c=>c.name===GLASS),canGlass:!toolLock(s,p,o)&&!tools.length&&!!hand(p,GLASS),reduction:Math.max(0,Number(target?.damageReductionNextTurn)||0),prevented,noWeakness:!!target?.noWeaknessNextTurn||toolCards(target).some(c=>c.name==='Stealthy Hood')});
   if(!q||miss>1||miss&&(!manual(s,p)||(!hand(p,'Psychic Energy')&&!fog(s,p)))||!r.active&&!valid(s,new RetreatAction(id,r.t.index)))continue;
   return {...r,...q,miss};
  }
  return null;
 }
 function proposeMew(s,p,o){
  const r=mewPlan(s,p,o);if(!r)return;
  if(r.needsGlass){const a=play(s,p,GLASS,'copy-rondo-glass',r.t);if(a)return a;}
  if(r.miss){const a=play(s,p,'Psychic Energy','copy-rondo-energy',r.t);if(a)return a;
   if(!failedFog&&fog(s,p)){const a=play(s,p,'Fog Crystal','copy-rondo-fog');if(a){pending={kind:'fog'};return a;}}
  }
  if(r.miss||r.needsGlass)return;
  if(!r.active)return emit(s,new RetreatAction(id,r.t.index),'copy-rondo-pivot',{damage:r.damage});
  const a=emit(s,new UseAbilityAction(id,'Memories of Dawn',active),'copy-rondo-ability',{damage:r.damage});
  if(a){pending={kind:'copy',donor:CLEF,attack:'Full Moon Rondo'};attempted=true;return a;}
 }
 function passDenial(s,p,o){
  if(!capsule||s.turn<=1||full(p.active)!==MAX||!cards(p.active).some(c=>c.fullName===V)||energy(p.active)<1||toolLock(s,p,o))return;
  if(!denialTarget({dragonSeen:rows(o).some(drago),thornsSeen:rows(o).some(x=>pk(x)?.name==='Iron Thorns ex'),mirrorSeen:rows(o).some(x=>[V,MAX].includes(full(x))),opponentEnergyCount:cards(o.active?.energies).length,stadium:st(s)}))return;
  if(!toolCards(p.active).length){const a=play(s,p,CAPSULE,'capsule-attach',active);if(a)return a;}
  if(toolCards(p.active).some(c=>c.name===CAPSULE))return emit(s,new AttackAction(id,'Shadow Mist'),'capsule-shadow-mist');
 }
 // Avoid generic speculative Memories of Dawn and arbitrary tool spending.
 for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);if(p?.id!==id)return a;
   if(capsule&&a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name===CAPSULE)return;
   if(mew&&a?.constructor.name==='UseAbilityAction'&&a.powerName==='Memories of Dawn')return;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending?.kind==='copy'&&q instanceof ChooseAttackPrompt){
    const c=selectCopy(q,pending,s);pending=null;
    if(c){audit.push({turn:s.turn,why:'copy-rondo-select',attack:c.name});return new ResolvePromptAction(q.id,c);}
    if(q.validate(null,s)){audit.push({turn:s.turn,why:'copy-rondo-unavailable'});return new ResolvePromptAction(q.id,null);}
   }
   if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=cards(q.cards).find(x=>x.name==='Psychic Energy'&&q.validate([x],s));pending=null;failedFog=true;
    if(c){audit.push({turn:s.turn,why:'copy-rondo-fog-result'});return new ResolvePromptAction(q.id,[c]);}
    if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;attempted=false;failedFog=false;}
  if(pending){pending=null;failedFog=true;}
  const a=proposeMew(s,p,o);if(a)return a;
  const b=old(s);
  if(b?.constructor.name==='PassTurnAction')return passDenial(s,p,o)||b;
  return b;
 };
 return audit;
}
module.exports={rondoChoice,denialTarget,selectCopy,installCopyDenial};
