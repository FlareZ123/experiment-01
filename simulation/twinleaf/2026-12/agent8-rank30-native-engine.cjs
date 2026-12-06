'use strict';
// Actor-visible rank30 setup/funding pilot. No deck identities outside owner
// search prompts; original native tactical KO overlay retains priority.
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {ready,sourceCost,publicCopycat}=require('./agent8-rank30-native-tactics.cjs');
const CLEF="Lillie's Clefairy ex",LELE='Tapu Lele-GX',LATIAS='Latias ex',PATCH='Wondrous Patch',TELE='Telepathic Psychic Energy';
const basic=c=>['Psychic Energy','Basic Psychic Energy'].includes(c?.name);
const ene=c=>basic(c)||c?.name===TELE;
const mon=x=>x?.getPokemonCard?.();
const name=x=>mon(x)?.name;
const en=x=>(x?.energies?.cards??[]).map(c=>c.name);
const wall=x=>mon(x)?.fullName==='Mimikyu PAL';
const copy=x=>mon(x)?.fullName==='Mimikyu GRI';
const tools=x=>Array.isArray(x?.tools)?x.tools:(x?.tools?.cards??[]);
function discardScore(c,hand,{turn,hasClef,patch,manual,wallActive}){
 const n=c.name,k=hand.filter(x=>x.name===n).length;
 if(n==='Battle VIP Pass'&&turn>2)return 100;
 if(n==='Dialga-GX')return 80; // donor instead of exposed Bench slot
 if(basic(c))return patch&&(!manual||hand.filter(ene).length>=2)?70:-100;
 if(n===TELE||n===CLEF||n===LATIAS||n==='Marnie'||n==='Raihan'||n===PATCH||n==='Battle Compressor')return k>1?30:-100;
 if(n===LELE)return wallActive||!hasClef?-100:5;
 if(n==='Guzma')return k>1?80:10;
 if(n==='Rescue Carrier'||n==='Rescue Stretcher'||n==='VS Seeker'||n==='Field Blower'||n==='Sky Field')return k>1?65:20;
 if(n==='Unown'||n==='Minior'||n==='Mimikyu')return k>1?40:5;
 if(n==='Quick Ball'||n==='Ultra Ball'||n==="Trainers' Mail")return k>1?50:5;
 return 0;
}
// Ordered optional pre-attack investments. Terminal wins take precedence.
// Exact-KO lines can invest in a replacement, but do not add pure damage bodies.
function reserveIntents({attack,terminal,exactKO,wallActive,freeSlots,hasReserve,reserveReady,clefInHand,manualEnergy,patchInHand,discardPsychic,compressorInHand,unownInHand}){
 if(terminal||attack!=='Full Moon Rondo'||wallActive)return [];
 const out=[];
 if(!hasReserve&&freeSlots>0){
  if(clefInHand)out.push('bench');
  else if(manualEnergy||patchInHand&&(discardPsychic||compressorInHand))out.push('search');
 }
 if(hasReserve&&!reserveReady){
  if(manualEnergy)out.push('fund');
  if(patchInHand)out.push(discardPsychic?'patch':compressorInHand?'compressor':null);
 }
 // One additional single-Prize draw body boosts Rondo without closing the
 // final free Bench slot. Do not gratuitously alter an exact-KO line.
 if(!exactKO&&hasReserve&&unownInHand&&freeSlots>=2)out.push('body');
 return out.filter(Boolean);
}
// Carrier draws are sequential: recycle Unown from public discard, then
// bench and Farewell Letter. A single free slot is sufficient for two Unown.
function drawCarrierIntents({deckCount,handCount,freeSlots,benchUnown,handUnown,discardUnown,carrierInHand,itemLocked}){
 if(deckCount<=5||handCount>5)return [];
 if(benchUnown)return ['farewell'];
 if(freeSlots<1)return [];
 if(handUnown)return ['bench'];
 if(discardUnown&&carrierInHand&&!itemLocked)return ['recover'];
 return [];
}
function installRank30Engine(ai,seat,{reserveV2=false,recoveryV3=false,copycatV4=false}={}){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {AttachEnergyPrompt}=engine('game/store/prompts/attach-energy-prompt');
 const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {CardType,Stage}=engine('game/store/card/card-types');
 const {StateUtils}=engine('game/store/state-utils');
 const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const slot=(i)=>({player:PlayerType.BOTTOM_PLAYER,slot:i===-1?SlotType.ACTIVE:SlotType.BENCH,index:Math.max(i,0)});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rows=p=>[{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>mon(r.x));
 const free=p=>p.bench.findIndex(x=>!mon(x)&&x.cards.length===0);
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const has=(p,n)=>rows(p).some(r=>name(r.x)===n);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const psychic=x=>mon(x)?.cardType?.includes(CardType.PSYCHIC);
 const powered=(s,x)=>ready({name:name(x),energy:en(x),psychic:psychic(x),attackLocked:!!(x.cannotAttackNextTurn||x.cannotAttack)},st(s));
 const oppWall=(s,p)=>wall(other(s,p).active)&&st(s)!=='Silent Lab'&&!other(s,p).active.noAbilities;
 const ghostOpportunity=(s,p)=>copycatV4&&oppWall(s,p)&&publicCopycat(s.playerLastAttack?.[other(s,p).id])==='Ghost Eye'&&!en(other(s,p).active).includes('Mist Energy');
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a}};
 let turn=-1,pending=null,tried=new Set();
 const beginTurn=s=>{if(turn!==s.turn){turn=s.turn;tried=new Set();pending=null}};
 const play=(s,p,c,t,why,extra={})=>c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.name,...extra});
 const rootCard=(s,p,n,t,kind,extra={})=>{const c=get(p,n);if(!c||tried.has(c))return;const a=play(s,p,c,t,'r30-engine-'+kind,extra);tried.add(c);if(a){pending={kind,...extra};return a}};
 const attackable=(s,p,x)=>powered(s,x)&&(!oppWall(s,p)||name(x)===LELE||name(x)==='Minior'||name(x)==='Unown');
 const need=(s,x)=>{const c=sourceCost(name(x),st(s),psychic(x));return c?Math.max(0,c.total-en(x).length):99};
 function target(s,p,benchOnly=false){
  const rs=rows(p).filter(r=>(!benchOnly||r.i>=0)&&psychic(r.x)&&[CLEF,LELE,LATIAS,'Minior'].includes(name(r.x))&&!powered(s,r.x));
  return rs.sort((a,b)=>{
   const score=r=>(oppWall(s,p)?name(r.x)===LELE?500:name(r.x)==='Minior'?200:0:name(r.x)===CLEF?500:name(r.x)===LELE?230:100)+en(r.x).length*70-need(s,r.x)*15+Number(r.i<0)*25;
   return score(b)-score(a);
  })[0];
 }
 const discardContext=(s,p)=>({turn:s.turn,hasClef:has(p,CLEF),patch:!!get(p,PATCH),manual:manual(s,p),wallActive:oppWall(s,p)});
 const rankDiscard=(s,p,cs)=>cs.map(c=>({c,v:discardScore(c,p.hand.cards,discardContext(s,p))})).sort((a,b)=>b.v-a.v);
 function search(s,p,wanted){
  if(p.cannotPlayItemCards||free(p)<0||get(p,wanted)||tried.has('want:'+wanted))return;
  for(const n of ['Quick Ball','Ultra Ball']){
   const c=get(p,n),cost=n==='Quick Ball'?1:2;
   if(c&&rankDiscard(s,p,p.hand.cards.filter(x=>x!==c)).filter(x=>x.v>0).length>=cost){
    const a=rootCard(s,p,n,board,'search',{wanted});if(a){tried.add('want:'+wanted);return a}
   }
  }
 }
 function bench(s,p,n){const i=free(p);if(i>=0)return rootCard(s,p,n,slot(i),'bench',{wanted:n})}
 function chooseCards(s,p,q){
  const kind=pending?.kind;
  const ok=xs=>{try{return q.validate(xs,s)}catch{return false}};
  const sel=(xs,why)=>{if(ok(xs)){audit.push({turn:s.turn,why,cards:xs.map(c=>c.name)});return new ResolvePromptAction(q.id,xs)}};
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   const ps=q.cards.cards.filter(c=>c.stage===Stage.BASIC);
   const start=[CLEF,LATIAS,'Unown','Minior',LELE].map(n=>ps.find(c=>c.name===n)).find(Boolean)??ps[0];
   if(start){let xs=[start];for(const n of [CLEF,LATIAS]){const c=ps.find(c=>c.name===n&&!xs.includes(c));if(c&&xs.length<q.options.max&&ok([...xs,c]))xs.push(c)}return sel(xs,'r30-engine-start')}
  }
  if(kind==='copycat-carrier'&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=q.cards.cards.find(c=>c.fullName==='Mimikyu GRI'&&ok([c]));pending=null;return sel(c?[c]:[],'r30-v4-copycat-carrier-selected');
  }
  if(kind==='carrier-draw'&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const cs=q.cards.cards.filter(c=>c.name==='Unown'&&c.stage===Stage.BASIC&&Number(c.hp)<=90);
   for(let n=Math.min(2,cs.length,q.options.max??2);n>=1;n--){const a=sel(cs.slice(0,n),'r30-v3-carrier-draw-recovered');if(a){pending=null;return a}}
  }
  if(kind==='search'&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const xs=rankDiscard(s,p,q.cards.cards.filter(c=>p.hand.cards.includes(c))).filter(x=>x.v>0).slice(0,q.options.min).map(x=>x.c);
   if(xs.length===q.options.min)return sel(xs,'r30-engine-search-payment');
  }
  if(kind==='search'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=q.cards.cards.find(c=>c.name===pending.wanted&&ok([c]));pending=null;return sel(c?[c]:[],'r30-engine-search-target');
  }
  if(kind==='compressor'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   let xs=[];const patchCount=p.hand.cards.filter(c=>c.name===PATCH).length;
   const wanted=Math.max(0,Math.min(2,patchCount)-p.discard.cards.filter(basic).length);
   for(const c of q.cards.cards.filter(basic)){if(xs.length>=wanted||xs.length>=q.options.max)break;if(ok([...xs,c]))xs.push(c)}
   pending=null;return sel(xs,'r30-engine-compress-energy');
  }
  if(['telepath','vip'].includes(kind)&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
   let xs=[];let order=[...(!has(p,CLEF)?[CLEF]:[]),...(!has(p,LATIAS)?[LATIAS]:[]),...(oppWall(s,p)&&!has(p,LELE)?[LELE]:[]),CLEF,'Unown','Minior'];
   // Telepath directly benches: never choose Lele just for Wonder Tag.
   for(const n of order){if(xs.length>=q.options.max)break;const c=q.cards.cards.find(c=>c.name===n&&!xs.includes(c)&&ok([...xs,c]));if(c)xs.push(c)}
   pending=null;return sel(xs,'r30-engine-bench-search');
  }
  if(kind==='mail'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const score=c=>c.name==='Marnie'&&support(s,p)&&p.hand.cards.length<=5?100:!has(p,CLEF)&&c.name==='Quick Ball'?95:c.name==='Battle Compressor'&&get(p,PATCH)&&!p.discard.cards.some(basic)?90:c.name===PATCH&&p.discard.cards.some(basic)?85:c.name==='Battle VIP Pass'&&s.turn<=2?80:c.name==='Quick Ball'?70:c.name==='Sky Field'&&st(s)!=='Sky Field'?60:c.name==='VS Seeker'?45:c.name==='Float Stone'?40:10;
   const c=q.cards.cards.filter(c=>ok([c])).sort((a,b)=>score(b)-score(a))[0];pending=null;return sel(c?[c]:[],'r30-engine-mail-selection');
  }
  if(kind==='wonder'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=q.cards.cards.find(c=>c.name==='Marnie'&&ok([c]));pending=null;return sel(c?[c]:[],'r30-engine-wonder-tag');
  }
 }
 function choose(s,p,q){
  if(q instanceof ChooseCardsPrompt){const a=chooseCards(s,p,q);if(a)return a}
  if(pending&&['bench','draw','wonder'].includes(pending.kind)&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY){return new ResolvePromptAction(q.id,true)}
  if(pending?.kind==='patch'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard){
   const r=pending.targetIndex===undefined?target(s,p,true):rows(p).find(x=>x.i===pending.targetIndex);if(r){const c=q.cardList.cards.find(c=>basic(c)&&q.validate([{to:slot(r.i),card:c}],s));if(c){pending=null;audit.push({turn:s.turn,why:'r30-engine-patch-target',target:name(r.x),index:r.i});return new ResolvePromptAction(q.id,[{to:slot(r.i),card:c}])}}
  }
  if(q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON){
   const rs=rows(p).filter(r=>r.i>=0&&q.validate([r.x],s)).sort((a,b)=>Number(attackable(s,p,b.x))*100-Number(attackable(s,p,a.x))*100+Number(name(b.x)===CLEF)*10-Number(name(a.x)===CLEF)*10);
   if(rs.length)return new ResolvePromptAction(q.id,[rs[0].x]);
  }
 }
 function beforeAttack(s,p,{attack,terminal=false,exactKO=false}={}){
  if(!reserveV2||s.turn<2)return;
  beginTurn(s);
  const reserves=rows(p).filter(r=>r.i>=0&&name(r.x)===CLEF)
   .sort((a,b)=>Number(powered(s,b.x))-Number(powered(s,a.x))||need(s,a.x)-need(s,b.x));
  const reserve=reserves[0],energyCard=manual(s,p)?p.hand.cards.find(basic)??(st(s)!=='Temple of Sinnoh'?get(p,TELE):null):null;
  const actions=reserveIntents({attack,terminal,exactKO,wallActive:oppWall(s,p),
   freeSlots:p.bench.filter(x=>!mon(x)&&x.cards.length===0).length,
   hasReserve:!!reserve,reserveReady:!!reserve&&powered(s,reserve.x),clefInHand:!!get(p,CLEF),
   manualEnergy:!!energyCard,patchInHand:!!get(p,PATCH),discardPsychic:p.discard.cards.some(basic),
   compressorInHand:!!get(p,'Battle Compressor'),unownInHand:!!get(p,'Unown')});
  for(const kind of actions){
   let a;
   if(kind==='bench')a=bench(s,p,CLEF);
   if(kind==='search')a=search(s,p,CLEF);
   if(kind==='fund'&&reserve&&energyCard)a=rootCard(s,p,energyCard.name,slot(reserve.i),energyCard.name===TELE?'telepath':'fund',{target:CLEF});
   if(kind==='patch'&&reserve)a=rootCard(s,p,PATCH,board,'patch',{targetIndex:reserve.i});
   if(kind==='compressor')a=rootCard(s,p,'Battle Compressor',board,'compressor');
   if(kind==='body')a=bench(s,p,'Unown');
   if(a){audit.push({turn:s.turn,why:'r30-v2-before-attack',investment:kind,attack,exactKO});return a}
  }
 }
 function plan(s,p){
  const a=p.active,op=other(s,p),rs=rows(p),h=p.hand.cards;
  const live=attackable(s,p,a),funded=rs.find(r=>r.i>=0&&attackable(s,p,r.x));
  if(ghostOpportunity(s,p)&&s.turn>=2){
   const mimic=rs.find(r=>copy(r.x));
   const cost=sourceCost('Mimikyu',st(s),true).total;
   const have=mimic?en(mimic.x).length:0,patch=!!get(p,PATCH)&&!p.cannotPlayItemCards&&p.discard.cards.some(basic);
   const fuel=manual(s,p)?h.find(basic)??(st(s)!=='Temple of Sinnoh'?get(p,TELE):null):null;
   const canFund=have+Number(!!fuel)+Number(patch&&(!mimic||mimic.i>=0))>=cost;
   if(canFund){
    if(!mimic&&free(p)>=0&&p.retreatedTurn!==s.turn){
     let z=bench(s,p,'Mimikyu');
     if(!z&&get(p,'Rescue Carrier')&&p.discard.cards.some(c=>c.fullName==='Mimikyu GRI')&&!p.cannotPlayItemCards)z=rootCard(s,p,'Rescue Carrier',board,'copycat-carrier');
     if(!z)z=search(s,p,'Mimikyu');
     if(z){audit.push({turn:s.turn,why:'r30-v4-assemble-copycat'});return z;}
    } else if(mimic&&have<cost){
     if(patch&&mimic.i>=0){const z=rootCard(s,p,PATCH,board,'patch',{targetIndex:mimic.i});if(z){audit.push({turn:s.turn,why:'r30-v4-patch-copycat'});return z;}}
     if(fuel){const z=rootCard(s,p,fuel.name,slot(mimic.i),fuel.name===TELE?'telepath':'fund',{target:'Mimikyu'});if(z){audit.push({turn:s.turn,why:'r30-v4-fund-copycat'});return z;}}
    }
    if(mimic&&have>=cost&&mimic.i>=0&&p.retreatedTurn!==s.turn&&!tools(a).length&&get(p,'Float Stone')){
     const z=rootCard(s,p,'Float Stone',slot(-1),'float');if(z){audit.push({turn:s.turn,why:'r30-v4-copycat-mobility'});return z;}
    }
   }
  }
  const move=funded&&p.retreatedTurn!==s.turn&&emit(s,new RetreatAction(id,funded.i),'r30-engine-funded-pivot');
  if(!live&&move)return move;
  // Do not bury the current funded attacker underneath new draw plays.
  // Tactical exact KO overlay handles lethal lines before this planner.
  if(live&&s.turn>=2){
   const attack=name(a)===CLEF?'Full Moon Rondo':name(a)===LELE?'Energy Drive':name(a)===LATIAS?'Eon Blade':name(a)==='Minior'?'Gravitational Tackle':null;
   if(attack){
    if(name(a)===CLEF&&st(s)!=='Sky Field'&&get(p,'Sky Field')&&rs.length>=5){const x=rootCard(s,p,'Sky Field',board,'stadium');if(x)return x}
    const attackAction=new AttackAction(id,attack);
    if(reserveV2&&valid(s,attackAction)){const investment=beforeAttack(s,p,{attack});if(investment)return investment}
    const x=emit(s,attackAction,'r30-engine-funded-attack',{attack});if(x)return x;
   }
  }
  if(free(p)>=0&&s.turn<=2&&!has(p,CLEF)){const x=rootCard(s,p,'Battle VIP Pass',board,'vip');if(x)return x}
  if(!has(p,CLEF)&&free(p)>=0){const x=bench(s,p,CLEF);if(x)return x}
  // Telepath supplies bench Pokémon on the same manual attachment.
  const fund=target(s,p);
  if(manual(s,p)){
   const r=fund??rs.find(r=>psychic(r.x));
   if(r){
    const n=get(p,TELE)&&st(s)!=='Temple of Sinnoh'?TELE:basic(get(p,'Psychic Energy'))?'Psychic Energy':null;
    if(n){const x=rootCard(s,p,n,slot(r.i),n===TELE?'telepath':'fund',{target:name(r.x)});if(x)return x}
   }
  }
  if(!has(p,CLEF)&&free(p)>=0){const x=search(s,p,CLEF);if(x)return x}
  if(free(p)>=0&&!has(p,LATIAS)&&fund&&fund.i>=0){const x=bench(s,p,LATIAS)||search(s,p,LATIAS);if(x)return x}
  if(oppWall(s,p)&&!has(p,LELE)&&free(p)>=0){const x=bench(s,p,LELE)||search(s,p,LELE);if(x)return x}
  const bt=target(s,p,true);
  if(bt&&get(p,PATCH)){
   if(!p.discard.cards.some(basic)){const x=rootCard(s,p,'Battle Compressor',board,'compressor');if(x)return x}
   else{const x=rootCard(s,p,PATCH,board,'patch');if(x)return x}
  }
  if(funded&&!live&&p.retreatedTurn!==s.turn&&!tools(a).length&&get(p,'Float Stone')){const x=rootCard(s,p,'Float Stone',slot(-1),'float');if(x)return x}
  if(p.deck.cards.length>5){
   if(support(s,p)&&get(p,'Marnie')&&h.length<=6){const x=rootCard(s,p,'Marnie',board,'draw');if(x)return x}
   if(get(p,"Trainers' Mail")){const x=rootCard(s,p,"Trainers' Mail",board,'mail');if(x)return x}
   if(recoveryV3){
    const unown=rs.find(r=>r.i>=0&&name(r.x)==='Unown'&&!en(r.x).length);
    const intents=drawCarrierIntents({deckCount:p.deck.cards.length,handCount:h.length,freeSlots:free(p)>=0?1:0,benchUnown:!!unown,handUnown:!!get(p,'Unown'),discardUnown:p.discard.cards.some(c=>c.name==='Unown'&&c.stage===Stage.BASIC&&Number(c.hp)<=90),carrierInHand:!!get(p,'Rescue Carrier'),itemLocked:!!p.cannotPlayItemCards});
    for(const kind of intents){
     let a;
     if(kind==='farewell'&&unown)a=emit(s,new UseAbilityAction(id,'Farewell Letter',slot(unown.i)),'r30-v3-farewell');
     if(kind==='bench')a=bench(s,p,'Unown');
     if(kind==='recover')a=rootCard(s,p,'Rescue Carrier',board,'carrier-draw');
     if(a){audit.push({turn:s.turn,why:'r30-v3-draw-intent',intent:kind});return a}
    }
   }
   if(h.length<=5&&free(p)>=0){
    if(support(s,p)&&!oppWall(s,p)&&!get(p,'Marnie')&&!has(p,LELE)&&!tried.has('wonder')){
     const x=bench(s,p,LELE);if(x){pending={kind:'wonder'};tried.add('wonder');return x}
    }
    for(const n of ['Dedenne-GX','Squawkabilly ex','Crobat V']){
     if(n==='Squawkabilly ex'&&s.turn>2)continue;
     if(has(p,n))continue;const x=bench(s,p,n);if(x){pending={kind:'draw'};return x}
    }
    if(!has(p,CLEF)||!funded)for(const n of ['Dedenne-GX','Crobat V'])if(!has(p,n)){const x=search(s,p,n);if(x)return x}
   }
   for(const r of rs.filter(r=>r.i>=0&&name(r.x)==='Unown'&&!en(r.x).length)){
    const x=emit(s,new UseAbilityAction(id,'Farewell Letter',slot(r.i)),'r30-engine-farewell');if(x)return x;
   }
  }
 }
 // Generic Guzma must not strand an unfunded attacker when our bench is
 // occupied. Keep the original legal fallback in every other situation.
 for(const t of ai.tactics??[]){
  if(!t.useTactic)continue;
  const old=t.useTactic.bind(t);
  t.useTactic=function(s,p){const before=p.supporterTurn,a=old(s,p),c=p.hand.cards[a?.handIndex];if(c?.name==='Guzma'&&rows(p).some(r=>r.i>=0)&&!rows(p).some(r=>r.i>=0&&attackable(s,p,r.x))){p.supporterTurn=before;audit.push({turn:s.turn,why:'r30-engine-veto-unfunded-guzma'});return undefined}return a};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  beginTurn(s);
  pending=null;return plan(s,p)||original(s);
 };
 Object.defineProperty(audit,'beforeAttack',{value:beforeAttack,enumerable:false});
 return audit;
}
module.exports={installRank30Engine,discardScore,reserveIntents,drawCarrierIntents};
