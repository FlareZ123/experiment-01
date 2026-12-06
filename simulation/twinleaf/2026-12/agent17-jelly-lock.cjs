'use strict';
// A full 4-4 Rider engine plus a one-prize item-lock opener that evolves into
// a 270 HP, active item/tool lock. No hidden hand or prize identities.
const N={F:'Frillish',J:'Jellicent ex',L:'Latias ex',R:'Float Stone',E:'Psychic Energy',S:'Fog Crystal'};
function openingPlan(x){
 if(x.blocked||!x.target||!x.manual&&!x.funded)return null;
 const h=x.hand??{},d=x.stock??{},out=[];
 for(const pivot of x.active?['active']:['free','float','latias']){
  if(pivot==='free'&&!x.freePivot||pivot==='float'&&!x.canFloat||pivot==='latias'&&!x.canLatias)continue;
  const req={F:Number(!x.active&&!x.benched),E:Number(!x.funded),R:Number(pivot==='float'),L:Number(pivot==='latias')};
  if(req.F+req.L>x.slots)continue;
  const missing=[];let bad=false;
  for(const [k,n] of Object.entries(req)){
   const deficit=Math.max(0,n-(h[k]??0));if(!deficit)continue;
   if(!x.items||!['F','E','L'].includes(k)||deficit>(d[k]??0)){bad=true;break;}
   for(let i=0;i<deficit;i++)missing.push(k);
  }
  if(bad||missing.length>(h.S??0))continue;
  const steps=missing.map(k=>({kind:'fog',want:k}));
  if(req.F)steps.push({kind:'bench',key:'F'});
  if(req.L)steps.push({kind:'bench',key:'L'});
  if(req.R)steps.push({kind:'float'});
  if(req.E)steps.push({kind:'energy'});
  if(!x.active)steps.push({kind:'retreat'});
  steps.push({kind:'attack'});
  out.push({steps,score:missing.length*2+req.F*1.5+req.L*2+req.R*1.5+req.E});
 }
 return out.sort((a,b)=>a.score-b.score||a.steps.length-b.steps.length)[0]??null;
}
function powerPress(n,valley){const cost=valley?1:2;return n<cost?0:n>=cost+2?160:80;}
function installJellyLock(ai,seat,manifest){
 const native=n=>require(require('node:path').resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,CardType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
 const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name===N.E).length;
 const key=c=>Object.keys(N).find(k=>N[k]===c?.name),counts=xs=>{const h={};for(const c of xs){const k=key(c);if(k)h[k]=(h[k]??0)+1;}return h;};
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const held=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const qvalid=(s,q,a)=>{try{return q.validate(a,s)===true}catch{return false}};
 const totals=counts(manifest.cards.flatMap(c=>Array(c.count).fill(c)));
 let turn=-1,pending=null,failed=false,steps=0,missing=new Set(),lastJelly=false,lastTurn=-1;
 function stock(p){
  const visible=new Set([...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...cards(p.stadium),...cards(p.supporter)]);
  for(const r of rows(p))for(const c of [...cards(r),...cards(r.energies),...toolCards(r)])visible.add(c);
  const used=counts([...visible]);
  return Object.fromEntries(Object.keys(N).map(k=>[k,missing.has(k)?0:Math.max(0,(totals[k]??0)-(used[k]??0))]));
 }
 function free(s,p){return p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);}
 function emit(s,a,why,extra={},continuation=null){if(!valid(s,a))return null;pending=continuation;steps++;audit.push({turn:s.turn,why,...extra});return a;}
 function play(s,p,n,t,why,continuation=null){const c=held(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.name},continuation);}
 function broad(p,o){return [p.active,o.active].some(x=>['Galarian Weezing','Iron Thorns ex','Klefki'].includes(name(x)))||[...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));}
 function lockLive(s,p,o){return st(s)!=='Path to the Peak'&&![p.active,o.active].some(x=>['Galarian Weezing','Iron Thorns ex'].includes(name(x)))&&![...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Garbotoxin'&&toolCards(x).length>0));}
 function threat(o){return rows(o).some(x=>/Regidrago V|Budew|Shadow Rider Calyrex V|Mega Absol ex|Iron Thorns ex/.test(name(x)||''));}
 function context(s,p,o,r){
  const stadium=st(s),abilityLive=!broad(p,o)&&!['Silent Lab','Path to the Peak'].includes(stadium)&&!p.cannotPlayPokemonWithAbilities;
  const tools=toolCards(p.active),toolLive=stadium!=='Jamming Tower'&&!s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0)&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
  const basic=pk(p.active)?.stage===Stage.BASIC;
  const canRetreat=p.retreatedTurn!==s.turn&&!p.active.asleep&&!p.active.paralyzed&&!p.active.cannotRetreat&&!p.cannotRetreat;
  const latias=rows(p).some(x=>name(x)===N.L);
  const printedFree=Array.isArray(pk(p.active)?.retreat)&&pk(p.active).retreat.length===0;
  return {hand:counts(cards(p.hand)),stock:stock(p),active:r?.x===p.active,benched:!!r&&r.x!==p.active,funded:r&&nP(r.x)>0,
   target:threat(o),blocked:!!p.cannotAttackTurnsRemaining||!!p.cannotAttackMaxEnergyTurnsRemaining||!!p.attackPowerSuppressions?.length||!!(r?.x?.confused||r?.x?.asleep||r?.x?.paralyzed),
   manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,items:!p.cannotPlayItemCards,slots:(stadium==='Sky Field'?8:5)-p.bench.filter(pk).length,
   freePivot:canRetreat&&(printedFree||toolLive&&tools.some(c=>c.name===N.R)||basic&&latias&&abilityLive),
   canFloat:canRetreat&&toolLive&&!p.cannotPlayToolCards&&!tools.length,
   canLatias:canRetreat&&basic&&!latias&&abilityLive&&!p.cannotPlayPokemonCards};
 }
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt)||!pending||q.cards!==p.deck||q.message!==GameMessage.CHOOSE_CARD_TO_HAND)return null;
  const want=pending.want,c=cards(q.cards).find(c=>c.name===want&&qvalid(s,q,[c]));
  pending=null;
  if(c){audit.push({turn:s.turn,why:'jelly-search-settled',card:want});return new ResolvePromptAction(q.id,[c]);}
  missing.add(Object.keys(N).find(k=>N[k]===want));failed=true;audit.push({turn:s.turn,why:'jelly-search-miss',card:want});
  return qvalid(s,q,[])?new ResolvePromptAction(q.id,[]):null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=false;steps=0;missing=new Set();}
  const activeJelly=name(p.active)===N.J;
  if(activeJelly&&(!lastJelly||lastTurn!==s.turn))audit.push({turn:s.turn,why:'jelly-active-confirmed',lockLive:lockLive(s,p,o),energy:nP(p.active)});
  lastJelly=activeJelly;lastTurn=s.turn;
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn<=1)return old(s);
  if(pending){pending=null;failed=true;}
  if(steps>12)return old(s);
  if(s.turn===2&&!failed){
   const loc=[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>name(r.x)===N.F);
   const options=[];for(const r of [...loc,null]){const x=context(s,p,o,r);if(!r&&p.cannotPlayPokemonCards)continue;const plan=openingPlan(x);if(plan)options.push({r,x,plan});}
   options.sort((a,b)=>a.plan.score-b.plan.score);const best=options[0];
   if(best){const {r,plan}=best,z=plan.steps[0];let a=null;
    if(z.kind==='fog')a=play(s,p,N.S,board,'jelly-fog',{want:N[z.want]});
    if(z.kind==='bench'&&free(s,p)>=0)a=play(s,p,N[z.key],tgt(SlotType.BENCH,free(s,p)),'jelly-bench');
    if(z.kind==='float')a=play(s,p,N.R,tgt(SlotType.ACTIVE),'jelly-float');
    if(z.kind==='energy'&&r)a=play(s,p,N.E,r.t,'jelly-energy');
    if(z.kind==='retreat'&&r&&r.x!==p.active)a=emit(s,new RetreatAction(id,r.t.index),'jelly-retreat');
    if(z.kind==='attack'&&r?.x===p.active){
     const attack=new AttackAction(id,'Oceanic Gloom');
     if(valid(s,attack)){const base=old(s);if(['RetreatAction','AttackAction','PassTurnAction'].includes(base?.constructor?.name))return emit(s,attack,'jelly-opening-lock');return base;}
    }
    if(a)return a;failed=true;audit.push({turn:s.turn,why:'jelly-unavailable-native-action',kind:z.kind});
   }
  }
  // Existing generic policy still develops Rider/energy. Evolve a surviving
  // active Frillish only if the lock can operate or a known immediate KO exists.
  if(s.turn>2&&name(p.active)===N.F&&threat(o)&&lockLive(s,p,o)&&(o.getPrizeLeft?.()??6)!==2){
   if(held(p,N.J)){const a=play(s,p,N.J,tgt(SlotType.ACTIVE),'jelly-evolve-active');if(a)return a;}
   if(!failed&&!p.cannotPlayItemCards&&held(p,'Evolution Incense')&&!missing.has('J')&&(stock(p).J??0)>0){
    const a=play(s,p,'Evolution Incense',board,'jelly-incense',{want:N.J});if(a)return a;
   }
  }
  if(activeJelly){
   const valley=st(s)==='Dimension Valley',n=nP(p.active),target=o.active;
   const fairy=rows(p).some(x=>name(x)==="Lillie's Clefairy ex")&&!broad(p,o)&&!['Silent Lab','Path to the Peak'].includes(st(s));
   const weakness=fairy&&pk(target)?.cardType?.includes(CardType.DRAGON)&&!target.noWeaknessNextTurn?2:1;
   const hp=(pk(target)?.hp??Infinity)+Math.max(0,target.hpBonus??0)-(target.damage??0),reduction=Math.max(0,Number(target.damageReductionNextTurn)||0);
   const before=powerPress(n,valley)*weakness-reduction,after=powerPress(n+1,valley)*weakness-reduction;
   if(before<hp&&after>=hp&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&!target.preventDamageNextTurn){
    const a=play(s,p,N.E,tgt(SlotType.ACTIVE),'jelly-ko-funding');if(a)return a;
   }
   const a=old(s);
   if(a?.constructor?.name==='PassTurnAction'&&lockLive(s,p,o)&&powerPress(n,valley)>0){
    const b=emit(s,new AttackAction(id,'Power Press'),'jelly-lock-attack',{energy:n,projectedDamage:before});if(b)return b;
   }
   return a;
  }
  return old(s);
 };
 return audit;
}
module.exports={N,openingPlan,powerPress,installJellyLock};
