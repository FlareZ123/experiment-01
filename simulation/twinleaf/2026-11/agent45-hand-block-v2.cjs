'use strict';
// Version 2: actor-visible, goal-directed opening with actual native prompts.
// No seed/rank or hidden opponent information, no deck membership inspection
// before an authorized search. A proposed action is not a settled action.
const path=require('node:path');
const {threat}=require('./agent45-hand-block.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',B='Binacle LOR',E='Barbaracle FCO';
const Q='Boost Shake',H='Brooklet Hill',VIP='Battle VIP Pass',F='Fog Crystal',A='Forest Seal Stone';
const ST=[H,'Temple of Sinnoh','Dimension Valley','Silent Lab'];
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const name=c=>c?.name??'',same=(c,n)=>c?.fullName===n||c?.name===n;
function combinations(xs,n){if(n===0)return [[]];if(xs.length<n)return [];const out=[];for(let i=0;i<=xs.length-n;i++)for(const r of combinations(xs.slice(i+1),n-1))out.push([xs[i],...r]);return out;}
function goalSeal(x){
 if(!x.core||x.usedVstar||x.barb)return null;
 const b=x.bin||x.heldBin||x.brookletAvailable||x.vipAvailable;
 const st=x.stadiumOwn||x.heldStadium;
 if(!x.heldShake&&b&&st)return Q;
 if(x.heldShake&&!st)return H;
 if(x.heldShake&&st&&!b)return x.stadiumUnused?H:B;
 return null;
}
function itemPriority(x){
 if(!x.core&&!x.heldV)return x.firstOwn?[VIP,F,Q]:[F,Q];
 if(!x.bin&&!x.heldBin&&!x.brookletAvailable&&!x.heldBrooklet&&x.firstOwn)return [VIP,Q,F];
 if(!x.heldShake)return [Q,VIP,F];
 return x.firstOwn?[VIP,F,Q]:[F,Q];
}
function costOfDiscard(selected,hand,x){
 const remaining=hand.filter(c=>!selected.includes(c));
 const count=n=>remaining.filter(c=>same(c,n)).length;
 const had=n=>hand.some(c=>same(c,n));
 let score=0;
 for(const c of selected){
  const n=name(c);
  if(n===Q||n===VIP)score+=4;
  else if(same(c,V)||same(c,B))score+=8;
  else if(same(c,E))score+=4;
  else if(n===A||ST.includes(n))score+=7;
  else if(n==='Psychic Energy')score+=4;
  else if(n==="Lillie's Determination"||n==='Iono'||n==='Arven')score+=12;
  else if(n==='Shadow Rider Calyrex VMAX'||n==="Lillie's Clefairy ex")score+=18;
  else score+=10;
 }
 // Protect the last physical copy of a channel that cannot be replaced by
 // the same Secret Box category without contending with another goal.
 if(!x.core&&had(V)&&!count(V))score+=80;
 if(!x.bin&&had(B)&&!count(B))score+=65;
 if(had(Q)&&!count(Q))score+=35;
 if(!x.stadiumOwn&&ST.some(had)&&!ST.some(n=>count(n)))score+=40;
 if(!x.core&&x.firstOwn&&had(VIP)&&!count(VIP))score+=65;
 if(!x.usedVstar&&had(A)&&!count(A))score+=22;
 if(had('Psychic Energy')&&!count('Psychic Energy'))score+=28;
 if(had("Lillie's Determination")&&!count("Lillie's Determination"))score+=20;
 return score;
}
function selectDiscard(hand,x,validate){
 const candidates=combinations(hand.filter(c=>name(c)!=='Secret Box'),3).map(cs=>({cs,score:costOfDiscard(cs,hand,x)})).sort((a,b)=>a.score-b.score);
 return candidates.find(r=>validate(r.cs))?.cs??null;
}
function chooseWanted(pool,names,validate,max=1){
 const selected=[];for(const n of names){const c=pool.find(c=>same(c,n)&&!selected.includes(c));if(c)selected.push(c);}
 for(let k=Math.min(max,selected.length);k>=1;k--)for(const c of combinations(selected,k))if(validate(c))return c;
 return null;
}
function chooseChannels(pool,priorities,validate){
 // A prompt may combine all categories or expose a single one. Enumerate
 // at most three priorities per category, not arbitrary deck combinations.
 const opts=priorities.map(ns=>[...ns.map(n=>pool.find(c=>same(c,n))).filter(Boolean),null]);
 const candidates=[];
 function walk(i,cs,score){
  if(i===opts.length){if(cs.length)candidates.push({cs,score});return;}
  for(let j=0;j<opts[i].length;j++){const c=opts[i][j];if(c&&cs.includes(c))continue;walk(i+1,c?[...cs,c]:cs,score+(c?100-j:0));}
 }
 walk(0,[],0);candidates.sort((a,b)=>b.score-a.score);
 return candidates.find(x=>validate(x.cs))?.cs??null;
}
function installHandBlockV2(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseStadiumAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const st=s=>StateUtils.getStadiumCard(s),owns=(s,p)=>!!st(s)&&cards(p.stadium).includes(st(s));
 const has=(p,n)=>cards(p.hand).some(c=>same(c,n));
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone??p.lostZone)].filter(c=>same(c,n)).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,tried=new Set(),pending=null;
 const placements=p=>[{x:p.active,t:loc(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:loc(SlotType.BENCH,i)}))];
 const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const coreSlots=p=>placements(p).filter(r=>[V,MAX].includes(full(r.x)));
 function view(s,p,o){
  const enemy=rows(o),own=rows(p),cores=coreSlots(p);
  const energy=enemy.flatMap(x=>cards(x.energies)).map(c=>c.name);
  const enemyNames=enemy.map(x=>pk(x).name);
  const blocked=['Galarian Weezing','Wobbuffet','Klefki'].includes(pk(o.active)?.name)||enemy.some(x=>pk(x)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(x).length);
  const heldStadium=ST.some(n=>has(p,n)&&st(s)?.name!==n);
  const firstOwn=s.turn<=2;
  const stadiumUnused=p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards;
  const brookletAvailable=st(s)?.name===H&&!tried.has('brooklet')||has(p,H)&&stadiumUnused;
  return {turn:s.turn,firstOwn,threat:threat(enemyNames,energy),blocked,energy,barb:own.some(x=>full(x)===E),bin:own.some(x=>full(x)===B),core:cores.length>0,coreCount:cores.length,max:own.some(x=>full(x)===MAX),free:free(s,p).length,heldV:has(p,V),heldBin:has(p,B),heldBarb:has(p,E),heldShake:has(p,Q),heldStadium,heldBrooklet:has(p,H),stadiumOwn:owns(s,p),stadiumUnused,brookletAvailable,vipAvailable:firstOwn&&has(p,VIP)&&!p.cannotPlayItemCards,usedVstar:!!p.usedVSTAR,knownBarb:known(p,E),knownBin:known(p,B)};
 }
 function emit(s,a,key,why,pendingKind=null,extra={}){
  if(tried.has(key))return null;tried.add(key);
  if(!valid(s,a))return null;
  pending=pendingKind;audit.push({turn:s.turn,why,...extra});return a;
 }
 function play(s,p,n,t,why,kind=null){
  const i=cards(p.hand).findIndex(c=>same(c,n));
  if(i<0)return null;
  return emit(s,new PlayCardAction(id,i,t),n+':'+JSON.stringify(t),why,kind,{card:cards(p.hand)[i].fullName,target:t});
 }
 function playStadium(s,p,x){
  if(!x.stadiumUnused||x.stadiumOwn&&!(!x.bin&&x.heldBrooklet&&st(s)?.name!==H))return null;
  const order=!x.bin?[H,'Temple of Sinnoh','Dimension Valley','Silent Lab']:x.energy.includes('Double Dragon Energy')?['Temple of Sinnoh',H,'Dimension Valley','Silent Lab']:ST;
  for(const n of order)if(st(s)?.name!==n){const a=play(s,p,n,board,'v2-stadium');if(a)return a;}
 }
 function resolve(s,p,o,q){
  if(!pending)return null;
  const validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
  const pool=cards(q.cards),x=view(s,p,o),k=pending.kind;
  let c=null;
  if(q instanceof ChooseCardsPrompt){
   if(k==='box'&&q.cards===p.hand)c=selectDiscard(pool,x,validate);
   else if(q.cards===p.deck){
    if(k==='brooklet')c=chooseWanted(pool,[B],validate);
    else if(k==='vip')c=chooseWanted(pool,[...(!x.core?[V]:[]),...(!x.bin?[B]:[]),V, "Lillie's Clefairy ex"],validate,Math.min(2,x.free));
    else if(k==='fog')c=chooseWanted(pool,[pending.target??V,'Psychic Energy'],validate);
    else if(k==='seal')c=chooseWanted(pool,[pending.target,...(pending.target===H?ST:[]),Q,V,"Lillie's Determination",'Psychic Energy'].filter(Boolean),validate);
    else if(k==='box'||k==='arven'){
     const item=itemPriority(x),tool=x.usedVstar?['Float Stone','Stealthy Hood']:[A,'Float Stone','Stealthy Hood'];
     const stadium=x.energy.includes('Double Dragon Energy')&&x.bin?['Temple of Sinnoh',H,'Dimension Valley']:ST.slice(0,3);
     c=chooseChannels(pool,k==='arven'?[item,tool]:[item,tool,stadium,["Lillie's Determination",'Arven','Iono']],validate);
    }else if(k==='shake'){
     c=chooseWanted(pool,pending.target===E?[E,MAX]:[MAX],validate);
     if(c)pending.target=c[0].fullName;
    }
    if(!c&&['brooklet','vip','shake','fog'].includes(k)&&validate([]))c=[];
   }
  }else if(q instanceof ChoosePokemonPrompt&&k==='shake'){
   const n=pending.target===E?B:V;
   const host=rows(p).filter(r=>full(r)===n).sort((a,b)=>cards(b.energies).length-cards(a.energies).length).find(r=>validate([r]));
   if(host)c=[host];
  }
  if(c!==null){
   audit.push({turn:s.turn,why:'v2-prompt',kind:k,selected:c.map(y=>y.fullName??full(y)??null)});
   return new ResolvePromptAction(q.id,c);
  }
  return null;
 }
 // Reserve the one turn-ending Item; all other ordinary actions remain
 // under the common baseline policy unless we issue a goal-specific action.
 for(const t of ai.tactics??[]){
  if(typeof t.useTactic!=='function')continue;
  const use=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&a?.constructor.name==='PlayCardAction'&&name(cards(p.hand)[a.handIndex])===Q)return;
   return a;
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}
  pending=null;
  const x=view(s,p,o),want=x.threat&&!x.blocked&&s.turn<=4,slots=placements(p),open=free(s,p),itemOpen=!p.cannotPlayItemCards;
  if(want||x.barb&&x.threat&&!x.blocked){
   // Establish engine before committing the narrow one-prize line.
   if(!x.core&&x.heldV&&open.length){const a=play(s,p,V,loc(SlotType.BENCH,open[0].i),'v2-core-basic');if(a)return a;}
   if(want&&x.core&&!x.barb&&!x.bin&&x.heldBin&&open.length>=(x.coreCount>=2||x.max?1:2)){
    const a=play(s,p,B,loc(SlotType.BENCH,open[0].i),'v2-bin-basic');if(a)return a;
   }
   if(!x.barb&&x.bin&&x.heldBarb)for(const r of slots.filter(r=>full(r.x)===B&&r.x.pokemonPlayedTurn<s.turn)){
    const a=play(s,p,E,r.t,'v2-natural-evolve');if(a)return a;
   }
   if((x.barb||x.core&&x.bin&&(x.heldShake||x.heldBarb)||x.core&&!x.bin&&x.heldBrooklet&&(x.heldShake||has(p,A)||has(p,'Secret Box')))&&(!x.stadiumOwn||!x.bin&&x.heldBrooklet)){
    const a=playStadium(s,p,x);if(a)return a;
   }
   if(want&&!x.barb&&!x.bin&&x.core&&x.knownBin<2&&open.length>=(x.max||x.coreCount>=2?1:2)&&st(s)?.name===H){
    const a=emit(s,new UseStadiumAction(id),'brooklet','v2-brooklet-search',{kind:'brooklet'});if(a)return a;
   }
   if(want&&!x.barb&&x.vipAvailable&&open.length&&(!x.core||!x.bin&&!x.heldBin&&!x.brookletAvailable)){
    const a=play(s,p,VIP,board,'v2-vip-search',{kind:'vip'});if(a)return a;
   }
   if(want&&!x.core&&itemOpen&&open.length&&has(p,F)){
    const a=play(s,p,F,board,'v2-fog-core',{kind:'fog',target:V});if(a)return a;
   }
   if(want&&!x.barb&&itemOpen&&has(p,'Secret Box')&&cards(p.hand).length>=4&&(!x.core||!x.bin||!x.stadiumOwn||!x.heldShake)){
    const a=play(s,p,'Secret Box',board,'v2-box',{kind:'box'});if(a)return a;
   }
   if(want&&!x.barb&&itemOpen&&s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&has(p,'Arven')&&(!x.core||!x.bin||!x.heldShake)){
    const a=play(s,p,'Arven',board,'v2-arven',{kind:'arven'});if(a)return a;
   }
   const target=want?goalSeal(x):null;
   if(target){
    const host=coreSlots(p).find(r=>toolCards(r.x).some(c=>c.name===A));
    if(host){const a=emit(s,new UseAbilityAction(id,'Star Alchemy',host.t),'seal','v2-seal',{kind:'seal',target},{target});if(a)return a;}
    if(!host&&has(p,A))for(const r of coreSlots(p).filter(r=>!toolCards(r.x).length)){
     const a=play(s,p,A,r.t,'v2-seal-tool');if(a)return a;
    }
   }
   // Preserve the normal attachment when a turn-ending route is ready.
   if(want&&x.core&&x.bin&&x.stadiumOwn&&x.heldShake&&!x.barb&&x.firstOwn&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){
    const host=coreSlots(p).find(r=>!cards(r.x.energies).length);
    if(host&&has(p,'Psychic Energy')){const a=play(s,p,'Psychic Energy',host.t,'v2-core-energy');if(a)return a;}
    if(host&&!has(p,'Psychic Energy')&&itemOpen&&has(p,F)){const a=play(s,p,F,board,'v2-fog-fuel',{kind:'fog',target:'Psychic Energy'});if(a)return a;}
   }
  }
  const a=old(s);
  if(a?.constructor.name==='PassTurnAction'&&x.heldShake&&itemOpen&&s.turn<=4){
   const lock=want&&x.bin&&x.core&&x.stadiumOwn&&!x.barb&&x.knownBarb<2;
   const coreFallback=x.firstOwn&&x.core&&!x.max&&known(p,MAX)<4;
   if(lock||coreFallback){
    const b=play(s,p,Q,board,lock?'v2-shake-lock':'v2-shake-core',{kind:'shake',target:lock?E:MAX});if(b)return b;
   }
  }
  return a;
 };
 return audit;
}
function observePublicLock(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const x={barb:rows(p).filter(r=>full(r)===E).length,bin:rows(p).filter(r=>full(r)===B).length,ownerStadium:cards(p.stadium).map(c=>c.fullName),sourceStadium:cards(o.stadium).map(c=>c.fullName),core:rows(p).filter(r=>[V,MAX].includes(full(r))).map(full),sourceEnergy:rows(o).map(r=>[full(r),cards(r.energies).map(c=>c.fullName)])};
 const previous=out.at(-1)?.public;
 if(JSON.stringify(previous)!==JSON.stringify(x))out.push({ordinal,turnBefore,turnAfter:s.turn,action:action?.constructor.name,public:x});
}
module.exports={goalSeal,itemPriority,costOfDiscard,selectDiscard,chooseChannels,installHandBlockV2,observePublicLock};
