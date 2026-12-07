'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {KEYS,NAMES,keyOf,solve}=require('./agent31-moon-route-v2.cjs');
const {allocation}=require('./agent31-moon-pilot.cjs');
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
const rows=p=>[{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>pk(r.x));
const isE=c=>keyOf(c)==='E',energy=x=>cards(x?.energies).filter(isE).length;
const core=x=>['Shadow Rider Calyrex V','Shadow Rider Calyrex VMAX',NAMES.C].includes(name(x));
const vhost=x=>['Shadow Rider Calyrex V','Shadow Rider Calyrex VMAX'].includes(name(x));
function safeJ(h){
 const n=c=>c?.name;
 return h.filter(c=>['Stealthy Hood','Mimikyu','Shadow Rider Calyrex VMAX'].includes(n(c))&&h.filter(d=>n(d)===n(c)).length>1);
}
function limitedPlan(ctx,spent,connectors){if(spent||ctx.turn>3||connectors>1)return null;const p=solve(ctx,Math.max(0,1-connectors));return p&&p.cost<=2.4?p:null;}
function installMoonPilotV2(ai,seat,manifest,{conservative=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage,CardType}=native('game/store/card/card-types');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const cost=(s,x)=>Math.max(1,(name(x)===NAMES.C?2:3)-(st(s)==='Dimension Valley'?1:0)+(st(s).startsWith('Wondrous Labyrinth')?1:0));
 const hand=(p,k)=>cards(p.hand).find(c=>keyOf(c)===k);
 const target=i=>({player:PlayerType.BOTTOM_PLAYER,slot:i===-1?SlotType.ACTIVE:SlotType.BENCH,index:Math.max(0,i)});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const ok=(q,a,s)=>{try{return q.validate(a,s)}catch{return false}};
 const counts=Object.fromEntries(KEYS.map(k=>[k,0]));
 for(const c of manifest.cards??[]){const k=keyOf(c);if(k)counts[k]+=c.count;}
 let turn=-1,tried=new Set(),failed=new Set(),pending=null,rootStarted=false,dead=false,reported=false,spent=false,connectorUses=0;
 const log=(s,why,extra={})=>audit.push({turn:s.turn,why,...extra});
 function emit(s,a,why,step=null){
  const key=why+':'+JSON.stringify(step??null);if(tried.has(key))return;
  if(!valid(s,a)){tried.add(key);return;}
  tried.add(key);rootStarted=true;pending=step;if(['moon-v2-fog','moon-v2-treasure','moon-v2-arven','moon-v2-wonder','moon-v2-alchemy'].includes(why))connectorUses++;if(why==='moon-v2-attack')spent=true;log(s,why);return a;
 }
 function play(s,p,c,t,why,step=null){if(c)return emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,step);}
 const empty=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 function context(s,p,o){
  const rs=rows(p),h=cards(p.hand),m=rs.find(r=>name(r.x)===NAMES.M),l=rs.some(r=>name(r.x)===NAMES.L);
  const known=new Set([...h,...cards(p.discard),...cards(p.lostzone),...cards(p.supporter),...rs.flatMap(r=>[...cards(r.x),...cards(r.x.energies),...toolCards(r.x)])]);
  const hc=Object.fromEntries(KEYS.map(k=>[k,h.filter(c=>keyOf(c)===k).length]));hc.J=safeJ(h).length?1:0;
  const hasEvolution=h.some(c=>c.name==='Shadow Rider Calyrex VMAX');const qualified=x=>core(x)&&(!conservative||name(x)!==NAMES.V||hasEvolution);if(conservative&&!hasEvolution)hc.V=0;
  const d={...counts};for(const c of known){const k=keyOf(c);if(k)d[k]=Math.max(0,d[k]-1);}for(const k of failed)d[k]=0;if(conservative&&!hasEvolution)d.V=0;
  const stadium=st(s),abilityLive=!['Silent Lab','Path to the Peak'].includes(stadium)&&!['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(name(o.active))&&name(p.active)!=='Klefki'&&![...rs,...rows(o)].some(r=>pk(r.x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(r.x).length>0));
  const toolLive=stadium!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0),retreatUnused=p.retreatedTurn!==s.turn&&!(p.active.specialConditions?.length);
  const activeBasic=pk(p.active)?.stage===Stage.BASIC,stoneLive=toolLive&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
  const freePivot=retreatUnused&&((pk(p.active)?.retreat?.length??99)===0||stoneLive&&toolCards(p.active).some(c=>c.name===NAMES.S)||abilityLive&&activeBasic&&l);
  const hosts=rs.filter(r=>vhost(r.x)&&(r.i!==-1||freePivot||m?.i===-1));
  const sealReady=hosts.some(r=>toolCards(r.x).some(c=>c.name===NAMES.Z)),sealHost=hosts.some(r=>!toolCards(r.x).length);
  return {turn:s.turn,opponentCount:rows(o).length,ready:rs.some(r=>[NAMES.C,'Shadow Rider Calyrex VMAX'].includes(name(r.x))&&energy(r.x)>=cost(s,r.x)),manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,moonEnergy:m?energy(m.x):0,moonInPlay:!!m,activeMoon:m?.i===-1,coreInPlay:rs.some(r=>qualified(r.x)),preferClef:conservative&&!hasEvolution,freePivot,retreatUnused,canLatiasPivot:retreatUnused&&abilityLive&&activeBasic,canStonePivot:retreatUnused&&stoneLive&&!toolCards(p.active).length,latiasInPlay:l,freeSlots:empty(s,p).length,items:!p.cannotPlayItemCards,entryLive:abilityLive,toolLive,support:s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,seal:!p.usedVSTAR,sealReady,sealHost,fuel:cards(p.discard).filter(isE).length,hand:hc,unlocated:d};
 }
 function bench(s,p,k,why){const e=empty(s,p)[0];return e&&play(s,p,hand(p,k),target(e.i),why);}
 function select(q,s,p,wanted){
  const pool=cards(q.cards),take=[];
  for(const k of wanted){const c=pool.find(c=>keyOf(c)===k&&!take.includes(c));if(c)take.push(c);else failed.add(k);}
  // Arven may have only one available category. Respect native blocked/filter.
  const subsets=[];if(take.length===2)subsets.push(take,[take[0]],[take[1]]);else if(take.length)subsets.push(take);subsets.push([]);
  for(const value of subsets)if(ok(q,value,s)){
   for(const k of wanted)if(!value.some(c=>keyOf(c)===k))failed.add(k);
   log(s,'moon-v2-search-resolved',{requested:wanted.length,received:value.length});
   return new ResolvePromptAction(q.id,value);
  }
 }
 function resolve(s,p,o,q){
  if(!pending)return;
  if(pending.kind==='lele'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&ok(q,true,s))return new ResolvePromptAction(q.id,true);
  if(pending.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const pool=cards(q.cards),wanted=pending.pay==='J'?safeJ(pool):pool.filter(c=>keyOf(c)===pending.pay);
   const c=wanted.find(c=>c.id!==pending.sourceId&&ok(q,[c],s));
   if(c)return new ResolvePromptAction(q.id,[c]);dead=true;
  }
  if(['fog','treasure','lele','arven','seal'].includes(pending.kind)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const want=pending.want;pending=null;return select(q,s,p,want);
  }
  if(pending.kind==='compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   pending=null;const n=Math.min(3,Math.max(0,rows(o).length-cards(p.discard).filter(isE).length));
   const pool=cards(q.cards).filter(isE);for(let k=Math.min(n,pool.length);k>=0;k--){const a=pool.slice(0,k);if(ok(q,a,s)){if(k<2-cards(p.discard).filter(isE).length)dead=true;log(s,'moon-v2-compressed',{count:k});return new ResolvePromptAction(q.id,a);}}
  }
  if(pending.kind==='attack'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
   pending=null;const pool=cards(q.cardList).filter(isE),n=Math.min(pool.length,q.options.max);
   const dragon=pk(o.active)?.cardType?.includes(CardType.DRAGON);
   const hasEvolution=cards(p.hand).some(c=>c.name==='Shadow Rider Calyrex VMAX');const ts=rows(p).filter(r=>core(r.x)&&(!conservative||name(r.x)!==NAMES.V||hasEvolution)).map(r=>({i:r.i,energy:energy(r.x),cost:cost(s,r.x),weight:name(r.x)===NAMES.C?(dragon?1.35:0.95):name(r.x)==='Shadow Rider Calyrex VMAX'?1.2:1}));
   if(!ts.length)ts.push({i:-1,energy:energy(p.active),cost:4,weight:1});
   const alloc=allocation(ts,n),choice=alloc.map((i,k)=>({card:pool[k],to:target(i)}));
   if(choice.length===n&&ok(q,choice,s)){log(s,'moon-v2-allocation',{count:n,distinct:new Set(alloc).size});return new ResolvePromptAction(q.id,choice);}
  }
 }
 function action(s,p,o,c,step){
  if(step.kind==='fog')return play(s,p,hand(p,'F'),board,'moon-v2-fog',step);
  if(step.kind==='treasure'){const x=hand(p,'Q');return play(s,p,x,board,'moon-v2-treasure',{...step,sourceId:x?.id});}
  if(step.kind==='arven')return play(s,p,hand(p,'A'),board,'moon-v2-arven',step);
  if(step.kind==='lele'){const e=empty(s,p)[0];return e&&play(s,p,hand(p,'T'),target(e.i),'moon-v2-wonder',step);}
  if(step.kind==='seal'){
   const hosts=rows(p).filter(r=>vhost(r.x)&&(r.i!==-1||c.freePivot||c.activeMoon));
   const attached=hosts.find(r=>toolCards(r.x).some(t=>t.name===NAMES.Z));if(attached)return emit(s,new UseAbilityAction(id,'Star Alchemy',target(attached.i)),'moon-v2-alchemy',step);
   const open=hosts.find(r=>!toolCards(r.x).length);if(open)return play(s,p,hand(p,'Z'),target(open.i),'moon-v2-seal-tool');
   return bench(s,p,'V','moon-v2-seal-host');
  }
 }
 function finish(s,p,o,c){
  if(!c.coreInPlay)return bench(s,p,!c.preferClef&&hand(p,'V')?'V':'C','moon-v2-core');
  if(!c.moonInPlay)return bench(s,p,'M','moon-v2-bench');
  if(!c.activeMoon){
   if(!c.freePivot){
    if(c.canStonePivot&&hand(p,'S')){const a=play(s,p,hand(p,'S'),target(-1),'moon-v2-float');if(a)return a;}
    if(c.canLatiasPivot&&!c.latiasInPlay)return bench(s,p,'L','moon-v2-latias');
    return;
   }
   const i=p.bench.findIndex(x=>name(x)===NAMES.M);return i>=0?emit(s,new RetreatAction(id,i),'moon-v2-pivot'):null;
  }
  if(c.moonEnergy<1&&c.manual)return play(s,p,hand(p,'E'),target(-1),'moon-v2-fund');
  if(c.fuel<2&&c.items)return play(s,p,hand(p,'X'),board,'moon-v2-compressor',{kind:'compress'});
  if(c.moonEnergy>0&&c.fuel>=2){
   // A known free exit next turn protects the 3-retreat carrier from becoming a liability.
   if(!c.latiasInPlay&&c.entryLive&&hand(p,'L')&&c.freeSlots>0){const a=bench(s,p,'L','moon-v2-exit-latias');if(a)return a;}
   if(c.toolLive&&!toolCards(p.active).length&&hand(p,'S')){const a=play(s,p,hand(p,'S'),target(-1),'moon-v2-exit-float');if(a)return a;}
   return emit(s,new AttackAction(id,'Full Moon Star'),'moon-v2-attack',{kind:'attack'});
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();failed=new Set();pending=null;rootStarted=false;dead=false;reported=false;connectorUses=0;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(dead)return old(s);
  if(pending){pending=null;dead=true;return old(s);}
  const c=context(s,p,o);
  // Do not deliberately use an attack turn against a single-target board or
  // a funded core; prioritize the first and second legal attack windows.
  if(c.turn>=2&&c.turn<=4&&c.opponentCount>=2&&!c.ready){
   const plan=conservative?limitedPlan(c,spent,connectorUses):solve(c,5);
   if(plan){
    if(!reported){reported=true;log(s,'moon-v2-route',{connectors:plan.steps.length});}
    const a=plan.steps.length?action(s,p,o,c,plan.steps[0]):finish(s,p,o,c);
    if(a)return a;
    if(rootStarted){dead=true;log(s,'moon-v2-route-rejected');}
   }else if(rootStarted){dead=true;log(s,'moon-v2-route-exhausted');}
  }
  return old(s);
 };
 return audit;
}
module.exports={installMoonPilotV2,safeJ,limitedPlan};
