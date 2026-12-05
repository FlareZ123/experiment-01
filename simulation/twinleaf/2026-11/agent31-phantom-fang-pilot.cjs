'use strict';
const path=require('node:path');
const P='Psychic Energy',R='Reversal Energy',T='Triple Acceleration Energy',Z='Zoroark EVS',B='Banette CRE',G='Garbodor GRI',M='Mismagius CIN',Y='Mightyena ASR',F='Alolan Raticate PGO',S='Slowbro PGO';
const C="Lillie's Clefairy ex",L='Latias ex',U='Tapu Lele-GX',W='Mimikyu';
const payloads=[B,G,M,Y,F,S];
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',full=x=>pk(x)?.fullName??'',cards=x=>x?.cards??[];
const tools=x=>Array.isArray(x?.tools)?x.tools:cards(x?.tools);
function powerUnits(names,{behind=false,evolution=true,temple=false}={}){
 let units=0,psychic=0;
 for(const n of names){if(n===P||n==='Basic Psychic Energy'){units++;psychic++;}else if(n===R&&behind&&evolution&&!temple){units+=3;psychic+=3;}else if(n===T&&evolution&&!temple){units+=3;}else if(n===R||n===T){units++;}}
 return {units,psychic};
}
function payloadOptions(x){
 const {payload,funds,weakness=1,resistance=0,reduction=0,targetHP=Infinity,targetPrizes=1,ourPrizes=6,oppPrizes=6,oppItems=0,oppVmax=false,dragon=false,poison=false,laser=false,effectBlocked=false,damageBlocked=false,abilityBlocked=false,selfDamage=0,belt=0}=x;
 const out=[];const add=(attack,base,{counter=0,poisonFinish=false,score=0,prizes=0,cost=0,self=0}={})=>{
   const damage=damageBlocked?0:Math.max(0,(base+belt)*weakness-resistance-reduction);
   const ko=prizes>0||poisonFinish||damage>=targetHP;
   const taken=prizes|| (ko?targetPrizes:0);
   out.push({attack,damage,counter,poisonFinish,score:score+taken*250+(taken>=ourPrizes?1200:0)+Math.min(damage,targetHP)-cost*8-self,prizes:taken,ko,self});
 };
 if(payload===B&&funds.psychic>=1){const max=Math.max(0,Math.min(7,Math.floor((70-selfDamage)/10)));if(max>0){const required=Math.max(1,Math.ceil(((targetHP+resistance+reduction)/weakness-belt)/20));const n=Math.min(max,required);add('Resolute Spite',20*n,{counter:n*10,self:n*2,cost:1});}}
 if(payload===G&&funds.psychic>=1)add('Trashalanche',20*oppItems,{cost:1});
 if(payload===M&&funds.psychic>=1)add('Chaos Wheel',30,{score:dragon?115:25,cost:1});
 if(payload===Y&&(funds.units>=3||oppVmax&&!abilityBlocked))add('Wild Tackle',160,{self:10,cost:funds.units>=3?3:0});
 if(payload===F&&funds.units>=3&&!effectBlocked&&(poison||laser)){add('Super Fang',0,{poisonFinish:true,cost:3,score:20});}
 if(payload===S&&funds.units>=2&&oppPrizes===1&&ourPrizes<=2)add('Twilight Inspiration',0,{prizes:Math.min(2,ourPrizes),cost:2});
 return out.sort((a,b)=>b.score-a.score);
}
function installPhantomFang(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {PutDamagePrompt}=native('game/store/prompts/put-damage-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {CardType,Stage,SuperType,TrainerType,CardTag,SpecialCondition}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rs=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>!!pk(r.x));
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const held=(p,n)=>cards(p.hand).filter(c=>c.name===n||c.fullName===n);
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const dragonBoard=o=>rs(o).some(r=>pk(r.x)?.cardType?.includes(CardType.DRAGON));
 const tagged=(c,t)=>!!c?.hasTag?.(t);
 const prizes=x=>tagged(pk(x),CardTag.POKEMON_VMAX)||tagged(pk(x),CardTag.TAG_TEAM)||tagged(pk(x),CardTag.MEGA_EVOLUTION)?3:/ VSTAR$| V$|-GX$| ex$|-EX$/.test(name(x))?2:1;
 const hp=x=>Math.max(0,(pk(x)?.hp??0)+(x.hpBonus??0)-(x.damage??0));
 const blocked=(s,p,o)=>['Wobbuffet','Galarian Weezing','Garbodor'].includes(name(o.active))||rs(o).some(r=>pk(r.x)?.powers?.some(q=>q.name==='Garbotoxin')&&tools(r.x).length>0);
 const clefLive=(s,p,o)=>rs(p).some(r=>name(r.x)===C&&!r.x.noAbilities)&&!['Silent Lab','Path to the Peak'].includes(st(s))&&name(o.active)!=='Iron Thorns ex'&&!blocked(s,p,o)&&!tools(o.active).some(c=>c.name==='Stealthy Hood');
 const isPoison=x=>x.specialConditions?.includes(SpecialCondition.POISONED);
 const actualEnergy=x=>cards(x.energies).map(c=>c.name);
 const eligEnergy=c=>[P,R,T,'Basic Psychic Energy'].includes(c.name);
 const payloadType=n=>[B,G,M].includes(n)?CardType.PSYCHIC:[F,Y].includes(n)?CardType.DARK:CardType.WATER;
 function attackOptions(s,p,r,payload,added=[],transform=false,forceBelt=false){
   const o=other(s,p),tar=o.active,pc=pk(tar),type=payloadType(payload);
   if(!pc)return [];
   const w=pc.weakness?.find(x=>x.type===type),res=pc.resistance?.find(x=>x.type===type);
   const dragon=pc.cardType?.includes(CardType.DRAGON),weakness=tar.noWeaknessNextTurn?1:(dragon&&type===CardType.PSYCHIC&&clefLive(s,p,o))?2:w?(w.value??2):1;
   const before=transform?[]:actualEnergy(r.x),behind=p.getPrizeLeft()>o.getPrizeLeft(),evolution=true;
   const funds=powerUnits([...before,...added],{behind,evolution,temple:st(s)==='Temple of Sinnoh'});
   const defender=tar.preventDamageNextTurn,blockedDamage=!!defender&&(!defender.sourceStage||defender.sourceStage===Stage.STAGE_1)&&(!defender.sourceIsEvolution||defender.sourceIsEvolution===true);
   const laser=held(p,'Hypnotoxic Laser').length>0&&!p.cannotPlayItemCards&&!(tar.preventSpecialConditions||tar.cannotBeSpecialConditionedNextTurn);
   const belt=([...(transform?[]:tools(r.x)),...(forceBelt?[{name:'Choice Belt'}]:[])]).some(c=>c.name==='Choice Belt')&&/ V(?:STAR|MAX)?$/.test(name(tar))?30:0;
   return payloadOptions({payload,funds,weakness,resistance:Math.abs(res?.value??0),reduction:Math.max(0,Number(tar.damageReductionNextTurn)||0),targetHP:hp(tar),targetPrizes:prizes(tar),ourPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),oppItems:cards(o.discard).filter(c=>c.superType===SuperType.TRAINER&&c.trainerType===TrainerType.ITEM).length,oppVmax:rs(o).some(r=>tagged(pk(r.x),CardTag.POKEMON_VMAX)),dragon:dragonBoard(o),poison:isPoison(tar),laser,effectBlocked:!!tar.preventEffectsOfAttacksNextTurn||tools(tar).some(c=>c.name==='Mist Energy'),damageBlocked:blockedDamage,abilityBlocked:blocked(s,p,o)||r.x.noAbilities,selfDamage:transform?0:r.x.damage,belt});
 }
 const freeRetreat=(s,p)=>p.retreatedTurn<s.turn&&(!pk(p.active)?.retreat?.length||tools(p.active).some(c=>c.name==='Float Stone')&&st(s)!=='Jamming Tower'||pk(p.active)?.stage===Stage.BASIC&&rs(p).some(r=>name(r.x)===L&&!r.x.noAbilities)&&!['Silent Lab','Path to the Peak'].includes(st(s))&&name(other(s,p).active)!=='Iron Thorns ex');
 function plans(s,p){
   const out=[],o=other(s,p),es=manual(s,p)?held(p,P).concat(held(p,R),held(p,T)):[];
   for(const r of rs(p)){
     if(!r.active&&!freeRetreat(s,p))continue;
     const transform=full(r.x)===Z;
     if(transform&&blocked(s,p,o))continue;
     const choices=transform?[...new Set(cards(p.discard).map(c=>c.fullName).filter(n=>payloads.includes(n)))]:payloads.includes(full(r.x))?[full(r.x)]:[];
     for(const payload of choices)for(const e of [null,...es]){
       const possibleBelt=held(p,'Choice Belt').length>0&&(transform||!tools(r.x).length)&&/ V(?:STAR|MAX)?$/.test(name(o.active));
       for(const belt of possibleBelt?[false,true]:[false]){
         const a=attackOptions(s,p,r,payload,e?[e.name]:[],transform,belt)[0];if(!a)continue;
         const score=a.score-(e?12:0)-(transform?15:0)-(r.active?0:18)-(belt?5:0);
         out.push({...a,score,r,payload,e,transform,belt});
       }
     }
   }
   return out.sort((a,b)=>b.score-a.score);
 }
 let turn=-1,pending=null,failed=new Set(),searched=0,compressions=0;
 const choose=(q,s,cs,min=q.options?.min??0,max=q.options?.max??1)=>{
   const ordered=[...new Set(cs)],limit=Math.min(max,ordered.length);
   for(let n=limit;n>=min;n--){let tries=0;function rec(i,ys){if(++tries>1500)return;if(ys.length===n){try{return q.validate(ys,s)?ys:undefined}catch{return}}for(let j=i;j<ordered.length;j++){let v=rec(j+1,[...ys,ordered[j]]);if(v!==undefined)return v;}}let v=rec(0,[]);if(v!==undefined)return v;}
 };
 function discardScore(p,c){
   const n=c.name,k=held(p,n).length;
   if(payloads.includes(c.fullName))return 180;
   if(n==='Battle Compressor')return k>1?80:0;
   if(n==='Zorua'||c.fullName===Z)return k>2?60:-100;
   if([P,R,T].includes(n))return k>=3?30:-110;
   if(['Prime Catcher','Hypnotoxic Laser','Rescue Stretcher','Night Stretcher',C].includes(n))return k>1?50:-120;
   return k>1?80:10;
 }
 function compressorGoal(s,p){
   const o=other(s,p),d=cards(p.discard),order=[];
   if(dragonBoard(o))order.push(B,M);
   if(rs(o).some(r=>tagged(pk(r.x),CardTag.POKEMON_VMAX)))order.push(Y);
   if(held(p,T).length||held(p,R).length)order.push(F);
   order.push(G,B,F,M,Y,S);
   return [...new Set(order)].filter(n=>!d.some(c=>c.fullName===n));
 }
 function prompt(s,p,q){
   if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
     const bs=cards(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
     const order=['Zorua','Shuppet',W,C,L,U],first=order.map(n=>bs.find(c=>c.name===n)).find(Boolean);
     if(!first)return;
     const must=(q.options.min??1)>0?[first]:[];
     const more=bs.filter(c=>!must.includes(c)&&['Zorua','Shuppet',W].includes(c.name));
     const sel=choose(q,s,[...must,...more],q.options.min,Math.min(q.options.max,5));
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(q instanceof PutDamagePrompt&&full(p.active)===B&&pending?.kind==='attack'){
     const n=pending.counter??70;
     const choice=n===0?[]:[{target:tgt(SlotType.ACTIVE),damage:n}];
     try{if(q.validate(choice,s)){audit.push({turn:s.turn,why:'banette-counters',count:n});return new ResolvePromptAction(q.id,choice);}}catch{}
   }
   if(!(q instanceof ChooseCardsPrompt))return;
   if(pending?.kind==='transform'&&q.cards===p.discard){
     const sel=choose(q,s,cards(q.cards).filter(c=>c.fullName===pending.payload),1,1);
     if(sel){audit.push({turn:s.turn,why:'transform-payload',card:sel[0].fullName});return new ResolvePromptAction(q.id,sel);}
   }
   if(pending?.kind==='compress'&&q.cards===p.deck){
     const goals=compressorGoal(s,p),cs=goals.flatMap(n=>cards(q.cards).filter(c=>c.fullName===n).slice(0,1));
     if(held(p,'VS Seeker').length&&!cards(p.discard).some(c=>c.trainerType===TrainerType.SUPPORTER))cs.push(...cards(q.cards).filter(c=>c.name==="Lillie's Determination").slice(0,1));
     const sel=choose(q,s,cs,0,3);
     if(sel!==undefined){audit.push({turn:s.turn,why:'compress-payloads',cards:sel.map(c=>c.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
   if(pending?.kind==='search'&&q.cards===p.hand){
     const cs=cards(q.cards).slice().sort((a,b)=>discardScore(p,b)-discardScore(p,a));
     const sel=choose(q,s,cs,q.options.min,q.options.max);
     if(sel!==undefined)return new ResolvePromptAction(q.id,sel);
   }
   if(pending?.kind==='search'&&q.cards===p.deck){
     const cs=pending.wanted.flatMap(n=>cards(q.cards).filter(c=>c.name===n||c.fullName===n));
     const sel=choose(q,s,cs,q.options.min,1);
     if(sel!==undefined){if(!sel.length)failed.add('goal:'+pending.wanted[0]);audit.push({turn:s.turn,why:'search-choice',wanted:pending.wanted,selected:sel.map(c=>c.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
 }
 function search(s,p,goal,options){
   if(p.cannotPlayItemCards||searched>=4||held(p,goal).length||failed.has('goal:'+goal))return;
   for(const n of options){if(failed.has(n+goal))continue;const c=held(p,n)[0];if(!c)continue;
     if(n==='Ultra Ball'&&cards(p.hand).filter(x=>x!==c&&discardScore(p,x)>=0).length<2)continue;
     const a=play(s,p,c,board,'targeted-search');if(a){pending={kind:'search',wanted:[goal]};searched++;return a;}failed.add(n+goal);}
 }
 function plan(s,p){
   const o=other(s,p);if(!pk(p.active)||!pk(o.active))return;
   let options=plans(s,p),best=options[0];
   const shouldAttack=best&&best.score>15&&s.turn>1;
   if(shouldAttack&&(best.ko||best.score>130)){
     const a=settle(s,p,best);if(a)return a;
   }
   // Establish evolution hosts first. Do not bench a third support liability
   // while the actual attack engine lacks a second body.
   for(const r of rs(p).filter(r=>name(r.x)==='Zorua'&&r.x.pokemonPlayedTurn<s.turn)){
     if(s.turn>=3){const a=play(s,p,held(p,Z)[0],r.t,'evolve-zoroark');if(a)return a;}
   }
   const zCount=rs(p).filter(r=>name(r.x)==='Zorua'||full(r.x)===Z).length;
   const room=free(s,p);
   if(room>=0&&zCount<2){
     const a=play(s,p,held(p,'Zorua')[0],tgt(SlotType.BENCH,room),'bench-core')||search(s,p,'Zorua',['Level Ball','Ultra Ball']);if(a)return a;
   }
   if(s.turn>=3&&rs(p).some(r=>name(r.x)==='Zorua'&&r.x.pokemonPlayedTurn<s.turn)){
     const a=search(s,p,Z,['Ultra Ball']);if(a)return a;
   }
   if(dragonBoard(o)&&room>=0&&!rs(p).some(r=>name(r.x)===C)){
     const a=play(s,p,held(p,C)[0],tgt(SlotType.BENCH,room),'bench-fairy-zone')||search(s,p,C,['Fog Crystal','Ultra Ball']);if(a)return a;
   }
   if(room>=0&&zCount>=1&&held(p,'Shuppet').length&&!rs(p).some(r=>['Shuppet','Banette'].includes(name(r.x)))){
     const a=play(s,p,held(p,'Shuppet')[0],tgt(SlotType.BENCH,room),'direct-banette-host');if(a)return a;
   }
   for(const r of rs(p).filter(r=>name(r.x)==='Shuppet'&&r.x.pokemonPlayedTurn<s.turn)){
     const a=s.turn>=3&&play(s,p,held(p,B)[0],r.t,'direct-banette-evolve');if(a)return a;
   }
   if(!p.cannotPlayItemCards&&compressions<1&&compressorGoal(s,p).length>=2){
     const a=play(s,p,held(p,'Battle Compressor')[0],board,'stock-toolbox');
     if(a){pending={kind:'compress'};compressions++;return a;}
   }
   if(room>=0&&zCount>=2&&!rs(p).some(r=>name(r.x)===L)&&held(p,L).length){const a=play(s,p,held(p,L)[0],tgt(SlotType.BENCH,room),'mobility-latias');if(a)return a;}
   if(shouldAttack){const a=settle(s,p,best);if(a)return a;}
   // Prefer immediate one-Prize Mimikyu pressure when no transformed line.
   const act=rs(p)[0],e=actualEnergy(act.x);
   if(name(act.x)===W&&s.turn>1&&e.filter(x=>x===P).length>=(st(s)==='Dimension Valley'?1:1)&&(e.length>=(st(s)==='Dimension Valley'?1:2))){
     const a=emit(s,new AttackAction(id,'Ghost Eye'),'wall-pressure');if(a)return a;
   }
 }
 function settle(s,p,b){
   const k=[b.r.t.slot,b.r.t.index,b.payload,b.attack,b.transform].join(':');
   if(failed.has(k))return;
   // Move a fueled/potential attacker to Active before transform if possible;
   // no dependence on unseen opposing resources.
   if(!b.r.active){
     const a=emit(s,new RetreatAction(id,b.r.t.index),'pivot-payload',{payload:b.payload});if(a)return a;failed.add(k);return;
   }
   if(b.transform){
     const a=emit(s,new UseAbilityAction(id,'Phantom Transformation',b.r.t),'transform',{payload:b.payload,attack:b.attack,score:b.score});
     if(a){pending={kind:'transform',payload:b.payload};return a;}failed.add(k);return;
   }
   if(b.belt){const a=play(s,p,held(p,'Choice Belt')[0],b.r.t,'belt-for-ko');if(a)return a;}
   if(b.e){const a=play(s,p,b.e,b.r.t,'fund-payload');if(a)return a;failed.add(k);return;}
   if(b.poisonFinish&&!isPoison(other(s,p).active)){
     const a=play(s,p,held(p,'Hypnotoxic Laser')[0],board,'poison-fang');if(a)return a;failed.add(k);return;
   }
   const a=emit(s,new AttackAction(id,b.attack),'payload-attack',{payload:b.payload,projected:b.damage,ko:b.ko,counter:b.counter,prizes:b.prizes});
   if(a){pending={kind:'attack',counter:b.counter};return a;}
   failed.add(k);
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id);if(!p)return old(s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q)return prompt(s,p,q)||old(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
   if(turn!==s.turn){turn=s.turn;failed=new Set();searched=compressions=0;}
   pending=null;
   const a=plan(s,p);if(a)return a;
   const fallback=old(s);
   if(fallback?.constructor.name==='UseAbilityAction'&&fallback.name==='Phantom Transformation'){
     const target=StateUtils.getTarget(s,p,fallback.target);
     const b=plans(s,p).find(x=>x.r.x===target&&x.transform);
     if(b){pending={kind:'transform',payload:b.payload};return fallback;}
   }
   if(fallback?.constructor.name==='PlayCardAction'&&cards(p.hand)[fallback.handIndex]?.name==='Battle Compressor')pending={kind:'compress'};
   if(fallback?.constructor.name==='AttackAction'&&full(p.active)===B&&fallback.attackName==='Resolute Spite')pending={kind:'attack',counter:Math.max(0,Math.min(70,70-p.active.damage))};
   return fallback;
 };
 return audit;
}
module.exports={powerUnits,payloadOptions,installPhantomFang};
