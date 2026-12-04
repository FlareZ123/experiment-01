'use strict';
// A narrow early-engine conversion policy. Only actor hand and public board,
// plus the actual authorized search prompt. No rank, seed or seat advantage.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const LELE='Tapu Lele-GX GRI',FSS='Forest Seal Stone';
const DRAW=["Lillie's Determination",'Iono'];
const TECH=new Set(['Wobbuffet PHF','Marshadow UNB','Girafarig LOT']);
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function drawBeforeFuel({turn,engineCount,recipient,drawHeld,canSupport,energyOnRecipient,attackReady}){
 return turn>=2&&turn<=4&&engineCount===0&&TECH.has(recipient)&&drawHeld&&canSupport&&energyOnRecipient===0&&!attackReady;
}
function replaceSealDiscard({turn,usedVstar,handNames,enemyTool,enemyStadium,enemyControl,drawHeld,energyCount}){
 return turn<=4&&!usedVstar&&!enemyTool&&!enemyStadium&&!enemyControl&&drawHeld&&energyCount>=2&&handNames.includes('Field Blower')?'Field Blower':null;
}
function sealEvolution({turn,usedVstar,hasMax,heldMax,evolvable,canSupport,heldDraw,enemyControl,toolSuppressed}){
 return turn>=3&&turn<=6&&!usedVstar&&!hasMax&&!heldMax&&evolvable&&!enemyControl&&!toolSuppressed&&!(canSupport&&heldDraw);
}
function installOpeningConversion(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards,controlResourceProtected}=require('./agent48-control-mobility.cjs');
 const {controlSeen}=require('./agent48-stall-resilience.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const locations=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const hasSeal=x=>toolCards(x).some(c=>c.name===FSS);
 const control=(s,p,o)=>controlSeen(s,p)||['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pk(o.active)?.name)||rows(o).some(x=>pk(x)?.powers?.some(q=>['Power of Alchemy','Garbotoxin'].includes(q.name)));
 const ready=(s,p)=>['Psychic Assault','Get Lost','Red Knuckles','Shadow Mist','Max Geist','Full Moon Rondo','Night Watch','Energy Drive','Ghost Eye'].some(n=>valid(s,new AttackAction(id,n)));
 let turn=-1,source=null,sealPending=false,sealFailed=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;source=null;sealPending=false;sealFailed=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(sealPending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    sealPending=false;
    const c=cards(q.cards).find(c=>c.fullName===MAX&&q.validate([c],s));
    // Star Alchemy is an unrestricted search: do not choose zero when MAX absent.
    if(c){audit.push({turn:s.turn,why:'opening-seal-evolution-result',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    sealFailed=true;return old(s);
   }
   if(source==='Mysterious Treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const a=old(s);
    if(a?.constructor.name==='ResolvePromptAction'&&a.result?.some(c=>c.name===FSS)){
     const n=replaceSealDiscard({turn:s.turn,usedVstar:p.usedVSTAR,handNames:cards(p.hand).map(c=>c.name),enemyTool:rows(o).some(x=>toolCards(x).length>0),enemyStadium:cards(o.stadium).length>0,enemyControl:control(s,p,o),drawHeld:DRAW.some(n=>hand(p,n)),energyCount:cards(p.hand).filter(c=>c.name==='Psychic Energy').length});
     const c=n&&cards(q.cards).find(c=>c.name===n&&q.validate([c],s));
     if(c&&!controlResourceProtected(c,false)){audit.push({turn:s.turn,why:'opening-seal-preserve',instead:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    }
    return a;
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  source=null;
  if(sealPending){sealPending=false;sealFailed=true;}
  const a=old(s),rs=locations(p),engines=rs.filter(r=>[V,MAX].includes(full(r.x)));
  const cn=a?.constructor.name;
  if(cn==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Psychic Energy'){
   const recipient=a.target?.slot===SlotType.ACTIVE?p.active:a.target?.slot===SlotType.BENCH?p.bench[a.target.index]:null;
   if(recipient&&drawBeforeFuel({turn:s.turn,engineCount:engines.length,recipient:full(recipient),drawHeld:DRAW.some(n=>hand(p,n)),canSupport:canSupport(s,p),energyOnRecipient:cards(recipient.energies).length,attackReady:ready(s,p)})){
    for(const n of DRAW){const b=play(s,p,n,'opening-draw-before-tech-fuel');if(b)return b;}
   }
  }
  const eligible=engines.filter(r=>full(r.x)===V&&r.x.pokemonPlayedTurn<s.turn&&!r.x.cannotEvolveNextTurn);
  // Only intervene at an end-of-turn boundary, after ordinary legal search
  // and draw opportunities. The native action validator checks the Tool/ability.
  if(!sealFailed&&['PassTurnAction','AttackAction'].includes(cn)&&sealEvolution({turn:s.turn,usedVstar:p.usedVSTAR,hasMax:engines.some(r=>full(r.x)===MAX),heldMax:!!hand(p,MAX),evolvable:eligible.length>0&&p.canEvolve!==false&&!p.cannotEvolvePokemonCards,canSupport:canSupport(s,p),heldDraw:DRAW.some(n=>hand(p,n)),enemyControl:control(s,p,o),toolSuppressed:st(s)==='Jamming Tower'||p.stadiumAndToolHaveNoEffectTurnsRemaining>0})){
   for(const r of eligible.filter(r=>hasSeal(r.x))){
    const b=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'opening-seal-evolution');
    if(b){sealPending=true;return b;}
   }
   for(const r of eligible.filter(r=>!toolCards(r.x).length).sort((a,b)=>Number(a.x===p.active)-Number(b.x===p.active))){
    const b=play(s,p,FSS,'opening-seal-host',r.t);if(b)return b;
   }
  }
  if(cn==='PlayCardAction')source=cards(p.hand)[a.handIndex]?.name??null;
  return a;
 };
 return audit;
}
module.exports={drawBeforeFuel,replaceSealDiscard,sealEvolution,installOpeningConversion};
