'use strict';
// Candidate-side Fusion Echo development policy. Root choices use own hand,
// own public resources, public opponent board and counts; card identities in
// deck are read only inside an authorized own search prompt. Native legality
// and actual damage resolution remain authoritative.
const path=require('node:path');
const MV='Mew V',MX='Mew VMAX',G='Genesect V',M='Meloetta',C="Lillie's Clefairy ex",O='Oricorio',L='Tapu Lele-GX';
const FSE='Fusion Strike Energy',DCE='Double Colorless Energy',P='Psychic Energy',DV='Dimension Valley',SF='Sky Field',ES="Elesa's Sparkle";
const FS=new Set([MV,MX,G,M,O]);
const isFSE=n=>n===FSE,psychic=n=>n===P||n==='Basic Psychic Energy';
function canonicalAttack(n){return n==='Melodius Echo'?'Melodious Echo':n;}
function nativeAttackName(attacks,wanted){return attacks.find(a=>canonicalAttack(a.name)===canonicalAttack(wanted))?.name??wanted;}
function funding(names,stadium) {
  const temple=stadium==='Temple of Sinnoh';
  return {units:names.reduce((s,n)=>s+(n===DCE&&!temple?2:1),0),
    psychic:names.filter(n=>psychic(n)||isFSE(n)&&!temple).length,
    fusion:names.filter(isFSE).length};
}
function costOK(f,p,c,stadium,psychicPokemon=true){
  return f.psychic>=p&&f.units>=p+Math.max(0,c-(stadium===DV&&psychicPokemon?1:0));
}
function damageAfter({base,tablets=0,fusionAttacker=false,weakness=1,resistance=0,reduction=0,prevent=false,ignoreEffects=false}){
  if(base<=0||prevent&&!ignoreEffects)return 0;
  return Math.max(0,(base+(fusionAttacker?30*tablets:0))*weakness-resistance-(ignoreEffects?0:reduction));
}
// Direct damage only. Do not equate damage counters or attack effects with damage.
function forecast({name,energies,stadium,boardFusionEnergy,bench,benchCount,targetHP,targetPrizes,weakness=1,resistance=0,reduction=0,prevent=false,safeguard=false,tablets=0}){
 const f=funding(energies,stadium),out=[];
 const push=(attack,base,{copy=null,ignoreEffects=false,ruleBox=false,fusionAttacker=FS.has(name)}={})=>{
   const d=damageAfter({base,tablets,fusionAttacker,weakness,resistance,reduction,prevent:prevent||safeguard&&ruleBox,ignoreEffects});
   if(d<=0)return;
   out.push({attack,copy,damage:d,ko:d>=targetHP,prizes:d>=targetHP?targetPrizes:0,ignoreEffects});
 };
 if(name===M&&costOK(f,1,1,stadium))push('Melodious Echo',70*boardFusionEnergy);
 if(name===G&&stadium!=='Temple of Sinnoh'&&f.fusion>=2&&f.units>=3)push('Techno Blast',210,{ruleBox:true});
 if(name===MX){
   if(costOK(f,0,2,stadium)){
     if(bench.includes(G))push('Cross Fusion Strike',210,{copy:'Techno Blast',ruleBox:true});
     if(bench.includes(M))push('Cross Fusion Strike',70*boardFusionEnergy,{copy:'Melodious Echo',ruleBox:true});
     if(bench.includes(MV))push('Cross Fusion Strike',70,{copy:'Psychic Leap',ruleBox:true});
   }
   if(costOK(f,2,0,stadium))push('Max Miracle',130,{ignoreEffects:true,ruleBox:true});
 }
 if(name===MV&&costOK(f,1,1,stadium))push('Psychic Leap',70,{ruleBox:true});
 if(name===C&&costOK(f,1,1,stadium))push('Full Moon Rondo',20+20*benchCount,{ruleBox:true,fusionAttacker:false});
 return out.sort((a,b)=>b.prizes-a.prizes||b.damage-a.damage||Number(a.copy==='Techno Blast')-Number(b.copy==='Techno Blast'));
}
function installFusionEcho(ai,seat,{aggressive=true,repair=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseAttackPrompt}=native('game/store/prompts/choose-attack-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {SuperType,Stage,CardType,TrainerType}=native('game/store/card/card-types');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {chooseAssignments}=require('./agent48-energy-prompt-repair.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',occupied=x=>!!pk(x),cards=x=>x?.cards??[];
 const en=x=>cards(x?.energies).map(c=>c.name),tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const rows=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>occupied(r.x));
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const get=(p,n)=>cards(p.hand).find(c=>c.name===n),held=(p,n)=>cards(p.hand).filter(c=>c.name===n).length;
 const count=(p,n)=>rows(p).filter(r=>name(r.x)===n).length,has=(p,n)=>!!get(p,n)||count(p,n)>0;
 const free=p=>p.bench.findIndex(x=>!occupied(x)&&cards(x).length===0);
 const fusionEnergy=p=>rows(p).reduce((a,r)=>a+en(r.x).filter(isFSE).length,0);
 const publicDragon=x=>pk(x)?.cardType?.includes(CardType.DRAGON)||/^Regidrago V(?:STAR)?$/.test(name(x));
 const dragonBoard=o=>rows(o).some(r=>publicDragon(r.x));
 const hp=x=>Math.max(0,Math.max(pk(x)?.hp??0,(pk(x)?.hp??0)+(x?.hpBonus??0),x?.hp??0)-(x?.damage??0));
 const prizes=x=>/VMAX|Mega | & /.test(name(x))?3:/ VSTAR$| V$|-GX$| ex$|-EX$/.test(name(x))?2:1;
 const safe=(q,x,s)=>{try{return q.validate(x,s)===true}catch{return false}};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,pending=null,failed=new Set(),usedGenesect=new Set(),tablets=0,searches=0,supportSpent=false,knownNoFse=false;
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 const playN=(s,p,n,why,t=board)=>{if(failed.has(n))return;const c=get(p,n);if(!c)return;const a=play(s,p,c,t,why);if(!a)failed.add(n);return a;};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&(!repair||!supportSpent);
 const stadiumPlayable=(s,p)=>p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards;
 const seenFusionAvailable=p=>repair&&knownNoFse?0:4-fusionEnergy(p)-held(p,FSE)-cards(p.discard).filter(c=>c.name===FSE).length-cards(p.lostZone).filter(c=>c.name===FSE).length;
 const attachRank=(s,p,r)=>{
   const n=name(r.x),f=funding(en(r.x),st(s)),o=other(s,p),dragon=dragonBoard(o);
   if(n===M)return (f.psychic===0?150:0)+(costOK(f,1,1,st(s))?0:100)+(s.turn<=2?60:0)+(r.active?35:0)+(dragon?25:0);
   if(n===MX)return (costOK(f,0,2,st(s))?0:140)+(r.active?45:0)+(f.psychic<2&&name(o.active)==='Mimikyu'?80:0);
   if(n===MV)return (f.units===0?80:0)+(r.active?20:0);
   if(n===G)return (f.fusion===0?65:0)+(name(o.active)==='Iron Thorns ex'?100:0);
   return 5;
 };
 function fairy(s,p,target){
   if(!publicDragon(target)||target.noWeaknessNextTurn)return false;
   if(st(s)!=='Jamming Tower'&&tools(target).some(c=>c.name==='Stealthy Hood'))return false;
   if(['Silent Lab','Path to the Peak'].includes(st(s)))return false;
   const o=other(s,p);
   if(['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active)))return false;
   if([...rows(p),...rows(o)].some(r=>pk(r.x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&tools(r.x).length>0)))return false;
   return rows(p).some(r=>name(r.x)===C&&!r.x.noAbilities);
 }
 function attackRows(s,p,r,target,{added=[],stadium=st(s),tabletCount=tablets}={}){
   const o=other(s,p),c=pk(target);
   const type=repair?(pk(r.x)?.cardType?.[0]??CardType.PSYCHIC):CardType.PSYCHIC;
   const w=(c?.weakness??[]).find(w=>w.type===type);
   const rs=(c?.resistance??[]).find(w=>w.type===type);
   const weakness=target.noWeaknessNextTurn?1:type===CardType.PSYCHIC&&fairy(s,p,target)?2:w?(w.value??2):1;
   const resistance=Math.abs(rs?.value??0);
   const safeguard=c?.fullName==='Mimikyu PAL'&&!target.noAbilities&&st(s)!=='Silent Lab';
   const bench=p.bench.filter(x=>occupied(x)&&x!==r.x).map(name);
   // After a pivot the old Active is a possible donor.
   if(!r.active&&occupied(p.active))bench.push(name(p.active));
   return forecast({name:name(r.x),energies:[...en(r.x),...added],stadium,boardFusionEnergy:fusionEnergy(p)+added.filter(isFSE).length,bench,
     benchCount:p.bench.filter(occupied).length+o.bench.filter(occupied).length,targetHP:hp(target),targetPrizes:prizes(target),weakness,resistance,
     reduction:Math.max(0,Number(target.damageReductionNextTurn)||0),prevent:!!target.preventDamageNextTurn,safeguard,tablets:tabletCount});
 }
 function desired(s,p){
   const o=other(s,p),dragon=dragonBoard(o),rs=rows(p),names=[];
   if(!count(p,MV)&&!count(p,MX))names.push(MV);
   if(!count(p,G))names.push(G);
   if(s.turn>=3&&count(p,MV)&&!get(p,MX))names.push(MX);
   if(!count(p,M)&&s.turn<=4)names.push(M);
   if(dragon&&!count(p,C))names.push(C);
   if(count(p,G)<2)names.push(G);
   if(count(p,MV)+count(p,MX)<2)names.push(MV);
   if(count(p,G)<3&&rs.filter(r=>FS.has(name(r.x))).length<5)names.push(G);
   return [...new Set(names)];
 }
 function discardScore(s,p,c){
   const n=c.name,k=held(p,n);
   if(n===FSE)return -1000;
   if(n===ES&&support(s,p)&&fusionEnergy(p)<3)return k>1?10:-500;
   if(n==='Battle VIP Pass'&&s.turn>2)return 200;
   if(n===DCE)return k>1?80:-80;
   if(n===MX)return k>1?40:count(p,MV)?-100:5;
   if(n===G||n===MV||n===M||n===C)return count(p,n)+k>2?50:-100;
   if(n==='Forest Seal Stone'||n==='Prime Catcher'||n==='Special Charge')return -100;
   if(n===DV&&st(s)!==DV)return k>1?30:-100;
   if(n===SF&&st(s)===SF)return 100;
   if(c.superType===SuperType.TRAINER)return k>1?70:20;
   return 0;
 }
 function chooseList(q,s,ordered,want=q.options?.max??1){
   const max=Math.min(want,q.options?.max??want,ordered.length),min=q.options?.min??0;
   // Most prompts need 1 or 2; retain physical card multiplicity.
   for(let k=max;k>=min;k--){
     let n=0;
     const rec=(i,ys)=>{if(++n>3000)return;if(ys.length===k)return safe(q,ys,s)?ys:undefined;
       for(let j=i;j<ordered.length;j++){const hit=rec(j+1,[...ys,ordered[j]]);if(hit!==undefined)return hit;}
     };
     const hit=rec(0,[]);if(hit!==undefined)return hit;
   }
 }
 function choose(s,p,q){
   if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
     const bs=cards(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
     const order=[MV,M,G,O,C,L],start=order.map(n=>bs.find(c=>c.name===n)).find(Boolean);
     if(!start)return;
     // Optional placement does not trigger Wonder Tag; retain Lele in hand.
     const extra=bs.filter(c=>c!==start&&[MV,G,M,O].includes(c.name));
     const activeChosen=(q.options?.min??1)>0?[start]:[];
     const room=p.bench.filter(x=>!occupied(x)&&cards(x).length===0).length;
     const preferred=[...activeChosen,...(activeChosen.length?extra:bs.filter(c=>[MV,G,M,O].includes(c.name)))].slice(0,room+activeChosen.length);
     const sel=chooseList(q,s,preferred,Math.min(preferred.length,(q.options?.max??6)));
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(q instanceof ChooseAttackPrompt&&name(p.active)===MX){
     const plan=attackRows(s,p,rows(p)[0],other(s,p).active).filter(a=>a.copy);
     for(const a of plan){for(const c of q.cards??[])for(const v of c.attacks??[]){if((repair?canonicalAttack(v.name):v.name)===a.copy&&q.validate(v)){
       audit.push({turn:s.turn,why:'echo-copy',copy:v.name,projected:a.damage});return new ResolvePromptAction(q.id,v);
     }}}
   }
   if(repair&&pending?.kind==='mix'){
     if(q instanceof AttachEnergyPrompt&&q.playerType!==PlayerType.TOP_PLAYER){
       const rs=rows(p).filter(r=>FS.has(name(r.x))&&q.slots.includes(r.t.slot)).sort((a,b)=>attachRank(s,p,b)-attachRank(s,p,a));
       const es=cards(q.cardList).filter(c=>c.name===FSE);
       const pool=rs.flatMap(r=>es.map(c=>({to:r.t,card:c})));
       const sel=chooseAssignments(pool,q.options,'to',a=>safe(q,a,s),pool.slice(0,1));
       if(sel!==undefined){if(!es.length)knownNoFse=true;audit.push({turn:s.turn,why:'echo-mix-attach',size:sel?.length??0});return new ResolvePromptAction(q.id,sel);}
     }
     if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
       const es=cards(q.cards).filter(c=>c.name===FSE);
       if(!es.length)knownNoFse=true;
       const sel=chooseList(q,s,es,1);
       if(sel!==undefined&&sel.length)return new ResolvePromptAction(q.id,sel);
     }
   }
   if(pending?.kind==='elesa'){
     if(q instanceof ChoosePokemonPrompt&&q.playerType!==PlayerType.TOP_PLAYER){
       const rs=rows(p).filter(r=>FS.has(name(r.x))&&q.slots.includes(r.t.slot)).sort((a,b)=>attachRank(s,p,b)-attachRank(s,p,a));
       const sel=chooseList(q,s,rs.map(r=>r.x),2);
       if(sel!==undefined){audit.push({turn:s.turn,why:'echo-elesa-targets',targets:sel.map(name)});return new ResolvePromptAction(q.id,sel);}
     }
     if(q instanceof AttachEnergyPrompt&&q.playerType!==PlayerType.TOP_PLAYER){
       const rs=rows(p).filter(r=>FS.has(name(r.x))&&q.slots.includes(r.t.slot)).sort((a,b)=>attachRank(s,p,b)-attachRank(s,p,a));
       const es=cards(q.cardList).filter(c=>c.name===FSE);
       const pool=rs.flatMap(r=>es.map(c=>({to:r.t,card:c})));
       // Respect all native target/card restrictions. Distinct target is
       // a paper Elesa constraint even if the native prompt omits it.
       const opts={...q.options,differentTargets:true};
       const prefer=rs.slice(0,Math.min(2,es.length)).map((r,i)=>({to:r.t,card:es[i]}));
       const sel=chooseAssignments(pool,opts,'to',a=>safe(q,a,s),prefer);
       if(sel!==undefined){if(repair&&es.length===0)knownNoFse=true;audit.push({turn:s.turn,why:'echo-elesa-attach',size:sel?.length??0,eligible:es.length,targets:sel?.map(x=>x.to)??[]});return new ResolvePromptAction(q.id,sel);}
     }
     if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
       const es=cards(q.cards).filter(c=>c.name===FSE);
       if(repair&&es.length===0)knownNoFse=true;
       const sel=chooseList(q,s,es,2);
       if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
     }
   }
   if(pending?.kind==='gust'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
     const x=q.playerType===PlayerType.TOP_PLAYER?other(s,p).bench[pending.opp]:q.playerType===PlayerType.BOTTOM_PLAYER?p.bench[pending.own]:null;
     if(occupied(x)&&safe(q,[x],s)){audit.push({turn:s.turn,why:'echo-gust-choice',target:name(x),side:q.playerType});return new ResolvePromptAction(q.id,[x]);}
   }
   if(pending?.kind==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return new ResolvePromptAction(q.id,true);
   if(!(q instanceof ChooseCardsPrompt))return;
   if(pending?.kind==='search'&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
     const cs=cards(q.cards).slice().sort((a,b)=>discardScore(s,p,b)-discardScore(s,p,a));
     const sel=chooseList(q,s,cs,q.options.max);
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(['search','seal','wonder'].includes(pending?.kind)&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const wanted=pending.wanted;
     const cs=wanted.flatMap(n=>cards(q.cards).filter(c=>c.name===n));
     const sel=chooseList(q,s,[...new Set(cs)],1);
     if(sel!==undefined){if(!sel.length&&pending.kind==='search')failed.add('target:'+wanted[0]);audit.push({turn:s.turn,why:'echo-search-choice',requested:wanted,selected:sel.map(c=>c.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
   if(pending?.kind==='charge'&&q.cards===p.discard){
     const sel=chooseList(q,s,cards(q.cards).filter(c=>c.name===FSE||c.name===DCE).sort((a,b)=>Number(b.name===FSE)-Number(a.name===FSE)),2);
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(pending?.kind==='vs'&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const sel=chooseList(q,s,cards(q.cards).filter(c=>c.name===ES),1);
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(pending?.kind==='vip'&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
     const order=desired(s,p).filter(n=>n!==MX).concat([G,MV,M,O,C]);
     const cs=order.flatMap(n=>cards(q.cards).filter(c=>c.name===n).slice(0,n===G?2:1));
     const sel=chooseList(q,s,[...new Set(cs)],Math.min(2,p.bench.filter(x=>!occupied(x)&&cards(x).length===0).length));
     if(sel!==undefined){audit.push({turn:s.turn,why:'echo-vip-choice',cards:sel.map(c=>c.name)});return new ResolvePromptAction(q.id,sel);}
   }
 }
 function search(s,p,wanted){
   if(searches>=3||p.cannotPlayItemCards||failed.has('target:'+wanted)||get(p,wanted))return;
   const names=wanted===MX?['Ultra Ball']:['Quick Ball','Ultra Ball'];
   for(const n of names){const c=get(p,n);if(!c)continue;
     const cost=n==='Ultra Ball'?2:1;
     if(cards(p.hand).filter(x=>x!==c&&discardScore(s,p,x)>0).length<cost)continue;
     const a=playN(s,p,n,'echo-search');if(a){pending={kind:'search',wanted:[wanted]};searches++;return a;}
   }
 }
 function deploy(s,p,n){
   const c=get(p,n),i=free(p);
   if(!c||i<0)return;
   return play(s,p,c,tgt(SlotType.BENCH,i),'echo-deploy');
 }
 function attackAction(p,plan){return new AttackAction(id,repair?nativeAttackName(pk(p.active)?.attacks??[],plan.attack):plan.attack);}
 function doAttack(s,p,plan){
   if(!plan||s.turn<=1)return;
   return emit(s,attackAction(p,plan),'echo-attack',{attack:plan.attack,copy:plan.copy,projected:plan.damage,projectedKO:plan.ko});
 }
 function tryGust(s,p,rs,cur){
   if(!aggressive||s.turn<=1)return;
   const o=other(s,p);if(!o.bench.some(occupied))return;
   const options=[];
   for(const r of rs.filter(r=>!r.active))for(let i=0;i<o.bench.length;i++){
     const x=o.bench[i];if(!occupied(x))continue;
     const a=attackRows(s,p,r,x)[0];
     if(a?.ko&&a.prizes>(cur?.prizes??0))options.push({r,x,i,a});
     // A free-retreat Mew can be the compulsory switch-in, then retreat
     // back to the currently funded attacker. This is not a double retreat.
     if([MV,MX].includes(name(r.x))&&p.retreatedTurn<s.turn&&rs[0]){
       const a2=attackRows(s,p,rs[0],x)[0];
       if(a2?.ko&&a2.prizes>(cur?.prizes??0))options.push({r,x,i,a:a2,pivot:true});
     }
   }
   options.sort((a,b)=>b.a.prizes-a.a.prizes||Number(!!a.pivot)-Number(!!b.pivot)||Number(name(b.r.x)===M)-Number(name(a.r.x)===M));
   if(!options.length)return;
   const q=options[0];
   for(const n of ['Prime Catcher','Guzma']){
     if(n==='Guzma'&&!support(s,p)||n==='Prime Catcher'&&p.cannotPlayItemCards)continue;
     const a=playN(s,p,n,'echo-funded-gust');if(a){pending={kind:'gust',own:q.r.t.index,opp:q.i};return a;}
   }
 }
 function plan(s,p){
   const o=other(s,p),rs=rows(p),ar=rs[0],dragon=dragonBoard(o);
   if(!ar||!occupied(o.active))return;
   const candidates=attackRows(s,p,ar,o.active),canAttack=s.turn>1;
   const cur=repair&&canAttack?candidates.find(a=>valid(s,attackAction(p,a))):candidates[0];
   // Preserve the immediate known knockout before spending more resources.
   if(canAttack&&cur?.ko&&!(name(ar.x)===MV&&!p.bench.some(occupied))){
     if(cur.prizes<(p.getPrizeLeft?.()??6)){const g=tryGust(s,p,rs,cur);if(g)return g;}
     const a=doAttack(s,p,cur);if(a)return a;
   }
   // Explicitly stage a one-Prize attack or evolving line rather than a
   // stranded support Pokemon. Native validity enforces all placement rules.
   if(s.turn<=2&&free(p)>=0&&!p.cannotPlayItemCards&&desired(s,p).length){
     const a=playN(s,p,'Battle VIP Pass','echo-vip');if(a){pending={kind:'vip'};return a;}
   }
   if(s.turn>=3&&get(p,MX))for(const r of rs.filter(r=>name(r.x)===MV)){
     const a=play(s,p,get(p,MX),r.t,'echo-evolve');if(a)return a;
   }
   const ds=desired(s,p);
   for(const n of ds){
     if(n===MX){const a=search(s,p,n);if(a)return a;continue;}
     if(free(p)<0)continue;
     if(get(p,n)){const a=deploy(s,p,n);if(a)return a;}
     else {const a=search(s,p,n);if(a)return a;}
   }
   // Deploy held second Genesect before spending a draw; leave room for
   // Clefairy on the Dragon matchup and a second attacking line.
   const fusionCount=rs.filter(r=>FS.has(name(r.x))).length;
   if(free(p)>=0&&count(p,G)<3&&get(p,G)&&(!dragon||has(p,C)||p.bench.filter(x=>!occupied(x)).length>=2)){
     const a=deploy(s,p,G);if(a)return a;
   }
   if((repair||free(p)>=0)&&get(p,SF)&&stadiumPlayable(s,p)&&st(s)!==SF&&st(s)!==DV&&fusionCount<5&&p.bench.filter(occupied).length>=4){
     const a=playN(s,p,SF,'echo-expand-engine');if(a)return a;
   }
   // Restore Special Energy's printed provision or remove stadium ability
   // lock. Never shrink an overfull Sky Field for a speculative conversion.
   if(stadiumPlayable(s,p)&&get(p,DV)&&st(s)!==DV&&!(st(s)===SF&&(p.bench.filter(occupied).length>5||o.bench.filter(occupied).length>5))){
     const improves=rs.some(r=>attackRows(s,p,r,o.active,{stadium:DV})[0]?.damage>(attackRows(s,p,r,o.active)[0]?.damage??0));
     const immediate=rs.some(r=>name(r.x)===M&&manual(s,p)&&(get(p,FSE)||get(p,P)));
     if(improves||immediate||['Temple of Sinnoh','Silent Lab','Path to the Peak'].includes(st(s))){
       const a=playN(s,p,DV,'echo-valley-conversion');if(a)return a;
     }
   }
   // If a protected engine is locked, one FSE on Genesect may reopen draw;
   // if an attack is already fundable, that prize tempo takes precedence.
   if(manual(s,p)){
     const options=[];
     for(const r of rs)for(const e of cards(p.hand).filter(c=>c.superType===SuperType.ENERGY)){
       if(e.name===FSE&&!FS.has(name(r.x)))continue;
       if(![M,MX,MV,G,C].includes(name(r.x)))continue;
       const next=attackRows(s,p,r,o.active,{added:[e.name]})[0],before=attackRows(s,p,r,o.active)[0];
       const delta=(next?.damage??0)-(before?.damage??0);
       let score=delta+(next?.ko&&!before?.ko?500:0)+(r.active?20:0);
       if(name(r.x)===M&&e.name===FSE&&funding(en(r.x),st(s)).psychic===0)score+=160;
       if(name(r.x)===MX&&e.name===DCE&&!costOK(funding(en(r.x),st(s)),0,2,st(s)))score+=120;
       if(name(r.x)===MV&&en(r.x).length===0)score+=65;
       if(name(r.x)===G&&e.name===FSE&&name(o.active)==='Iron Thorns ex'&&!en(r.x).includes(FSE))score+=120;
       if(name(r.x)===C&&e.name===P&&dragon)score+=35;
       if(e.name===FSE&&name(r.x)!==M&&name(r.x)!==G&&held(p,ES)&&s.turn<=2)score-=50;
       if(name(r.x)===G&&e.name!==FSE&&(!repair||funding(en(r.x),st(s)).fusion<2))score=-100;
       if(score>0)options.push({r,e,score});
     }
     options.sort((a,b)=>b.score-a.score);
     for(const q of options){const a=play(s,p,q.e,q.r.t,'echo-manual');if(a){audit.push({turn:s.turn,why:'echo-manual-target',target:name(q.r.x),score:q.score});return a;}}
   }
   const remaining=seenFusionAvailable(p);
   if(!p.cannotPlayItemCards&&cards(p.discard).filter(c=>c.name===FSE).length>=2&&fusionEnergy(p)<3){
     const a=playN(s,p,'Special Charge','echo-recycle-fusion');if(a){if(repair)knownNoFse=false;pending={kind:'charge'};return a;}
   }
   if(support(s,p)&&fusionCount>=2&&remaining>0&&fusionEnergy(p)<4){
     const a=playN(s,p,ES,'echo-elesa');if(a){pending={kind:'elesa'};return a;}
     if(!get(p,ES)&&cards(p.discard).some(c=>c.name===ES)&&!p.cannotPlayItemCards){
       const b=playN(s,p,'VS Seeker','echo-recover-elesa');if(b){pending={kind:'vs'};return b;}
     }
   }
   // Draw only from unspent physically present Genesect. A valid action is
   // not an assumption that an ability lock is bypassed.
   if(cards(p.hand).length<fusionCount&&p.deck.cards.length>fusionCount-cards(p.hand).length){
     for(const r of rs.filter(r=>name(r.x)===G&&!usedGenesect.has(pk(r.x)))){
       const a=emit(s,new UseAbilityAction(id,'Fusion Strike System',r.t),'echo-fusion-draw');
       if(a){usedGenesect.add(pk(r.x));return a;}
     }
   }
   if(support(s,p)&&!get(p,ES)&&remaining>0&&fusionCount>=2){
     if(free(p)>=0&&get(p,L)&&!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active))){
       const a=deploy(s,p,L);if(a){pending={kind:'wonder',wanted:[ES]};return a;}
     }
     if(!p.usedVSTAR){
       const host=rs.find(r=>[MV,MX,G].includes(name(r.x))&&tools(r.x).some(c=>c.name==='Forest Seal Stone'));
       if(host){const a=emit(s,new UseAbilityAction(id,'Star Alchemy',host.t),'echo-seal-elesa');if(a){pending={kind:'seal',wanted:[ES]};return a;}}
       if(get(p,'Forest Seal Stone'))for(const r of rs.filter(r=>[MV,MX,G].includes(name(r.x))&&!tools(r.x).length)){
         const a=play(s,p,get(p,'Forest Seal Stone'),r.t,'echo-seal-host');if(a)return a;
       }
     }
   }
   // Convert Tablet only when the projected damage actually crosses a KO
   // threshold; preserve otherwise. The real engine settles the damage.
   if(canAttack&&!p.cannotPlayItemCards&&get(p,'Power Tablet')&&!cur?.ko){
     const n=held(p,'Power Tablet');
     const boosted=attackRows(s,p,ar,o.active,{tabletCount:tablets+n})[0];
     if(boosted?.ko){const a=playN(s,p,'Power Tablet','echo-tablet-crosses-ko');if(a){tablets++;return a;}}
   }
   if(canAttack&&p.retreatedTurn<s.turn){
     const bench=rs.filter(r=>!r.active).map(r=>({r,a:attackRows(s,p,r,o.active)[0]})).filter(q=>q.a?.ko&&!cur?.ko);
     bench.sort((a,b)=>b.a.prizes-a.a.prizes||Number(name(b.r.x)===M)-Number(name(a.r.x)===M));
     for(const q of bench){const a=emit(s,new RetreatAction(id,q.r.t.index),'echo-pivot-ko',{target:name(q.r.x),projected:q.a.damage});if(a)return a;}
   }
   const gust=tryGust(s,p,rs,cur);if(gust)return gust;
   if(repair&&canAttack&&!cur?.ko&&p.retreatedTurn!==s.turn){
     // If the Active is underfunded or Techno Blast cooldown blocks it,
     // a legal pivot into a meaningful attack is preferable to a pass.
     const q=rs.filter(r=>!r.active).map(r=>({r,a:attackRows(s,p,r,o.active)[0]}))
       .filter(x=>x.a&&x.a.damage>=70&&x.a.damage>(cur?.damage??0))
       .sort((a,b)=>b.a.damage-a.a.damage)[0];
     if(q){const a=emit(s,new RetreatAction(id,q.r.t.index),'echo-pivot-pressure',{target:name(q.r.x),projected:q.a.damage});if(a)return a;}
   }
   if(repair&&canAttack&&name(ar.x)===MV&&!cur?.ko&&seenFusionAvailable(p)>0&&s.turn<=5&&funding(en(ar.x),st(s)).psychic>=1){
     const a=emit(s,new AttackAction(id,'Energy Mix'),'echo-energy-mix');if(a){pending={kind:'mix'};return a;}
   }
   if(canAttack&&cur&&cur.damage>=70&&!(name(ar.x)===MV&&!p.bench.some(occupied))){
     const a=doAttack(s,p,cur);if(a)return a;
   }
 }
 // Keep the generic policy as fallback, but do not let an inert off-axis
 // basic consume the last space before a known needed Fusion/Dragon role.
 for(const t of ai.tactics??[]){
   if(!t.useTactic||(!repair&&t.constructor.name!=='PlayBasicTactic'))continue;
   const prev=t.useTactic.bind(t);
   t.useTactic=function(s,p){const a=prev(s,p),c=cards(p.hand)[a?.handIndex];if(!a||!c)return a;
     if(repair&&p.id===id&&supportSpent&&a.constructor.name==='PlayCardAction'&&c.trainerType===TrainerType.SUPPORTER)return undefined;
     if(t.constructor.name!=='PlayBasicTactic')return a;
     const slots=p.bench.filter(x=>!occupied(x)&&cards(x).length===0).length;
     if(slots===1&&c.name===L&&(!has(p,G)||!has(p,MV)&&!count(p,MX)||dragonBoard(other(s,p))&&!has(p,C)))return undefined;
     return a;
   };
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id);if(!p)return old(s);
   if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();usedGenesect=new Set();tablets=0;searches=0;supportSpent=false;}
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q)return choose(s,p,q)||old(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
   pending=null;
   const a=plan(s,p)||old(s);
   if(repair&&a?.constructor.name==='PlayCardAction'){
     const c=cards(p.hand)[a.handIndex];
     if(c?.trainerType===TrainerType.SUPPORTER){
       if(supportSpent){audit.push({turn:s.turn,why:'echo-block-second-supporter',card:c.name});return new PassTurnAction(id);}
       supportSpent=true;
     }
     if(c?.name==='Special Charge'||c?.name==='Iono')knownNoFse=false;
   }
   return a;
 };
 return audit;
}
module.exports={funding,costOK,damageAfter,forecast,canonicalAttack,nativeAttackName,installFusionEcho};
