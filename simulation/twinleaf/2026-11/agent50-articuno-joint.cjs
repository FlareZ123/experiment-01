'use strict';
// A same-turn joint assignment of scarce search, pivot, Energy and gust.
// The planner's stock is optimistic (deck+unknown prizes minus visible cards).
// The native actor resolves only its own authorized prompts, then replans.
const path=require('node:path');
const N={A:'Galarian Articuno',C:"Lillie's Clefairy ex",L:'Latias ex',V:'Shadow Rider Calyrex V',W:'Tapu Lele-GX',E:'Psychic Energy',F:'Fog Crystal',T:'Mysterious Treasure',P:"Professor's Letter",D:'Dimension Valley',R:'Float Stone',S:'Forest Seal Stone',U:'Arven',G:'Prime Catcher'};
const K=Object.keys(N),key=c=>K.find(k=>N[k]===c?.name),zero=()=>Object.fromEntries(K.map(k=>[k,0]));
const counts=xs=>{const h=zero();for(const c of xs){const k=key(c);if(k)h[k]++;}return h;};
function planRoute({hand,stock,slots,fairy,pivot,canLatias,canFloat,manual,valley,canValley,needValley=false,items,support,sealHost,usedSeal,gust,tools=true,toolPlay=true,canLele=true,spare=0,maxNodes=4000}){
 if(slots<1||gust&&!items||(!manual&&!valley&&!canValley)||(!gust&&!pivot&&!canLatias&&!(canFloat&&tools&&toolPlay)))return null;
 const h={...zero(),...hand},d={...zero(),...stock};
 const start={h,d,slots,spare,support,usedSeal:usedSeal||!tools,sealHost};
 let nodes=0;const bestSeen=new Map();
 function goal(s){
  const x=s.h,v=valley||canValley&&x.D>0;
  if(!x.A||!fairy&&!x.C||needValley&&!v||x.E<(v?2:3)||(!manual&&!v))return null;
  let extra=1+Number(!fairy),route=null;
  if(gust){if(!x.G)return null;route='prime';}
  else if(pivot)route='free';
  else if(canFloat&&tools&&toolPlay&&x.R&&s.sealHost!==-1)route='float';
  else if(canLatias&&x.L){route='latias';extra++;}
  else return null;
  if(s.slots<extra)return null;
  return {route,valley:v,energy:v?2:3,benchRequired:extra};
 }
 // Prefer cheap deterministic connector lines. Cost accounts for one-use
 // Supporter/Seal, discard and support bench liabilities.
 let best=null;
 function visit(s,steps,cost){
  if(++nodes>maxNodes||steps.length>6||best&&cost>=best.cost)return;
  const g=goal(s);if(g){best={...g,steps,cost,nodes};return;}
  if(s.slots<1+Number(!fairy))return;
  const signature=JSON.stringify([K.map(k=>s.h[k]),K.map(k=>s.d[k]),s.slots,s.spare,s.support,s.usedSeal,s.sealHost]);
  if((bestSeen.get(signature)??Infinity)<=cost)return;bestSeen.set(signature,cost);
  const x=s.h,y=s.d;
  const want=new Set();
  if(!x.A)want.add('A');if(!fairy&&!x.C)want.add('C');
  if(!gust&&!pivot){if(canLatias&&!x.L)want.add('L');if(canFloat&&tools&&toolPlay&&s.sealHost!==-1&&!x.R)want.add('R');}
  if(gust&&!x.G)want.add('G');
  if(x.E<3){want.add('E');if(canValley&&!valley&&!x.D)want.add('D');}
  if((needValley||!manual)&&canValley&&!valley&&!x.D)want.add('D');
  // No speculative cards unless a corresponding remaining need exists.
  if(items){if([...want].some(k=>['A','C','L','E'].includes(k)))want.add('F');
   if(x.E<3)want.add('P');
   if(s.spare>0&&[...want].some(k=>['A','C','L'].includes(k)))want.add('T');}
  if(s.support&&(items||toolPlay)){if(!x.U)want.add('U');if(canLele&&!x.U&&!x.W&&s.slots>=3)want.add('W');}
  if(!s.usedSeal&&toolPlay){if(!x.S&&s.sealHost!==2&&s.sealHost!==-1)want.add('S');if((!s.sealHost||s.sealHost===-2)&&!x.V&&s.slots>=3)want.add('V');}
  const move=(kind,consume,targets,c,change={},discard=0)=>{
   if(consume&&!x[consume]||targets.some(k=>!y[k]))return;
   const hh={...x},dd={...y};if(consume)hh[consume]--;
   for(const k of targets){if(dd[k]<=0)return;dd[k]--;hh[k]++;}
   if(discard&&s.spare<=0)return;
   visit({...s,h:hh,d:dd,spare:s.spare-discard,...change},[...steps,{kind,consume,targets}],cost+c);
  };
  if(items&&x.P&&y.E&&x.E<3)move('letter','P',Array(Math.min(2,y.E)).fill('E'),1);
  if(items&&x.F)for(const k of ['A','C','L','E','W','V'])if(want.has(k)&&y[k])move('fog','F',[k],1);
  if(items&&x.T&&s.spare)for(const k of ['A','C','L','W','V'])if(want.has(k)&&y[k])move('treasure','T',[k],2.2,{},1);
  if(s.support&&x.U){
   const is=items?['F','P','T','G'].filter(k=>want.has(k)&&y[k]&&(!x[k]||k==='F')):[];
   const ts=toolPlay?['R','S'].filter(k=>want.has(k)&&y[k]&&!x[k]):[];
   for(const i of [...is,null])for(const t of [...ts,null])if(i||t)move('arven','U',[i,t].filter(Boolean),3,{support:false});
  }
  if(s.support&&canLele&&!x.U&&x.W&&y.U&&s.slots>1+Number(!fairy))move('lele','W',['U'],2,{slots:s.slots-1});
  if(!s.usedSeal){
   if(s.sealHost===2||s.sealHost===-1){for(const k of want)if(y[k])move('seal',null,[k],3.5,{usedSeal:true});}
   if(toolPlay&&x.S&&s.sealHost===1&&[...want].some(k=>k!=='S'&&y[k]))move('attach-seal','S',[],1,{sealHost:2});
   if(toolPlay&&x.S&&s.sealHost===-2&&[...want].some(k=>k!=='S'&&y[k]))move('attach-active-seal','S',[],1,{sealHost:-1});
   if(toolPlay&&(!s.sealHost||s.sealHost===-2)&&x.S&&x.V&&s.slots>1+Number(!fairy))move('host','V',[],2,{slots:s.slots-1,sealHost:1});
  }
 }
 visit(start,[],0);
 return best;
}
function installJoint(ai,seat,manifest){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,TrainerType}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
 const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name===N.E).length;
 const st=s=>StateUtils.getStadiumCard(s)?.name??'',target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const qvalid=(s,q,a)=>{try{return q.validate(a,s)}catch{return false}};
 const hand=(p,k)=>cards(p.hand).find(c=>c.name===N[k]);
 const loc=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const has=(p,k)=>rows(p).some(x=>name(x)===N[k]);
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}return null;};
 const play=(s,p,k,why,t=board)=>{const c=hand(p,k);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.name});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const broad=(p,o)=>[p.active,o.active].some(x=>['Klefki','Galarian Weezing','Iron Thorns ex','Wobbuffet'].includes(name(x)))||[...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 const targetGood=x=>/^Regidrago V(?:STAR)?$/.test(name(x)??'')&&!x.noWeaknessNextTurn&&!x.preventDamageNextTurn&&toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt'].includes(c.name))&&Number(pk(x)?.hp??Infinity)+Math.max(0,x.hpBonus??0)-(x.damage??0)<=240-Math.max(0,Number(x.damageReductionNextTurn)||0);
 const safeDiscards=p=>cards(p.hand).filter((c,i,all)=>!key(c)&&(
  ['Stealthy Hood','Shadow Rider Calyrex VMAX','Mimikyu'].includes(c.name)&&all.slice(i+1).some(x=>x.name===c.name)||['Marshadow','Wobbuffet'].includes(c.name)&&rows(p).some(x=>name(x)===c.name)));
 const totals=zero();for(const c of manifest.cards){const k=key(c);if(k)totals[k]+=c.count;}
 let turn=-1,pending=null,execution=null,failed=false,missing=new Set(),rootSteps=0;
 function visibleStock(p){
  const seen=new Set([...cards(p.hand),...cards(p.discard),...cards(p.lostzone),...cards(p.stadium),...cards(p.supporter)]);
  for(const x of rows(p))for(const c of [...cards(x),...cards(x.energies),...toolCards(x)])seen.add(c);
  const used=counts([...seen]);return Object.fromEntries(K.map(k=>[k,missing.has(k)?0:Math.max(0,totals[k]-used[k])]));
 }
 function context(s,p,o,gust){
  const stadium=st(s),canValley=stadium!=='Dimension Valley'&&stadium!=='Temple of Sinnoh'&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&p.bench.filter(pk).length<=5&&o.bench.filter(pk).length<=5;
  const lock=['Silent Lab','Path to the Peak'].includes(stadium),needValley=lock||stadium.startsWith('Wondrous Labyrinth');
  if(needValley&&!canValley)return null;
  if(broad(p,o)||s.turn<=1||s.turn>8||has(p,'A')||free(s,p)<0||p.cannotPlayPokemonCards||p.cannotPlayPokemonWithAbilities||
     p.cannotAttackTurnsRemaining>0||p.cannotAttackMaxEnergyTurnsRemaining>0||p.attackPowerSuppressions?.length||
     p.coinFlipCancelTrainerPlayTurnsRemaining>0||s.players.some(x=>x.stadiumAndToolHaveNoEffectTurnsRemaining>0))return null;
  const noRetreat=p.retreatedTurn===s.turn||p.active.asleep||p.active.paralyzed;
  const basic=pk(p.active)?.stage===Stage.BASIC,ownTool=toolCards(p.active),toolLive=stadium!=='Jamming Tower'&&!p.stadiumAndToolHaveNoEffectTurnsRemaining&&!toolCards(o.active).some(c=>c.name==='Tool Jammer');
  const pivot=!noRetreat&&((pk(p.active)?.retreat??[]).length===0||basic&&has(p,'L')&&(!lock||canValley)||toolLive&&ownTool.some(c=>c.name===N.R));
  const sealRows=loc(p).filter(r=>[N.V,'Shadow Rider Calyrex VMAX'].includes(name(r.x)));
  const sealHost=sealRows.some(r=>r.x!==p.active&&toolCards(r.x).some(c=>c.name===N.S))?2:sealRows.some(r=>r.x===p.active&&toolCards(r.x).some(c=>c.name===N.S))?-1:sealRows.some(r=>r.x!==p.active&&!toolCards(r.x).length)?1:sealRows.some(r=>r.x===p.active&&!toolCards(r.x).length)?-2:0;
  return {hand:counts(cards(p.hand)),stock:visibleStock(p),slots:Math.min(stadium==='Sky Field'?8:5,5)-p.bench.filter(pk).length,fairy:has(p,'C'),pivot,canLatias:!noRetreat&&basic,canFloat:!noRetreat&&toolLive&&!ownTool.length&&!p.cannotPlayToolCards,manual:manual(s,p),valley:stadium==='Dimension Valley',canValley,needValley,items:!p.cannotPlayItemCards,support:p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,sealHost,usedSeal:p.usedVSTAR||lock,gust,tools:toolLive,toolPlay:!p.cannotPlayToolCards,canLele:!lock,spare:safeDiscards(p).length};
 }
 function better(s,p,o,t,gust){
  if(!has(p,'C')||['Silent Lab','Path to the Peak'].includes(st(s)))return false;
  const rem=(pk(t)?.hp??Infinity)+(t.hpBonus??0)-(t.damage??0)+Math.max(0,Number(t.damageReductionNextTurn)||0);
  const count=p.bench.filter(pk).length+o.bench.filter(pk).length;
  const en=rows(p).reduce((a,x)=>a+nP(x),0);
  const mod=st(s)==='Dimension Valley'?-1:st(s).startsWith('Wondrous Labyrinth')?1:0;
  return (gust?rows(p):[p.active]).some(x=>{
   if(name(x)===N.C)return (20+20*count)*2>=rem&&nP(x)>=Math.max(1,2+mod);
   if(name(x)==='Shadow Rider Calyrex VMAX')return (10+30*en)*2>=rem&&nP(x)>=Math.max(1,3+mod);
   if(name(x)===N.L)return 400>=rem&&nP(x)>=Math.max(2,3+mod);
   return false;
  });
 }
 function choose(s,p,q){
  if(!pending)return null;
  const z=pending;
  if(z.kind==='lele'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return new ResolvePromptAction(q.id,true);
  if(z.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const c=safeDiscards(p).find(c=>qvalid(s,q,[c]));if(c)return new ResolvePromptAction(q.id,[c]);failed=true;return null;
  }
  if(z.kind==='bird'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return new ResolvePromptAction(q.id,true);
  if(z.kind==='bird'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_ATTACH){
   const e=cards(q.cards).filter(c=>c.name===N.E).slice(0,2);pending=null;
   if(e.length===2&&qvalid(s,q,e)){audit.push({turn,why:'joint-cruel-charge',count:2});return new ResolvePromptAction(q.id,e);}failed=true;execution=null;return null;
  }
  if(z.kind==='prime'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   const o=s.players.find(x=>x.id!==id),x=q.playerType===PlayerType.TOP_PLAYER?o.bench[z.oppIndex]:q.playerType===PlayerType.BOTTOM_PLAYER?p.bench[z.ownIndex]:null;
   if(x&&qvalid(s,q,[x])){audit.push({turn,why:'joint-prime-target',name:name(x)});return new ResolvePromptAction(q.id,[x]);}failed=true;return null;
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&(z.kind==='arven'?q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND:['fog','letter','treasure','seal','lele'].includes(z.kind)&&q.message===GameMessage.CHOOSE_CARD_TO_HAND)){
   const pool=cards(q.cards),sel=[];
   for(const k of z.targets??[]){const c=pool.find(c=>c.name===N[k]&&!sel.includes(c));if(c)sel.push(c);else missing.add(k);}
   if(z.kind==='arven'){
    // A missing requested category may still allow the exact useful card.
    // If both planned cards exist, the combined prompt must validate them.
    if(!qvalid(s,q,sel)){
     const it=sel.find(c=>c.trainerType===TrainerType.ITEM),tl=sel.find(c=>c.trainerType===TrainerType.TOOL);
     for(const a of [it?[it]:[],tl?[tl]:[],[]])if(qvalid(s,q,a)){pending=null;failed=true;return new ResolvePromptAction(q.id,a);}
     failed=true;return null;
    }
   }
   if(qvalid(s,q,sel)){audit.push({turn,why:'joint-'+z.kind+'-result',selected:sel.map(c=>c.name),wanted:z.targets});pending=null;return new ResolvePromptAction(q.id,sel);}
   // A mandatory untyped Seal search cannot legally fail. Delegate rather
   // than supplying a fabricated card or a forbidden empty response.
   pending=null;failed=true;
  }
  return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;execution=null;failed=false;missing=new Set();rootSteps=0;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return choose(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){if(pending.kind!=='prime')failed=true;pending=null;}
  if(failed||rootSteps>18)return old(s);
  if(execution){
   const x=p.bench[execution.ownIndex],t=o.bench[execution.oppIndex];
   if(name(p.active)===N.A){execution=null;return old(s);}
   if(name(x)!==N.A||!targetGood(t)){execution=null;return old(s);}
   const need=st(s)==='Dimension Valley'?2:3;
   if(nP(x)<need&&nP(x)===need-1&&manual(s,p)){
    const a=play(s,p,'E','joint-bird-manual',target(SlotType.BENCH,execution.ownIndex));if(a){rootSteps++;return a;}
   }
   if(nP(x)>=need){
    const a=play(s,p,'G','joint-prime-play');if(a){pending={kind:'prime',...execution};rootSteps++;return a;}
   }
   failed=true;execution=null;return old(s);
  }
  let ctx,r,oppIndex=-1;
  if(targetGood(o.active)&&!better(s,p,o,o.active,false)){
   ctx=context(s,p,o,false);if(ctx)r=planRoute(ctx);
  }
  if(!r&&!p.cannotPlayItemCards){
   oppIndex=o.bench.findIndex(x=>targetGood(x)&&!better(s,p,o,x,true));
   if(oppIndex>=0){ctx=context(s,p,o,true);if(ctx)r=planRoute(ctx);}
  }
  if(!r)return old(s);
  function step(a,z){if(a){rootSteps++;pending=z??null;audit.push({turn,why:'joint-plan-commit',route:r.route,cost:r.cost,nodes:r.nodes,steps:r.steps.map(x=>({kind:x.kind,targets:x.targets}))});return a;}failed=true;return old(s);}
  const x=r.steps[0];
  if(x){
   if(x.kind==='seal'){
    const host=loc(p).find(v=>toolCards(v.x).some(c=>c.name===N.S)&&[N.V,'Shadow Rider Calyrex VMAX'].includes(name(v.x)));
    return step(host&&emit(s,new UseAbilityAction(id,'Star Alchemy',host.t),'joint-seal-use',{wanted:x.targets}),x);
   }
   if(x.kind==='attach-seal'||x.kind==='attach-active-seal'){
    const host=loc(p).find(v=>[N.V,'Shadow Rider Calyrex VMAX'].includes(name(v.x))&&!toolCards(v.x).length&&(x.kind==='attach-seal'?v.x!==p.active:v.x===p.active));
    return step(host&&play(s,p,'S','joint-seal-host',host.t));
   }
   if(x.kind==='host')return step(play(s,p,'V','joint-bench-host',target(SlotType.BENCH,free(s,p))));
   if(x.kind==='lele')return step(play(s,p,'W','joint-lele',target(SlotType.BENCH,free(s,p))),x);
   return step(play(s,p,x.consume,'joint-'+x.kind+'-play'),x);
  }
  if(r.valley&&st(s)!=='Dimension Valley')return step(play(s,p,'D','joint-valley'));
  if(!has(p,'C'))return step(play(s,p,'C','joint-bench-clef',target(SlotType.BENCH,free(s,p))));
  if(r.route==='latias'&&!has(p,'L'))return step(play(s,p,'L','joint-bench-latias',target(SlotType.BENCH,free(s,p))));
  if(r.route==='float'&&!toolCards(p.active).some(c=>c.name===N.R))return step(play(s,p,'R','joint-float',target(SlotType.ACTIVE)));
  if(r.route==='prime'){
   const ownIndex=free(s,p);execution={ownIndex,oppIndex};
   return step(play(s,p,'A','joint-bird-for-prime',target(SlotType.BENCH,ownIndex)),{kind:'bird'});
  }
  // Existing Articuno overlay owns direct bench trigger, manual and attack.
  return old(s);
 };
 return audit;
}
module.exports={N,counts,planRoute,installJoint};
