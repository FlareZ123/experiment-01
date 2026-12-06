'use strict';
// Exact Aichi rank15 source-only intervention. No opponent hidden zones or own
// hidden deck identities at decision roots. Native prompts and actions are
// validated; only actual root dispatches are counted as interventions.
const path=require('node:path');
const assert=require('node:assert/strict');
const BUN='Bunnelby PRC',ODD='Oddish UNB',GLOOM='Gloom UNB',AOR='Vileplume AOR',BUS='Vileplume BUS',MEGA='Mega Lopunny ex PFL',TM='Technical Machine: Evolution PAR',JET='Jet Energy PAL',GH='Guzma & Hala CEC',POFF='Buddy-Buddy Poffin TEF',TAG='Tag Call CEC';
const LINE=new Set([ODD,GLOOM,AOR,BUS]);
const cards=z=>z?.cards??[];
const pk=x=>x?.getPokemonCard?.();
const full=x=>pk(x)?.fullName;
const owned=p=>[p.active,...p.bench];
const names=p=>owned(p).map(full).filter(Boolean);
const held=(p,n)=>cards(p.hand).find(c=>c.fullName===n);
const tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
const attached=x=>cards(x?.energies);
function possible(deckIds,p,name){
 // Physical copies in visible zones are subtracted; remaining is deck OR
 // Prizes, not a claim that the card can actually be searched.
 const zones=[p.hand,p.discard,p.lostzone,p.supporter,p.stadium,...owned(p)];
 const visible=new Set(zones.flatMap(cards).concat(owned(p).flatMap(x=>[...tools(x),...attached(x)])));
 return Math.max(0,deckIds.filter(n=>n===name).length-[...visible].filter(c=>c.fullName===name).length);
}
function desiredPoffin({board,hand,free,oddishPossible,bunnelbyPossible,turn}){
 const wanted=[],needed=Math.max(0,2-board.filter(n=>LINE.has(n)).length-hand.filter(n=>n===ODD).length);
 if(turn<=6&&!board.includes(BUN)&&!hand.includes(BUN)&&bunnelbyPossible>0&&free>needed)wanted.push(BUN);
 for(let i=0;i<Math.min(needed,oddishPossible);i++)wanted.push(ODD);
 return wanted.slice(0,Math.min(2,free));
}
function chooseWanted(pool,wanted,max,valid){
 const ordered=[];
 for(const n of wanted){
  const c=pool.find(c=>c.fullName===n&&!ordered.includes(c));
  if(c)ordered.push(c);
 }
 // Maximum/minimum choice rules may make a one-card partial invalid.
 for(let k=Math.min(max,ordered.length);k>=1;k--){
  function visit(i,out){
   if(out.length===k)return valid(out)?out:null;
   for(let j=i;j<ordered.length;j++){const v=visit(j+1,[...out,ordered[j]]);if(v)return v;}
   return null;
  }
  const v=visit(0,[]);if(v)return v;
 }
 return null;
}
function chooseGhCost(hand,source,board,needEnergy,needTool){
 const remaining=hand.filter(c=>c!==source);
 const protect=new Set([ODD,GLOOM,AOR,BUS,BUN,POFF,MEGA,'Buneary PFL','Pidgey FLF','Pidgeot ex OBF','Pidgeotto MEW','Pidgeotto TEU']);
 if(needEnergy)protect.add(JET);
 if(needTool)protect.add(TM);
 const counts=new Map();
 for(const c of remaining)counts.set(c.fullName,(counts.get(c.fullName)??0)+1);
 const score=c=>{
  if(protect.has(c.fullName))return counts.get(c.fullName)>1?1:-100;
  if(/Energy/.test(c.name??c.fullName))return needEnergy?-100:0;
  if(c.fullName===TM||c.fullName===JET)return -100;
  return /Tag Call|Xtransceiver|Guzma & Hala|Karen/.test(c.fullName)?5:2;
 };
 const sorted=[...remaining].sort((a,b)=>score(b)-score(a)),out=[];
 for(const c of sorted){
  if(score(c)<0)continue;
  if(protect.has(c.fullName)&&counts.get(c.fullName)-out.filter(x=>x.fullName===c.fullName).length<=1)continue;
  out.push(c);if(out.length===2)return out;
 }
 return null;
}
function busWindow({own,opponent,opponentAllBasic,sourceActive}){
 return own.includes(AOR)&&own.includes(BUS)&&sourceActive!==BUS&&opponent.length>0&&opponentAllBasic;
}
function nativeOptions(mode){
 if(!['baseline','bunnelby','dual-lock'].includes(mode))throw Error('invalid rank15 source mode');
 return mode==='baseline'?{}:{bunnelbyK0SafeEvolution:true,bunnelbyObservedK1:true,bunnelbyTargetAwareEvolution:true,bunnelbyGuzmaHalaMode1:true,bunnelbyGuzmaHalaSearch:true};
}
function createRank15Source({seat,mode,deckIds}){
 assert.ok([0,1].includes(seat));assert.equal(deckIds.length,60);
 assert.ok([BUN,ODD,GLOOM,AOR,BUS,TM,GH].every(n=>deckIds.includes(n)),'not the published rank15 source family');
 const opts=nativeOptions(mode),audit=[],pub={firstAor:null,firstBus:null,firstDualBoard:null,firstBusActive:null,firstDualActive:null,firstMegaActive:null};
 let store,bot,old,last=null,pending=null,turn=-1,attempted=new Set();
 const id=seat===0?101:202;
 function attachStore(s){assert.ok(!store);store=s;}
 function onDispatched(st,action,ordinal,actor,turnBefore){
  if(last&&actor===seat){audit.push({...last.row,ordinal,dispatched:action===last.action,actual:action.constructor.name});last=null;}
  const p=st.state?.players?.[seat];if(!p)return;
  const n=names(p),mark=k=>{if(pub[k]===null)pub[k]={turn:st.state.turn,turnBefore,ordinal};};
  if(n.includes(AOR))mark('firstAor');
  if(n.includes(BUS))mark('firstBus');
  if(n.includes(AOR)&&n.includes(BUS))mark('firstDualBoard');
  if(full(p.active)===BUS){mark('firstBusActive');if(n.includes(AOR))mark('firstDualActive');}
  if(full(p.active)===MEGA)mark('firstMegaActive');
 }
 function attachAgent(ai){
  if(mode!=='dual-lock')return;
  assert.ok(store&&!bot);bot=ai;old=ai.decodeNextAction;
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {Stage}=engine('game/store/card/card-types');
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
  const proposal=(s,a,why,detail={})=>{last={action:a,row:{turn:s.turn,why,...detail}};return a;};
  const emit=(s,a,why,detail={})=>valid(s,a)?proposal(s,a,why,detail):null;
  const play=(s,p,c,t,why,detail={})=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName,...detail});
  const cap=s=>StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5;
  const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<cap(s)&&!pk(x)&&cards(x).length===0);
  const targetOf=(p,x)=>x===p.active?target(SlotType.ACTIVE):target(SlotType.BENCH,p.bench.indexOf(x));
  const hasTM=x=>tools(x).some(c=>c.fullName===TM);
  const canAttach=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const could=(p,n)=>possible(deckIds,p,n)>0;
  const possibleNext=(p,x)=>{
   const n=full(x);return n===ODD?could(p,GLOOM):n===GLOOM?could(p,AOR)||could(p,BUS):false;
  };
  const safeResolve=(s,q,value,why)=>{try{if(q.validate(value,s))return proposal(s,new ResolvePromptAction(q.id,value),why,{prompt:String(q.id),choice:Array.isArray(value)?value.map(c=>c.fullName??full(c)):value});}catch{}return null;};
  const rootPrompt=(s,p,q,o)=>{
   if(s!==store.state||q.playerId!==id||q.result!==undefined)return null;
   const inEvolution=s.phase===GamePhase.ATTACK&&full(p.active)===BUN&&hasTM(p.active);
   if(inEvolution&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&
      (p.bench.some(x=>possibleNext(p,x))||cards(o.deck).length<=2)){
    return safeResolve(s,q,true,'barrage-continue');
   }
   if(inEvolution&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
    const stages=p.bench.filter(x=>possibleNext(p,x)).sort((a,b)=>Number(full(b)===GLOOM)-Number(full(a)===GLOOM));
    const max=Math.min(q.options?.max??2,stages.length);
    for(let k=max;k>=1;k--){
     for(let i=0;i<stages.length;i++){
      const group=stages.slice(i,i+k);if(group.length!==k)continue;
      const a=safeResolve(s,q,group,'evolution-lock-target');if(a)return a;
     }
    }
   }
   if(inEvolution&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&(q.options?.max??1)===1){
    const n=names(p),prefer=[...(!n.includes(AOR)?[AOR]:[]),...(!n.includes(BUS)?[BUS]:[]),GLOOM,AOR,BUS];
    for(const name of prefer)for(const c of cards(q.cards).filter(x=>x.fullName===name)){
     const a=safeResolve(s,q,[c],'evolution-lock-stage');if(a)return a;
    }
   }
   if(pending?.kind==='gh'&&q instanceof SelectOptionPrompt&&q.message===GameMessage.CHOOSE_OPTION&&String(q.values?.[1]).includes('Discard 2 cards')){
    const a=safeResolve(s,q,1,'gh-resource-mode');if(a)return a;
   }
   if(pending?.kind==='gh'&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const pool=cards(q.cards);
    if(pending.cost.every(c=>pool.includes(c))){
     const a=safeResolve(s,q,pending.cost,'gh-protected-payment');if(a)return a;
    }
   }
   if(!(q instanceof ChooseCardsPrompt)||q.cards!==p.deck||!pending)return null;
   const k=pending;
   if(k.kind==='poffin'&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
    const choice=chooseWanted(cards(q.cards),k.wanted,q.options?.max??2,v=>q.validate(v,s));
    pending=null;if(choice)return safeResolve(s,q,choice,'poffin-lock-basics');
   }
   if(k.kind==='tag'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const choice=chooseWanted(cards(q.cards),[GH,GH],q.options?.max??2,v=>q.validate(v,s));
    pending=null;if(choice)return safeResolve(s,q,choice,'tag-gh');
   }
   if(k.kind==='gh'&&q.options?.max===3){
    const prefer=[TM,JET,'Artazon PAL']; // three distinct categories
    const choice=chooseWanted(cards(q.cards),prefer,3,v=>q.validate(v,s));
    pending=null;if(choice)return safeResolve(s,q,choice,'gh-tm-jet-artazon');
   }
   return null;
  };
  function root(s,p,o){
   const n=names(p),f=free(s,p),h=cards(p.hand),lineCount=n.filter(x=>LINE.has(x)).length;
   const active=full(p.active),opp=names(o);
   const bun=owned(p).find(x=>full(x)===BUN),mega=owned(p).find(x=>full(x)===MEGA);
   const energy=()=>h.find(c=>c.fullName===JET)||h.find(c=>c.name==='Grass Energy')||h.find(c=>/Colorless Energy|Capture Energy/.test(c.name));
   const needLock=lineCount<2||!n.includes(AOR)||!n.includes(BUS);
   const wanted=desiredPoffin({board:n,hand:h.map(c=>c.fullName),free:f.length,oddishPossible:possible(deckIds,p,ODD),bunnelbyPossible:possible(deckIds,p,BUN),turn:s.turn});
   if(needLock&&f.length&&lineCount<2){
    const a=play(s,p,held(p,ODD),target(SlotType.BENCH,f[0].i),'bench-lock-root');if(a)return a;
   }
   if(needLock&&f.length&&s.turn<=6&&!bun&&f.length>Math.max(0,2-lineCount)){
    const a=play(s,p,held(p,BUN),target(SlotType.BENCH,f[0].i),'bench-barrage-root');if(a)return a;
   }
   if(needLock&&wanted.length&&!attempted.has('poffin')&&!p.cannotPlayItemCards){
    const a=play(s,p,held(p,POFF),board,'poffin-lock-search',{wanted});if(a){pending={kind:'poffin',wanted};attempted.add('poffin');return a;}
   }
   // Develop Gloom before the native attack. Do not prioritize a premature
   // AOR self-lock while a second available Oddish can be established.
   for(const x of owned(p).filter(x=>full(x)===ODD)){
    const a=play(s,p,held(p,GLOOM),targetOf(p,x),'manual-gloom');if(a)return a;
   }
   const stages=p.bench.some(x=>possibleNext(p,x));
   if(bun&&stages&&needLock){
    const wantTM=!hasTM(bun)&&!held(p,TM)&&could(p,TM);
    const wantJet=bun!==p.active&&!held(p,JET)&&could(p,JET);
    const support=held(p,GH),cost=support&&chooseGhCost(h,support,n,attached(bun).length===0,!hasTM(bun));
    if((wantTM||wantJet)&&canSupport(s,p)){
     if(support&&cost&&!attempted.has('gh')){
      const a=play(s,p,support,board,'gh-lock-bridge',{wantTM,wantJet});if(a){pending={kind:'gh',cost};attempted.add('gh');return a;}
     }
     if(!support&&could(p,GH)&&!attempted.has('tag')){
      const a=play(s,p,held(p,TAG),board,'tag-lock-bridge');if(a){pending={kind:'tag'};attempted.add('tag');return a;}
     }
    }
    if(!hasTM(bun)&&tools(bun).length===0){
     const a=play(s,p,held(p,TM),targetOf(p,bun),'attach-evolution-tm');if(a)return a;
    }
    if(hasTM(bun)){
     if(bun!==p.active&&canAttach(s,p)){
      const a=play(s,p,held(p,JET),targetOf(p,bun),'jet-barrage-pivot');if(a)return a;
     }
     if(bun===p.active&&attached(bun).length===0&&canAttach(s,p)){
      const a=play(s,p,energy(),targetOf(p,bun),'fund-evolution');if(a)return a;
     }
     if(bun!==p.active&&attached(bun).length&&p.retreatedTurn!==s.turn){
      const a=emit(s,new RetreatAction(id,p.bench.indexOf(bun)),'retreat-to-barrage');if(a)return a;
     }
    }
   }
   // Normal hand evolution into the complementary lock. AOR is held back
   // only when a visible unused search could finish the second chain.
   for(const x of owned(p).filter(x=>full(x)===GLOOM)){
    const wantedStages=[...(!n.includes(AOR)&&!(lineCount<2&&wanted.length&&held(p,POFF)&&!p.cannotPlayItemCards)?[AOR]:[]),...(!n.includes(BUS)?[BUS]:[])];
    for(const name of wantedStages){
     const a=play(s,p,held(p,name),targetOf(p,x),'manual-lock-stage');if(a)return a;
    }
   }
   // Vileplume BUS is an ACTIVE Basic-attack lock, not Supporter lock.
   // Commit retreat energy only while the whole visible opponent board
   // consists of Basics, and both complementary stages are established.
   if(busWindow({own:n,opponent:opp,opponentAllBasic:owned(o).filter(pk).every(x=>pk(x).stage===Stage.BASIC),sourceActive:active})){
    const i=p.bench.findIndex(x=>full(x)===BUS);
    if(i>=0&&p.retreatedTurn!==s.turn){
     const a=emit(s,new RetreatAction(id,i),'activate-basic-attack-lock');if(a)return a;
     if(active===BUN&&attached(p.active).length===1&&canAttach(s,p)){
      const a=play(s,p,h.find(c=>c.name==='Grass Energy'),target(SlotType.ACTIVE),'fund-bus-retreat');if(a)return a;
     }
    }
   }
   // Mega Lopunny's Spiky Hopper ignores effects on the defending Pokémon.
   // Pay for the actual wall KO, not a generic high-damage rule-box attack.
   if(full(o.active)==='Mimikyu PAL'&&mega){
    if(mega===p.active){
     const a=emit(s,new AttackAction(id,'Spiky Hopper'),'spiky-hopper-wall');if(a)return a;
     if(canAttach(s,p)){const a=play(s,p,energy(),target(SlotType.ACTIVE),'fund-wall-bypass');if(a)return a;}
    }else{
     const st=StateUtils.getStadiumCard(s)?.name??'';
     const cost=st.startsWith('Wondrous Labyrinth')?3:2;
     const units=attached(mega).reduce((sum,c)=>sum+(c.name==='Double Colorless Energy'&&st!=='Temple of Sinnoh'?2:1),0);
     if(units>=cost&&p.retreatedTurn!==s.turn){
      const a=emit(s,new RetreatAction(id,p.bench.indexOf(mega)),'pivot-wall-bypass');if(a)return a;
     }
     if(units+1>=cost&&canAttach(s,p)){
      const a=play(s,p,held(p,JET),targetOf(p,mega),'jet-wall-bypass');if(a)return a;
     }
    }
   }
   return null;
  }
  // Defer only optional non-line Basics when their bench slot is needed.
  // Leave native later tactics available rather than issuing a forced pass.
  const wraps=[];
  for(const tactic of ai.tactics??[]){
   if(typeof tactic.useTactic!=='function')continue;
   const original=tactic.useTactic;
   tactic.useTactic=function(s,p){
    const a=original.call(this,s,p);
    if(s!==store.state||p.id!==id||s.phase!==GamePhase.PLAYER_TURN||s.turn>6||
       a?.constructor?.name!=='PlayCardAction'||a.target?.slot!==SlotType.BENCH)return a;
    const c=p.hand.cards[a.handIndex],n=names(p),needed=Math.min(2-n.filter(x=>LINE.has(x)).length,possible(deckIds,p,ODD)+Number(!!held(p,ODD)));
    if(n.includes(BUN)&&needed>0&&free(s,p).length<=needed&&c?.stage===Stage.BASIC&&c.fullName!==ODD)return undefined;
    return a;
   };
   wraps.push([tactic,original]);
  }
  ai.decodeNextAction=function(s){
   if(s!==store.state)return old.call(ai,s);
   if(last){audit.push({...last.row,dispatched:false,reason:'superseded'});last=null;}
   const p=s.players[seat],o=s.players[1-seat];
   if(!p||!o)return old.call(ai,s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q)return rootPrompt(s,p,q,o)||old.call(ai,s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.activePlayer!==seat)return old.call(ai,s);
   if(turn!==s.turn){turn=s.turn;attempted=new Set();}
   pending=null;
   return root(s,p,o)||old.call(ai,s);
  };
  ai.__rank15Restore=()=>{for(const [t,o] of wraps)t.useTactic=o;};
 }
 function close(){if(bot){bot.decodeNextAction=old;bot.__rank15Restore?.();delete bot.__rank15Restore;}}
 return {version:'agent31-rank15-source-v1-'+mode,nativeOptions:opts,attachStore,attachAgent,onDispatched,close,audit,public:pub};
}
module.exports={BUN,ODD,GLOOM,AOR,BUS,TM,JET,GH,POFF,TAG,possible,desiredPoffin,chooseWanted,chooseGhCost,busWindow,nativeOptions,createRank15Source};
