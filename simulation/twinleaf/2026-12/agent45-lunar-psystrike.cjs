'use strict';
// A targeted, public-position-only escape from Basic damage prevention.
// One GX per game. Never use hidden deck identities at action roots.
const path=require('node:path');
const {installLunarV2}=require('./agent45-lunar-flux.cjs');
const M='Mewtwo-GX',L='Lunatone',E='Psychic Energy',C="Lillie's Clefairy ex";
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
const nE=x=>cards(x?.energies).filter(c=>c.name===E).length;
function psystrikeOpportunity({barrier,reduction,hp,weakness,glasses=false,gxUsed=false}){return !gxUsed&&hp>0&&(barrier||reduction>=60)&&200*(weakness?(glasses?3:2):1)>=hp;}
function fundingNeed({energy,patches,discard,manual,donors,active}){return energy+Math.min(patches,discard,active?0:3)+Number(manual)+Math.min(donors,1)>=3;}
function installLunarPsystrike(ai,seat){
 const audit=installLunarV2(ai,seat),old=ai.decodeNextAction.bind(ai);
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {RetreatAction,AttackAction}=native('game/store/actions/game-actions');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {MoveEnergyPrompt}=native('game/store/prompts/move-energy-prompt');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage,CardType}=native('game/store/card/card-types');
 const id=seat===0?101:202;
 const t=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const a=t(SlotType.ACTIVE),table={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rs=p=>[{x:p.active,t:a,active:true},...p.bench.map((x,i)=>({x,t:t(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const held=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&!!held(p,E);
 const supporter=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const target=p=>rs(p).find(r=>name(r.x)===M);
 const donor=(p,m)=>rs(p).filter(r=>r.x!==m?.x&&nE(r.x)>0).sort((a,b)=>Number(name(a.x)===L)-Number(name(b.x)===L)||nE(b.x)-nE(a.x))[0];
 let turn=-1,spent=new Set(),pending=null;
 const valid=(s,x)=>{try{return !!x&&ai.isValidAction(s,x)}catch{return false;}};
 function emit(s,x,why){if(valid(s,x)){audit.push({turn:s.turn,why:'psy-'+why});return x;}}
 function play(s,p,n,why,tar=table,k=null){const c=held(p,n);if(!c||spent.has(c))return;const x=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),tar),why);if(x){spent.add(c);pending=k;return x;}}
 function weakness(s,p,o){
  const c=pk(o.active),st=stadium(s);
  if(!c||o.active.noWeaknessNextTurn)return false;
  if(c.weakness?.some(w=>w.type===CardType.PSYCHIC))return true;
  return c.cardType?.includes(CardType.DRAGON)&&rs(p).some(r=>name(r.x)===C&&!r.x.noAbilities)&&!tools(o.active).some(c=>c.name==='Stealthy Hood')&&!['Silent Lab','Path to the Peak'].includes(st)&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active))&&!rs(p).concat(rs(o)).some(r=>pk(r.x)?.powers?.some(a=>a.name==='Power of Alchemy'||a.name==='Garbotoxin'&&tools(r.x).length));
 }
 function facts(s,p,o,m){
  const prevent=o.active.preventDamageNextTurn;
  const barrier=!!prevent&&prevent.sourceStage===Stage.BASIC;
  const reduction=o.active.damageReductionNextTurnFilter?0:Number(o.active.damageReductionNextTurn)||0;
  const hp=(pk(o.active)?.hp??Infinity)+(Number(o.active.hpBonus)||0)-(Number(o.active.damage)||0);
  return {barrier,reduction,hp,weakness:weakness(s,p,o),glasses:stadium(s)!=='Jamming Tower'&&tools(m?.x).some(c=>c.name==='Supereffective Glasses'),gxUsed:p.usedGX};
 }
 function resolve(s,p,q){
  if(!pending)return;
  const m=target(p);
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&pending==='patch'&&m){
   for(const c of cards(q.cardList).filter(c=>c.name===E)){const v=[{to:m.t,card:c}];if(q.validate(v,s))return new ResolvePromptAction(q.id,v);}
  }
  if(q instanceof MoveEnergyPrompt&&pending==='energy-switch'&&m){
   for(const d of rs(p).filter(r=>r.x!==m.x).sort((a,b)=>Number(name(a.x)===L)-Number(name(b.x)===L)||nE(b.x)-nE(a.x)))for(const c of cards(d.x.energies).filter(c=>c.name===E)){const v=[{from:d.t,to:m.t,card:c}];if(q.validate(v,s))return new ResolvePromptAction(q.id,v);}
  }
  if(q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&m&&['patch','pivot'].includes(pending)&&q.validate([m.x],s))return new ResolvePromptAction(q.id,[m.x]);
  if(!(q instanceof ChooseCardsPrompt))return;
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending==='search'){
   const hs=cards(q.cards).slice().sort((a,b)=>Number(b.name===E)-Number(a.name===E));const sel=hs.slice(0,q.options.min);if(q.validate(sel,s))return new ResolvePromptAction(q.id,sel);
  }
  if(q.cards===p.deck&&pending==='search'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name===M&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(q.cards===p.deck&&pending==='arven'&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   for(const n of ['Wondrous Patch','Energy Switch','Prime Catcher']){const c=cards(q.cards).find(c=>c.name===n),tool=cards(q.cards).find(c=>c.name==='Float Stone');if(c&&tool&&q.validate([c,tool],s))return new ResolvePromptAction(q.id,[c,tool]);if(c&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=p&&s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;spent=new Set();pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const m=target(p),f=facts(s,p,o,m);
  if(!psystrikeOpportunity(f)||s.turn<=1)return old(s);
  const patches=p.cannotPlayItemCards?0:cards(p.hand).filter(c=>c.name==='Wondrous Patch').length,d=cards(p.discard).filter(c=>c.name===E).length;
  const donors=!p.cannotPlayItemCards&&held(p,'Energy Switch')&&donor(p,m)?1:0;
  const feasible=fundingNeed({energy:nE(m?.x),patches,discard:d,manual:manual(s,p),donors,active:!!m?.active});
  if(!m){
   if(!feasible)return old(s);
   const slot=p.bench.findIndex((x,i)=>!pk(x)&&cards(x).length===0&&i<(stadium(s)==='Sky Field'?8:5));
   if(slot>=0){
    let x=play(s,p,M,'deploy',t(SlotType.BENCH,slot));if(x)return x;
    if(!p.cannotPlayItemCards)for(const n of ['Fog Crystal','Ultra Ball']){x=play(s,p,n,'search',table,'search');if(x)return x;}
   }
   return old(s);
  }
  const en=nE(m.x);
  if(en>=3){
   if(m.active){const x=emit(s,new AttackAction(id,'Psystrike-GX'),'attack');if(x)return x;}
   if(!m.active){let x=p.retreatedTurn!==s.turn?emit(s,new RetreatAction(id,m.t.index),'retreat'):null;if(x)return x;if(!tools(p.active).length){x=play(s,p,'Float Stone','exit-tool',a);if(x)return x;}if(!p.cannotPlayItemCards){x=play(s,p,'Switch Cart','switch-cart',table,'pivot');if(x)return x;}}
  }else if(feasible){
   if(!m.active&&d>0&&!p.cannotPlayItemCards){const x=play(s,p,'Wondrous Patch','patch',table,'patch');if(x)return x;}
   if(manual(s,p)){const x=play(s,p,E,'manual',m.t);if(x)return x;}
   if(donors){const x=play(s,p,'Energy Switch','energy-switch',table,'energy-switch');if(x)return x;}
  }else if(!m.active&&en>=1&&d>0&&supporter(s,p)&&!p.cannotPlayItemCards&&held(p,'Arven')){
   const x=play(s,p,'Arven','arven',table,'arven');if(x)return x;
  }
  return old(s);
 };
 return audit;
}
module.exports={psystrikeOpportunity,fundingNeed,installLunarPsystrike};
