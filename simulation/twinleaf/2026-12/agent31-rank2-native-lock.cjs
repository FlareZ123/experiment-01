'use strict';
// Exact rank2 original-list control policy. No detached frontier or hidden roots.
const path=require('node:path'),assert=require('node:assert/strict');
const {possible,chooseWanted}=require('./agent31-rank15-source-v2.cjs');
const BUN='Bunnelby PRC',ODD='Oddish UNB',GLOOM='Gloom UNB',AOR='Vileplume AOR',PUP='Lillipup CEC',HERD='Herdier SUM',STOUT='Stoutland BCR',PIDGEY='Pidgey MEW',OTTO='Pidgeotto TEU',BIRD='Pidgeot ex OBF',FAN='Fan Rotom SCR',TM='Technical Machine: Evolution PAR',GH='Guzma & Hala CEC',TAG='Tag Call CEC',JET='Jet Energy PAL',CAP='Capture Energy RCL',ART='Artazon PAL',HOOD='Stealthy Hood UNB',MEM='Memory Energy LOT';
const lines=[[ODD,GLOOM,AOR],[PUP,HERD,STOUT],[PIDGEY,OTTO,BIRD]];
const cards=z=>z?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,owned=p=>[p.active,...p.bench],names=p=>owned(p).map(full).filter(Boolean),held=(p,n)=>cards(p.hand).find(c=>c.fullName===n),tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
function missingRoots(board,hand,canFind){return [BUN,ODD,PUP,PIDGEY].filter(n=>!hand.includes(n)&&!board.includes(n)&&!lines.some(l=>l[0]===n&&l.some(x=>board.includes(x)))&&canFind(n));}
function ghCost(h,source){const protectedNames=new Set([...lines.flat(),BUN,FAN,TM,JET,CAP,HOOD,MEM,'Grass Energy MEE']);const remain=h.filter(x=>x!==source),out=[];for(const c of remain.slice().sort((a,b)=>Number(protectedNames.has(a.fullName))-Number(protectedNames.has(b.fullName)))){if(protectedNames.has(c.fullName)&&remain.filter(x=>x.fullName===c.fullName).length-out.filter(x=>x.fullName===c.fullName).length<=1)continue;out.push(c);if(out.length===2)return out;}return null;}
function createRank2Native({seat,deckIds,mode='native-lock'}){
 assert.ok([0,1].includes(seat));assert.equal(deckIds.length,60);assert.ok([BUN,ODD,GLOOM,AOR,PUP,HERD,STOUT,TM,GH].every(n=>deckIds.includes(n)));
 const v2=mode==='native-lock-v2';
 const id=seat===0?101:202,audit=[],pub={firstAor:null,firstStoutland:null,firstStoutlandActive:null,firstDualActive:null,firstPidgeot:null,firstHoodedAor:null};
 let store,bot,old,last=null,pending=null,turn=-1,attempted=new Set(),wraps=[];
 function attachStore(s){assert.ok(!store);store=s;}
 function onDispatched(s,a,ordinal,actor,turnBefore){
  if(last&&actor===seat){audit.push({...last.row,ordinal,dispatched:a===last.action,actual:a.constructor.name});last=null;}
  const p=s.state?.players?.[seat];if(!p)return;const n=names(p),mark=k=>{if(pub[k]===null)pub[k]={turn:s.state.turn,turnBefore,ordinal}};
  if(n.includes(AOR))mark('firstAor');if(n.includes(STOUT))mark('firstStoutland');if(full(p.active)===STOUT){mark('firstStoutlandActive');if(n.includes(AOR))mark('firstDualActive');}
  if(n.includes(BIRD))mark('firstPidgeot');if(owned(p).some(x=>full(x)===AOR&&tools(x).some(c=>c.fullName===HOOD)))mark('firstHoodedAor');
 }
 function attachAgent(ai){
  assert.ok(store&&!bot);bot=ai;old=ai.decodeNextAction;
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction,UseStadiumAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {GamePhase}=engine('game/store/state/state'),{GameMessage}=engine('game/game-message'),{StateUtils}=engine('game/store/state-utils'),{Stage}=engine('game/store/card/card-types');
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
  const proposal=(s,a,why,detail={})=>{last={action:a,row:{turn:s.turn,why,...detail}};return a;};
  const emit=(s,a,why,detail={})=>valid(s,a)?proposal(s,a,why,detail):null;
  const play=(s,p,c,t,why,detail={})=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName,...detail});
  const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  const targetOf=(p,x)=>x===p.active?target(SlotType.ACTIVE):target(SlotType.BENCH,p.bench.indexOf(x));
  const could=(p,n)=>possible(deckIds,p,n)>0,canAttach=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const next=n=>lines.map(l=>l[l.indexOf(n)+1]).find((x,i)=>lines[i].includes(n)&&x),possibleNext=(p,x)=>{const n=next(full(x));return !!n&&could(p,n)};
  const hasTM=x=>tools(x).some(c=>c.fullName===TM),energy=x=>cards(x?.energies).length;
  const surcharge=s=>StateUtils.getStadiumCard(s)?.name?.startsWith('Wondrous Labyrinth')?1:0;
  const ready=(s,p,x)=>s.turn>1&&x===p.active&&energy(x)>=1+surcharge(s);
  const resolve=(s,q,v,why)=>{try{if(q.validate(v,s))return proposal(s,new ResolvePromptAction(q.id,v),why,{choice:Array.isArray(v)?v.map(c=>c.fullName??full(c)):v})}catch{}return null};
  function prompt(s,p,q,o){
   if(q.playerId!==id||q.result!==undefined)return null;
   const evolution=s.phase===GamePhase.ATTACK&&full(p.active)===BUN&&hasTM(p.active);
   if(evolution&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&(p.bench.some(x=>possibleNext(p,x))||cards(o.deck).length<=2))return resolve(s,q,true,'barrage-evolve-again');
   if(evolution&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
    const stages=p.bench.filter(x=>possibleNext(p,x)).sort((a,b)=>[GLOOM,HERD,ODD,PUP,OTTO,PIDGEY].indexOf(full(a))-[GLOOM,HERD,ODD,PUP,OTTO,PIDGEY].indexOf(full(b)));
    for(let k=Math.min(q.options?.max??2,stages.length);k>=1;k--)for(let i=0;i<=stages.length-k;i++){const a=resolve(s,q,stages.slice(i,i+k),'evolve-lock-target');if(a)return a;}
   }
   if(evolution&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&(q.options?.max??1)===1){
    const n=names(p),want=[...(!n.includes(AOR)?[AOR]:[]),STOUT,GLOOM,HERD,BIRD,OTTO,AOR];
    for(const name of want)for(const c of cards(q.cards).filter(x=>x.fullName===name)){const a=resolve(s,q,[c],'evolve-lock-stage');if(a)return a;}
   }
   if(pending?.kind==='gh'&&q instanceof SelectOptionPrompt&&q.message===GameMessage.CHOOSE_OPTION&&String(q.values?.[1]).includes('Discard 2 cards'))return resolve(s,q,1,'gh-resource-mode');
   if(pending?.kind==='gh'&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending.cost.every(c=>cards(q.cards).includes(c)))return resolve(s,q,pending.cost,'gh-protected-payment');
   if(v2&&pending?.kind==='trap-guzma'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
    const x=q.playerType===PlayerType.TOP_PLAYER?o.bench[pending.oppIndex]:q.playerType===PlayerType.BOTTOM_PLAYER?p.bench[pending.ownIndex]:null;
    if(x){const a=resolve(s,q,[x],'trap-guzma-choice');if(a)return a;}
   }
   if(v2&&pending?.kind==='recover'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard){
    const picked=chooseWanted(cards(q.cards),pending.wanted,q.options?.max??3,v=>q.validate(v,s));pending=null;if(picked){const a=resolve(s,q,picked,'recovery-choice');if(a)return a;}
   }
   if(!(q instanceof ChooseCardsPrompt)||q.cards!==p.deck||!pending)return null;
   const k=pending;let want=k.wanted;
   if(k.kind==='gh'&&q.options?.max===3)want=[TM,JET,ART];else if(k.kind==='gh')return null;
   if(!want)return null;
   const picked=chooseWanted(cards(q.cards),want,q.options?.max??1,v=>q.validate(v,s));
   pending=null;return picked?resolve(s,q,picked,k.kind+'-search'):null;
  }
  function root(s,p,o){
   const n=names(p),h=cards(p.hand),f=free(s,p),roots=missingRoots(n,h.map(c=>c.fullName),x=>could(p,x));
   const bun=owned(p).find(x=>full(x)===BUN),plume=owned(p).find(x=>full(x)===AOR),stout=owned(p).find(x=>full(x)===STOUT),bird=owned(p).find(x=>full(x)===BIRD);
   const ownCount=cards(p.deck).length,oppCount=cards(o.deck).length;
   const locked=plume&&stout===p.active&&full(o.active)!=='Wobbuffet PHF';
   const opponentStranded=energy(o.active)===0&&pk(o.active)&&!names(o).includes('Latias ex SSP');
   const discard=cards(p.discard),supporterNames=['Team Yell\'s Cheer BRS','Lusamine CIN','Karen XYP','Guzma BUS','Plumeria BUS','Faba LOT','Bellelba & Brycen-Man CEC'];
   const recCards=[...supporterNames,...lines.flat(),BUN,FAN].filter(n=>discard.some(c=>c.fullName===n));
   if(v2&&canSupport(s,p)&&!attempted.has('recover')&&(ownCount<=4||locked&&ownCount<=oppCount+2)){
    const yell=held(p,"Team Yell's Cheer BRS"),lus=held(p,'Lusamine CIN'),kar=held(p,'Karen XYP');
    // Recycle three legal actual discard targets; prioritize further recovery.
    if(yell&&recCards.length){const a=play(s,p,yell,board,'recycle-deck-runway',{ownCount,oppCount});if(a){pending={kind:'recover',wanted:recCards};attempted.add('recover');return a;}}
    const luTargets=supporterNames.filter(n=>n!=='Lusamine CIN'&&discard.some(c=>c.fullName===n));
    if(lus&&luTargets.length&&ownCount>=1&&(luTargets.includes("Team Yell's Cheer BRS")||luTargets.includes('Karen XYP'))){const a=play(s,p,lus,board,'recover-runway-supporter',{ownCount,oppCount});if(a){pending={kind:'recover',wanted:luTargets};attempted.add('recover');return a;}}
    const ownPokemon=discard.filter(c=>c.superType===1||c.cardType!==undefined&&c.hp!==undefined).length;
    const oppPokemon=cards(o.discard).filter(c=>c.superType===1||c.cardType!==undefined&&c.hp!==undefined).length;
    if(kar&&ownPokemon>0&&(ownCount<=1||ownPokemon>oppPokemon)){const a=play(s,p,kar,board,'karen-runway',{ownCount,oppCount});if(a){attempted.add('recover');return a;}}
   }
   if(v2&&plume&&stout){
    if(canAttach(s,p)&&!cards(stout.energies).some(c=>c.fullName===MEM)&&held(p,MEM)){
     const a=play(s,p,held(p,MEM),targetOf(p,stout),'fund-sentinel-retreat-lock');if(a)return a;
    }
    if(stout!==p.active&&canSupport(s,p)&&s.turn>2&&!attempted.has('trap-guzma')){
     const targets=o.bench.map((x,i)=>({x,i})).filter(({x})=>pk(x)&&energy(x)===0&&(pk(x).retreat?.length??0)>=1&&!tools(x).some(c=>c.name==='Float Stone')&&full(x)!=='Wobbuffet PHF'&&full(x)!=='Latias ex SSP').sort((a,b)=>(pk(b.x).retreat?.length??0)-(pk(a.x).retreat?.length??0));
     if(targets.length&&!names(o).includes('Latias ex SSP')){
      const a=play(s,p,held(p,'Guzma BUS'),board,'trap-with-sentinel',{target:full(targets[0].x)});if(a){pending={kind:'trap-guzma',oppIndex:targets[0].i,ownIndex:p.bench.indexOf(stout)};attempted.add('trap-guzma');return a;}
     }
    }
    if(locked&&opponentStranded&&s.turn>1){
     const a=emit(s,new AttackAction(id,'Baby-Doll Eyes'),'sentinel-retreat-denial');if(a)return a;
     // Preserve own deck when the opponent must draw first and cannot attack.
     if(ownCount>oppCount+1&&typeof PassTurnAction==='function'){
      const pass=emit(s,new PassTurnAction(id),'conserve-winning-lock-runway',{ownCount,oppCount});if(pass)return pass;
     }
    }
   }
   const basic=[ODD,PUP,BUN,PIDGEY,FAN],haveLine=name=>lines.some(l=>l[0]===name&&l.some(x=>n.includes(x)));
   for(const name of basic){if(!f.length||n.includes(name)||haveLine(name)||name===FAN&&s.turn>2)continue;const a=play(s,p,held(p,name),target(SlotType.BENCH,f[0].i),'bench-core');if(a)return a;}
   if(s.turn<=2&&!attempted.has('fan')){
    const fan=owned(p).find(x=>full(x)===FAN);
    if(fan){const want=[...roots.filter(x=>x!==ODD),...(!n.includes(HERD)&&!n.includes(STOUT)&&!held(p,HERD)?[HERD]:[]),...(!bird&&!held(p,OTTO)?[OTTO]:[])];
     if(want.length){const a=emit(s,new UseAbilityAction(id,'Fan Call',targetOf(p,fan)),'fan-lock-roots');if(a){pending={kind:'fan',wanted:want};attempted.add('fan');return a;}}
    }
   }
   if(f.length&&roots.length&&StateUtils.getStadiumCard(s)?.name!=='Artazon'){
    const a=play(s,p,held(p,ART),board,'artazon-lock-roots');if(a)return a;
   }
   if(f.length&&roots.length&&StateUtils.getStadiumCard(s)?.name==='Artazon'&&typeof UseStadiumAction==='function'&&!attempted.has('art')){
    const a=emit(s,new UseStadiumAction(id),'artazon-search');if(a){pending={kind:'art',wanted:roots};attempted.add('art');return a;}
   }
   // Hood first against public Wobbuffet, not an imaginary hidden lock.
   if(plume&&full(o.active)==='Wobbuffet PHF'&&!tools(plume).length){
    const a=play(s,p,held(p,HOOD),targetOf(p,plume),'hood-aor');if(a)return a;
   }
   for(const x of owned(p)){const name=next(full(x));if(!name||name===AOR&&roots.length&&s.turn<=4&&!p.cannotPlayItemCards&&held(p,TAG))continue;const a=play(s,p,held(p,name),targetOf(p,x),'manual-evolution');if(a)return a;}
   if(bird&&!attempted.has('quick')&&(!v2||ownCount>1)){
    const want=[...roots,...owned(p).map(x=>next(full(x))).filter(x=>x&&!held(p,x)&&could(p,x)),...(!bun||!energy(bun)?[JET,CAP,MEM]:[]),...(!held(p,TM)&&!plume?[TM]:[]),...(!plume?[GH]:[]),...(!held(p,HOOD)&&full(o.active)==='Wobbuffet PHF'?[HOOD]:[])];
    if(v2&&locked&&ownCount<=oppCount+4){want.length=0;for(const x of ['Team Yell\'s Cheer BRS','Lusamine CIN','Karen XYP',MEM,HOOD])if(!held(p,x)&&could(p,x))want.push(x);}
    if(want.length){const a=emit(s,new UseAbilityAction(id,'Quick Search',targetOf(p,bird)),'quick-lock-search');if(a){pending={kind:'quick',wanted:want};attempted.add('quick');return a;}}
   }
   const stages=p.bench.some(x=>possibleNext(p,x)),needLock=!plume||!stout||!bird;
   const needResources=(!bun||!hasTM(bun)&&!held(p,TM)||!energy(bun)&&!held(p,JET)&&!held(p,CAP))&&needLock;
   if(needResources&&canSupport(s,p)){
    const gh=held(p,GH),cost=gh&&ghCost(h,gh);
    if(gh&&cost&&!attempted.has('gh')){const a=play(s,p,gh,board,'gh-lock-bridge');if(a){pending={kind:'gh',cost};attempted.add('gh');return a;}}
    if(!gh&&could(p,GH)&&!attempted.has('tag')){const a=play(s,p,held(p,TAG),board,'tag-gh');if(a){pending={kind:'tag',wanted:[GH,GH]};attempted.add('tag');return a;}}
   }
   const fuel=()=>held(p,CAP)||held(p,JET)||h.find(c=>c.name==='Grass Energy')||(!v2?held(p,MEM):null);
   if(bun&&stages&&needLock){
    if(canAttach(s,p)&&bun!==p.active&&s.turn>1&&held(p,TM)){const a=play(s,p,held(p,JET),targetOf(p,bun),'jet-barrage');if(a)return a;}
    if(canAttach(s,p)&&!energy(bun)){const a=play(s,p,fuel(),targetOf(p,bun),'fund-barrage');if(a){if(fuel()?.fullName===CAP)pending={kind:'capture',wanted:roots};return a;}}
    if(bun!==p.active&&energy(bun)&&s.turn>1&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,p.bench.indexOf(bun)),'retreat-barrage');if(a)return a;}
    if(ready(s,p,bun)){if(!hasTM(bun)&&!tools(bun).length){const a=play(s,p,held(p,TM),targetOf(p,bun),'attach-live-tm');if(a)return a;}if(hasTM(bun)){const a=emit(s,new AttackAction(id,'Evolution'),'execute-barrage');if(a)return a;}}
   }
   // Both locks are valuable only while the Active Sentinel survives.
   const opponentThreat=owned(o).some(x=>/VMAX|VSTAR/.test(full(x)??'')&&energy(x)>=2)||energy(o.active)>=3;
   if(plume&&stout&&stout!==p.active&&!opponentThreat&&s.turn>1){
    if(canAttach(s,p)){const a=play(s,p,held(p,JET),targetOf(p,stout),'jet-dual-lock');if(a)return a;}
    if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,p.bench.indexOf(stout)),'retreat-dual-lock');if(a)return a;}
   }
   if(v2&&full(p.active)===BUN&&ready(s,p,p.active)&&ownCount<=Math.max(3,oppCount-2)&&discard.length){
    const a=emit(s,new AttackAction(id,'Rototiller'),'rebuild-own-runway');if(a)return a;
   }
   if(v2&&full(p.active)===BUN&&ready(s,p,p.active)&&ownCount>oppCount+1){
    const a=emit(s,new AttackAction(id,'Burrow'),'mill-positive-runway');if(a)return a;
   }
   // Once the deck-out is near, real Burrow beats an arbitrary pass.
   if(full(p.active)===BUN&&ready(s,p,p.active)&&cards(o.deck).length<=6&&cards(p.deck).length>2){const a=emit(s,new AttackAction(id,'Burrow'),'finish-deckout');if(a)return a;}
   return null;
  }
  for(const tactic of ai.tactics??[]){if(typeof tactic.useTactic!=='function')continue;const original=tactic.useTactic;tactic.useTactic=function(s,p){const a=original.call(this,s,p);if(s!==store.state||p.id!==id||s.phase!==GamePhase.PLAYER_TURN)return a;if(v2&&cards(p.deck).length===0&&['UseAbilityAction','UseStadiumAction'].includes(a?.constructor?.name))return undefined;if(a?.constructor?.name!=='PlayCardAction')return a;const c=p.hand.cards[a.handIndex];if(c?.fullName===TM&&(!ready(s,p,p.active)||full(p.active)!==BUN||a.target?.slot!==SlotType.ACTIVE||!p.bench.some(x=>possibleNext(p,x))))return undefined;
   if(s.turn<=6&&a.target?.slot===SlotType.BENCH&&c?.stage===Stage.BASIC&&!basicSet.has(c.fullName)){const need=missingRoots(names(p),[],x=>could(p,x)||!!held(p,x));if(need.length>=free(s,p).length)return undefined;}return a;};wraps.push([tactic,original]);}
  ai.decodeNextAction=function(s){if(s!==store.state)return old.call(ai,s);if(last){audit.push({...last.row,dispatched:false,reason:'superseded'});last=null;}const p=s.players[seat],o=s.players[1-seat];if(!p||!o)return old.call(ai,s);const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return prompt(s,p,q,o)||old.call(ai,s);if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.activePlayer!==seat)return old.call(ai,s);if(turn!==s.turn){turn=s.turn;attempted=new Set();}pending=null;return root(s,p,o)||old.call(ai,s);};
 }
 const basicSet=new Set([BUN,ODD,PUP,PIDGEY,FAN]);
 function close(){if(bot){bot.decodeNextAction=old;for(const [t,o] of wraps)t.useTactic=o;}}
 return {version:'agent31-rank2-'+mode,nativeOptions:{bunnelbyK0SafeEvolution:true,bunnelbyObservedK1:true,bunnelbyTargetAwareEvolution:true,bunnelbyGuzmaHalaMode1:true,bunnelbyGuzmaHalaSearch:true},attachStore,attachAgent,onDispatched,close,audit,public:pub};
}
module.exports={createRank2Native,missingRoots,ghCost};
