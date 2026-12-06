'use strict';
// A public, funded Bell of Silence threat creates a special early-game
// reason to retain a non-Ability attacker. Ghost Eye places 7 counters.
const path=require('node:path');
const CH='Chimecho CIN',WALL='Mimikyu PAL',MAX='Shadow Rider Calyrex VMAX CRE',V='Shadow Rider Calyrex V CRE',P='Psychic Energy',DV='Dimension Valley';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name===P).length;
const hp=x=>Math.max(0,Number(pk(x)?.hp??0)+Number(x?.hpBonus??0)-Number(x?.damage??0));
function retainCharge({turn,active,activeP,bellFunded,engineReady,benchEngine,benchEnergy,paidRetreat,valleyAvailable,otherActiveAttack}){
 return turn>=2&&turn<=6&&active===WALL&&activeP>=1&&bellFunded&&!engineReady&&benchEngine&&benchEnergy===0&&paidRetreat&&valleyAvailable&&!otherActiveAttack;
}
function lethalRoute({active,enemy,enemyHp,effectGuard,energy,stadium,valleyHeld,valleyPlayable,manual,energyAccess,pivot}){
 if(enemy!==CH||enemyHp<=0||enemyHp>70||effectGuard||!pivot)return null;
 const need=stadium===DV?1:stadium.startsWith('Wondrous Labyrinth')?3:2;
 if(energy>=need)return {attach:false,valley:false};
 if(energy+Number(manual&&energyAccess)>=need)return {attach:true,valley:false};
 if(valleyHeld&&valleyPlayable&&stadium!=='Chaotic Swell'&&energy+Number(manual&&energyAccess)>=1){
  return {attach:energy<1,valley:true};
 }
 return null;
}
function installBellBreak(ai,seat,audit=[]){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why:'bell-break-'+why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
 let turn=-1,pending=null,failed=new Set();
 function resolve(s,p,q){
  if(!pending||!(q instanceof ChooseCardsPrompt)||q.message!==GameMessage.CHOOSE_CARD_TO_HAND||q.cards!==(pending==='Night Stretcher'?p.discard:p.deck))return;
  const source=pending;pending=null;
  const c=cards(q.cards).find(c=>c.name===P&&q.validate([c],s));
  if(c){audit.push({turn:s.turn,why:'bell-break-energy-search-result',source,selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
  failed.add(source);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
 }
 function root(s,p,o){
  if(s.turn<=1||full(o.active)!==CH||hp(o.active)>70||hp(o.active)<=0)return;
  const effectGuard=cards(o.active.energies).some(c=>c.name==='Mist Energy');
  const manual=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const item=!p.cannotPlayItemCards,energyHeld=!!hand(p,P);
  const search=item&&['Night Stretcher','Fog Crystal'].find(n=>hand(p,n)&&!failed.has(n)&&(n!=='Night Stretcher'||cards(p.discard).some(c=>c.name===P)));
  const stadium=st(s),safeReplace=stadium!=='Sky Field'||p.bench.filter(pk).length<=5&&o.bench.filter(pk).length<=5;
  const valleyPlayable=safeReplace&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards;
  const own=[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>full(r.x)===WALL).sort((a,b)=>Number(b.active)-Number(a.active)||nP(b.x)-nP(a.x));
  for(const r of own){
   const retreat=r.active?null:new RetreatAction(id,r.t.index);
   const plan=lethalRoute({active:r.active,enemy:full(o.active),enemyHp:hp(o.active),effectGuard,energy:nP(r.x),stadium,valleyHeld:!!hand(p,DV),valleyPlayable,manual,energyAccess:energyHeld||!!search,pivot:r.active||valid(s,retreat)});
   if(!plan)continue;
   if(plan.attach){
    if(energyHeld){const a=play(s,p,P,'fund-wall',r.t);if(a)return a;}
    else if(search){const a=play(s,p,search,'search-psychic');if(a){pending=search;return a;}failed.add(search);}
    continue;
   }
   if(plan.valley){const a=play(s,p,DV,'valley-for-ko');if(a)return a;continue;}
   if(!r.active){const a=emit(s,retreat,'pivot-wall',{target:CH});if(a)return a;continue;}
   const a=emit(s,new AttackAction(id,'Ghost Eye'),'ghost-eye-ko',{target:CH,hp:hp(o.active)});if(a)return a;
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){failed.add(pending);pending=null;}
  const immediate=root(s,p,o);if(immediate)return immediate;
  const a=old(s);
  if(a?.constructor.name!=='RetreatAction')return a;
  const stadium=st(s);
  const freeTool=toolCards(p.active).some(c=>['Float Stone','Air Balloon'].includes(c.name));
  const freeAbility=rows(p).some(x=>pk(x)?.name==='Latias ex');
  const ghost=new AttackAction(id,'Ghost Eye'),ready=valid(s,ghost);
  const poweredBell=rows(o).some(x=>full(x)===CH&&(nP(x)>0||cards(x.energies).some(c=>c.name==='Telepathic Psychic Energy')));
  if(!retainCharge({turn:s.turn,active:full(p.active),activeP:nP(p.active),bellFunded:poweredBell,engineReady:rows(p).some(x=>full(x)===MAX),benchEngine:p.bench.some(x=>full(x)===V),benchEnergy:p.bench.reduce((n,x)=>n+cards(x.energies).length,0),paidRetreat:(pk(p.active)?.retreat?.length??0)>0&&!freeTool&&!freeAbility,valleyAvailable:stadium===DV||!!hand(p,DV),otherActiveAttack:false}))return a;
  // Do NOT burn the one held Valley into a non-Bell target. It can replace
  // the opponent's Stadium after Chimecho promotes. If already discounted
  // and payable, take the attack now instead of ending with no pressure.
  if(ready){const b=emit(s,ghost,'retain-attack',{target:full(o.active)});if(b)return b;}
  return emit(s,new PassTurnAction(id),'retain-charge',{target:full(o.active),activeP:nP(p.active)})||a;
 };
 return audit;
}
module.exports={retainCharge,lethalRoute,installBellBreak};
