'use strict';
// Counterfactual debugging only: the branch schedule is chosen from a prior
// control trace, never a deployable live policy. Native game and deck unchanged.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const design=require('../../../results/aichi-2026/2026-12/agent37-opening-fork-design.json');
const {sourceOptions}=require('./agent37-composite-panel.cjs');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const DRAW=["Lillie's Determination",'Iono'];
const cards=x=>Array.isArray(x)?x:x?.cards??[];
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const name=x=>x?.fullName??x?.name??null;
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const rows=p=>[p.active,...p.bench].filter(pk);
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
// Strict allowlist; internal prompt identities are never printed or persisted.
function valueKey(x,depth=0){
 if(x==null||typeof x==='boolean'||typeof x==='number'||typeof x==='string')return x;
 if(depth>4)return 'depth';
 if(Array.isArray(x))return x.map(y=>valueKey(y,depth+1));
 if(typeof x.fullName==='string')return x.fullName;
 if(typeof x!=='object')return typeof x;
 return Object.fromEntries(Object.keys(x).sort().filter(k=>['player','slot','index','card','to','from','attackName','name','amount','type','choice'].includes(k)).map(k=>[k,valueKey(x[k],depth+1)]));
}
function actionKey(a){
 return [a?.constructor?.name??null,a?.playerId??null,a?.id??null,a?.handIndex??null,valueKey(a?.target),a?.benchIndex??null,a?.attackName??null,a?.abilityName??a?.name??null,valueKey(a?.result)];
}
function viewKey(s,seat){
 const p=s.players[seat],o=s.players[1-seat];
 if(!p||!o)return hash([s.turn,s.phase]);
 const board=z=>[z.active,...z.bench].map(x=>[full(x)??null,cards(x).map(name),cards(x.energies).map(name),cards(x.tools).map(name),x.damage??0,x.pokemonPlayedTurn??null,x.cannotEvolveNextTurn??null]);
 return hash([s.turn,s.phase,s.activePlayer,board(p),board(o),cards(p.hand).map(name),cards(o.hand).length,
  cards(p.deck).length,cards(o.deck).length,cards(p.discard).map(name),cards(o.discard).map(name),
  p.prizes?.filter(x=>cards(x).length>0).length??null,o.prizes?.filter(x=>cards(x).length>0).length??null,
  p.energyPlayedTurn,p.supporterTurn,p.retreatedTurn,p.cannotPlayItemCards,p.cannotPlaySupporterCards,p.usedVSTAR,
  s.prompts.filter(q=>q.result===undefined).map(q=>[q.constructor.name,q.playerId,q.id])]);
}
function resultStatus(g,seat){
 return g?.finished&&g.winner===seat?'win':g?.finished&&g.winner===1-seat?'loss':'unresolved';
}
function sameReplay(a,b){
 return !!a?.game&&!!b?.game&&a.game.firstTurnSlot===b.game.firstTurnSlot&&same(a.game.deckHashes,b.game.deckHashes)&&
  a.game.finished===b.game.finished&&a.game.winner===b.game.winner&&a.game.endReason===b.game.endReason&&
  Array.isArray(a.game.rootActionLedger)&&Array.isArray(b.game.rootActionLedger)&&same(a.game.rootActionLedger,b.game.rootActionLedger)&&a.prefix===b.prefix;
}
function matchedBranch(control,branch,op){
 const a=control?.game,b=branch?.game;
 return !!a&&!!b&&branch.matched===true&&branch.accepted===true&&a.firstTurnSlot===b.firstTurnSlot&&same(a.deckHashes,b.deckHashes)&&
  Array.isArray(a.rootActionLedger)&&Array.isArray(b.rootActionLedger)&&
  same(a.rootActionLedger.filter(x=>x.actionOrdinal<op.ordinal),b.rootActionLedger.filter(x=>x.actionOrdinal<op.ordinal));
}
function nativeTypes(){
 const n=x=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',x));
 return {...n('game/store/actions/play-card-action'),...n('game/store/actions/game-actions'),
  ...n('game/store/actions/resolve-prompt-action'),...n('game/store/prompts/choose-cards-prompt'),
  ...n('game/store/prompts/attach-energy-prompt'),...n('game/store/state/state'),
  ...n('game/store/card/card-types'),...n('game/store/state-utils')};
}
function install(ai,seat,session,N){
 const {PlayCardAction,PlayerType,SlotType,AttackAction,RetreatAction,UseAbilityAction,ResolvePromptAction,ChooseCardsPrompt,AttachEnergyPrompt,GamePhase,Stage,StateUtils}=N;
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const held=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const own=p=>[{x:p.active,t:loc(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:loc(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const play=(p,c,t=board)=>c?new PlayCardAction(id,cards(p.hand).indexOf(c),t):null;
 // Validation can use speculative RNG. Isolate that extra work from the
 // incumbent policy stream. Actual Store dispatch is still mandatory.
 function valid(s,a){
  if(!a)return false;
  const oldRandom=Math.random;let q=0x9e3779b9;
  Math.random=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296;};
  try{return ai.isValidAction(s,a)===true;}catch{return false;}finally{Math.random=oldRandom;}
 }
 const qvalid=(q,s,a)=>{try{return q.validate(a,s)===true;}catch{return false;}};
 const mature=(s,p)=>own(p).filter(r=>full(r.x)===V&&r.x.pokemonPlayedTurn<s.turn&&!r.x.cannotEvolveNextTurn);
 const tool=x=>cards(x.tools);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const attackFor=x=>full(x)===CLEF?'Full Moon Rondo':full(x)===MAX?'Max Geist':null;
 const need=(s,x)=>Math.max(1,(full(x)===CLEF?2:3)-(st(s)==='Dimension Valley'?1:0)+(st(s)==='Wondrous Labyrinth Prism Star'?1:0));
 const retreatFree=(s,p)=>pk(p.active)?.retreat?.length===0||
  (st(s)!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0)&&tool(p.active).some(c=>c.name==='Float Stone'));
 function discardCandidate(p,exclude){
  const h=cards(p.hand).filter(c=>c!==exclude);
  // Conservative payment: a redundant Trainer or third/further basic energy.
  return h.filter(c=>!DRAW.includes(c.name)&&![V,MAX,CLEF].includes(c.fullName)&&
   !['Prime Catcher','Forest Seal Stone','Stealthy Hood','Float Stone','Fog Crystal','Mysterious Treasure'].includes(c.name)&&
   (c.name==='Psychic Energy'?h.filter(x=>x.name===c.name).length>=3:h.filter(x=>x.name===c.name).length>=2))
   .sort((a,b)=>String(name(a)).localeCompare(String(name(b))))[0];
 }
 function publicContext(s,p,incumbent,opt){
  const o=s.players.find(x=>x.id!==p.id);
  const describe=x=>({pokemon:full(x)??null,hp:pk(x)?.hp??null,damage:x.damage??0,energy:cards(x.energies).map(name),tools:tool(x).map(name),mature:pk(x)?x.pokemonPlayedTurn<s.turn:null});
  const proposed=cards(p.hand)[incumbent?.handIndex];
  return {turn:s.turn,stadium:st(s),active:describe(p.active),bench:p.bench.filter(pk).map(describe),opposingActive:describe(o.active),opposingBench:o.bench.filter(pk).map(describe),ownHandCount:cards(p.hand).length,ownDeckCount:cards(p.deck).length,opposingHandCount:cards(o.hand).length,opposingDiscardDragons:cards(o.discard).filter(c=>c.cardType?.includes(N.CardType.DRAGON)).map(c=>c.fullName),incumbentKind:incumbent?.constructor?.name??null,incumbentAttack:incumbent?.attackName??incumbent?.name??null,incumbentTarget:incumbent?.constructor?.name==='RetreatAction'?full(p.bench[incumbent.benchIndex])??null:incumbent?.constructor?.name==='PlayCardAction'&&proposed?.name==='Psychic Energy'?(incumbent.target?.slot===SlotType.ACTIVE?full(p.active):full(p.bench[incumbent.target?.index]))??null:null,alternative:opt.category==='wall'||opt.category==='fund'?opt.plan.target??null:null,itemLocked:!!p.cannotPlayItemCards,supporterUsed:p.supporterTurn===s.turn,manualUsed:p.energyPlayedTurn===s.turn};
 }
 function alternatives(s,p,incumbent){
  const out=[],k=incumbent?.constructor?.name,h=cards(p.hand),proposed=h[incumbent?.handIndex],
   boundary=['PassTurnAction','AttackAction','RetreatAction'].includes(k),
   manual=k==='PlayCardAction'&&proposed?.name==='Psychic Energy',
   directBasic=k==='PlayCardAction'&&proposed?.stage===Stage.BASIC&&!['Tapu Lele-GX','Marshadow'].includes(proposed?.name);
  if(!boundary&&!manual&&!directBasic)return out;
  const existing=own(p),cores=existing.filter(r=>[V,MAX].includes(full(r.x))),engines=existing.filter(r=>full(r.x)===MAX),f=free(s,p),incKey=actionKey(incumbent);
  function add(category,a,plan={}){
   if(!a||out.some(x=>x.category===category)||same(actionKey(a),incKey)||!valid(s,a))return;
   out.push({category,a,key:actionKey(a),plan});
  }
  if(cores.length<2&&f>=0&&held(p,V))add('core',play(p,held(p,V),loc(SlotType.BENCH,f)),{publicCard:V});
  if(held(p,MAX)&&!engines.length)for(const r of mature(s,p))add('core',play(p,held(p,MAX),r.t),{publicCard:MAX});
  if(boundary){
   if(!cores.length&&f>=0&&!held(p,V)&&held(p,'Fog Crystal')&&!p.cannotPlayItemCards)
    add('search',play(p,held(p,'Fog Crystal')),{search:'Fog Crystal',wanted:V});
   const treasure=held(p,'Mysterious Treasure');
   if(!engines.length&&mature(s,p).length&&!held(p,MAX)&&treasure&&!p.cannotPlayItemCards&&discardCandidate(p,treasure))
    add('search',play(p,treasure),{search:'Mysterious Treasure',wanted:MAX});
   if(s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&cards(p.deck).length>3)
    for(const n of DRAW)add('draw',play(p,held(p,n)),{publicCard:n});
   if(held(p,'Psychic Energy')&&cards(p.deck).length>=2&&p.bench.some(x=>pk(x)?.cardType?.includes(N.CardType.PSYCHIC))){
    for(const r of engines.filter(r=>!p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',pk(r.x))))
     add('door',new UseAbilityAction(id,'Underworld Door',r.t),{door:true});
   }
  }
  if((boundary||manual)&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&held(p,'Psychic Energy')){
   // Distinct early energy plan; do not attach gratuitously to already funded rows.
   const targets=existing.filter(r=>[V,MAX,CLEF].includes(full(r.x))&&nP(r.x)<need(s,r.x));
   targets.sort((a,b)=>{const score=r=>full(r.x)===CLEF?40+10*nP(r.x):full(r.x)===MAX?30+10*nP(r.x):20+10*nP(r.x);return score(b)-score(a);});
   for(const r of targets)add('fund',play(p,held(p,'Psychic Energy'),r.t),{publicCard:'Psychic Energy',target:full(r.x)});
  }
  if(boundary&&p.retreatedTurn<s.turn&&retreatFree(s,p)){
   const targets=p.bench.map((x,i)=>({x,i})).filter(({x})=>pk(x));
   for(const {x,i} of targets.filter(({x})=>attackFor(x)&&nP(x)>=need(s,x)))
    add('pivot',new RetreatAction(id,i),{attack:attackFor(x),target:full(x)});
   for(const {x,i} of targets.filter(({x})=>['Mimikyu PAL','Wobbuffet PHF'].includes(full(x))))
    if(full(p.active)!==full(x))add('wall',new RetreatAction(id,i),{target:full(x)});
  }
  // An alternative direct attack (not a pivot) is useful only at the
  // incumbent's turn-ending boundary; same native energy checks apply.
  if(['AttackAction','PassTurnAction'].includes(k)&&attackFor(p.active))
   add('pivot',new AttackAction(id,attackFor(p.active)),{target:full(p.active)});
  return out;
 }
 let follow=null,followAction=null;
 function nextPrompt(s,p,q){
  if(!follow||follow.turn!==s.turn)return null;
  if(follow.search&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&follow.search==='Mysterious Treasure'){
   const c=discardCandidate(p,null);if(c&&qvalid(q,s,[c]))return new ResolvePromptAction(q.id,[c]);
  }
  if(follow.search&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const selected=cards(q.cards).find(c=>c.fullName===follow.wanted&&qvalid(q,s,[c]));
   if(selected){follow.found=true;return new ResolvePromptAction(q.id,[selected]);}
   if(qvalid(q,s,[])){follow=null;return new ResolvePromptAction(q.id,[]);}
  }
  if(follow.door&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand){
   const targets=p.bench.map((x,i)=>({x,i})).filter(({x})=>[CLEF,MAX,V].includes(full(x))).sort((a,b)=>{
    const score=r=>full(r.x)===CLEF&&nP(r.x)<need(s,r.x)?50:full(r.x)===MAX&&nP(r.x)<need(s,r.x)?30:full(r.x)===V?20:0;
    return score(b)-score(a);
   });
   for(const {i} of targets)for(const c of cards(q.cardList).filter(x=>x.name==='Psychic Energy')){
    const chosen=[{card:c,to:loc(SlotType.BENCH,i)}];if(qvalid(q,s,chosen)){follow=null;return new ResolvePromptAction(q.id,chosen);}
   }
  }
  return null;
 }
 function continuation(s,p){
  if(!follow||follow.turn!==s.turn){follow=null;return null;}
  let a=null;
  if(follow.search&&follow.found){
   const c=held(p,follow.wanted);
   if(follow.wanted===V&&c&&free(s,p)>=0)a=play(p,c,loc(SlotType.BENCH,free(s,p)));
   if(follow.wanted===MAX&&c){for(const r of mature(s,p)){const x=play(p,c,r.t);if(valid(s,x)){a=x;break;}}}
  }else if(follow.attack&&full(p.active)===follow.target)a=new AttackAction(id,follow.attack);
  follow=null;
  if(a&&valid(s,a)){followAction={ordinal:session.next,key:actionKey(a)};session.followProposed++;return a;}
  return null;
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);
  if(!p)return old(s);
  const q=s.prompts.find(q=>q.result===undefined&&q.playerId===id);
  if(q){const a=nextPrompt(s,p,q);if(a){followAction={ordinal:session.next,key:actionKey(a)};session.followProposed++;return a;}return old(s);}
  if(s.prompts.some(q=>q.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(session.mode==='branch'&&session.accepted){session.settled=true;const a=continuation(s,p);return a||old(s);}
  const a=old(s);
  if(s.turn>design.maxGlobalTurn)return a;
  if(session.mode==='scan'){
   for(const opt of alternatives(s,p,a))if(!session.opportunities.has(opt.category))
    session.opportunities.set(opt.category,{category:opt.category,turn:s.turn,ordinal:session.next,incumbent:actionKey(a),key:opt.key,prefix:session.prefix,view:viewKey(s,seat),context:publicContext(s,p,a,opt)});
  }else if(session.mode==='branch'&&session.next===session.op.ordinal){
   const op=session.op;
   session.matched=session.prefix===op.prefix&&viewKey(s,seat)===op.view&&same(actionKey(a),op.incumbent);
   if(session.matched){
    const opt=alternatives(s,p,a).find(x=>x.category===op.category&&same(x.key,op.key));
    if(opt){session.selected=opt.key;session.publicPlan=opt.plan;follow={...opt.plan,turn:s.turn};return opt.a;}
   }
  }
  return a;
 };
 session.followCheck=(ordinal,action)=>{if(followAction&&ordinal===followAction.ordinal){if(same(actionKey(action),followAction.key))session.followAccepted++;followAction=null;}};
}
function options(b,seat,outDir){
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,regidragoPilot:false,...sourceOptions(b.rank),rank:b.rank,seed:b.seed,arms:['leanGlasses'],alignCandidateTo:'labLean',
  requireMatchedWeaknessKit:true,wallExitRescue:'escape',captureTrace:false,quiet:true};
}
// Scoped interception of the existing exported runner, not upstream edits.
// All sessions run synchronously in one isolated block process.
function createRunner(){
 const headless=require('../headless.cjs'),nativeRun=headless.runMatch;
 let active=null;
 headless.runMatch=function(request){
  const S=active;if(!S)throw Error('missing fork session');
  const {onRootAgentsCreated:agentsHook,onRootActionDispatched:dispatchHook}=request;
  const N=nativeTypes();
  const g=nativeRun({...request,captureFullStateTrace:false,captureDecisionTrace:true,
   onRootAgentsCreated:agents=>{agentsHook?.(agents);if(S.mode!=='control')install(agents[S.seat],S.seat,S,N);},
   onRootActionDispatched:(store,a,ordinal,actor,turnBefore)=>{
    dispatchHook?.(store,a,ordinal,actor,turnBefore);
    if(S.mode==='branch'&&ordinal===S.op.ordinal&&S.selected){
     S.accepted=same(actionKey(a),S.selected);
     if(S.accepted&&!store.state.prompts.some(q=>q.result===undefined))S.settled=true;
    }
    S.followCheck?.(ordinal,a);
    S.prefix=hash([S.prefix,ordinal,actor,turnBefore,actionKey(a),viewKey(store.state,S.seat)]);S.next=ordinal+1;
   }});
  S.game=g;return g;
 };
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 function replay(b,seat,mode,op=null){
  const S={mode,seat,op,prefix:'start',next:0,opportunities:new Map(),matched:false,accepted:false,settled:false,followProposed:0,followAccepted:0};
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'agent37-fork-'));
  active=S;
  try{const p=runPanel(options(b,seat,dir));S.outcome=p.outcomes?.[0]??null;S.researchSha=p.researchSha;S.twinleafGitlink=p.twinleafGitlink;}
  catch{S.error='runner-exception';}
  finally{active=null;fs.rmSync(dir,{recursive:true,force:true});}
  return S;
 }
 return {replay,restore:()=>{headless.runMatch=nativeRun;}};
}
function summarize(S,seat){
 const g=S.game;
 return {status:resultStatus(g,seat),endReason:g?.endReason??S.outcome?.endReason??S.error??null,
  turns:g?.turns??null,actions:g?.actions??null,firstTurnSlot:g?.firstTurnSlot??null,
  deckHashes:g?.deckHashes??null,firstCandidateAttack:g?.attackTrace?.find(x=>x.seat===seat)?.turn??null,
  firstEngineAttack:g?.attackTrace?.find(x=>x.seat===seat&&['Max Geist','Full Moon Rondo'].includes(x.attack))?.turn??null,
  firstSourceAttack:g?.attackTrace?.find(x=>x.seat!==seat)?.turn??null,
  researchSha:S.researchSha??null,twinleafGitlink:S.twinleafGitlink??null};
}
function runCell(R,b,seat){
 const base=R.replay(b,seat,'control'),scan=R.replay(b,seat,'scan');
 const control=summarize(base,seat),instrumented=summarize(scan,seat);
 const scanMatched=sameReplay(base,scan);
 const ops=[...scan.opportunities.values()].sort((a,b)=>a.ordinal-b.ordinal||design.categories.indexOf(a.category)-design.categories.indexOf(b.category));
 const out={...b,seat,control,instrumented,scanMatched,opportunities:ops.map(o=>({category:o.category,turn:o.turn,ordinal:o.ordinal})),branches:[]};
 if(!scanMatched)return out;
 for(const op of ops.slice(0,design.maxBranchesPerCell)){
  const s=R.replay(b,seat,'branch',op),matched=matchedBranch(scan,s,op);
  out.branches.push({category:op.category,turn:op.turn,ordinal:op.ordinal,prefixMatched:s.matched,accepted:s.accepted,settled:s.settled,matched,
   followProposed:s.followProposed,followAccepted:s.followAccepted,...summarize(s,seat)});
 }
 return out;
}
function main(){
 const block=Number(process.argv[2]),out=process.argv[3]??'artifacts/agent37-opening-fork';
 if(!Number.isInteger(block)||!design.blocks[block])throw Error('registered block index required');
 const b=design.blocks[block],R=createRunner(),rows=[];
 fs.mkdirSync(out,{recursive:true});
 const save=()=>fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({schema:design.schema,block,expected:2,rows},null,2)+'\n');
 save();
 try{for(const seat of design.seats){const row=runCell(R,b,seat);rows.push(row);save();console.log(JSON.stringify({rank:b.rank,seed:b.seed,seat,cohort:b.cohort,status:row.control.status,scanMatched:row.scanMatched,opportunities:row.opportunities.length,branches:row.branches.map(x=>({category:x.category,status:x.status,matched:x.matched,settled:x.settled}))}));}}
 finally{R.restore();}
}
if(require.main===module)main();
module.exports={actionKey,viewKey,sameReplay,matchedBranch,resultStatus,options,createRunner,summarize};
