'use strict';
// Basic one-prize acceleration pilot. No deck identities outside a native
// deck-search prompt; no opponent hand/deck/prize access.
const path=require('node:path');
const L='Lunatone',S='Solrock',C="Lillie's Clefairy ex",T='Latias ex',G='Radiant Greninja',W='Mimikyu',E='Psychic Energy',LE='Tapu Lele-GX',M='Marshadow';
const arr=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name??'',occupied=x=>!!pk(x),tools=x=>Array.isArray(x?.tools)?x.tools:arr(x?.tools);
const nE=x=>arr(x?.energies).filter(c=>c.name===E).length;
const count=(xs,n)=>xs.filter(x=>x===n).length;
function priorities({board,hand=[],opponent=[],free,active='',stadium='',wantWall=false}){
 const result=[],all=()=>board.concat(result),add=(n,max)=>{if(result.length<free&&count(all(),n)<max)result.push(n);};
 if(!board.includes(L))add(L,1);
 if(active!==L&&!board.includes(T))add(T,1);
 if(wantWall)add(W,1);
 add(S,1);add(S,2);
 if(opponent.some(n=>/Regidrago|Dragapult|Dragonite|Goodra|Giratina VSTAR|Noivern|Kyurem|Salamence|Raging Bolt/.test(n)))add(C,1);
 add(S,3);add(L,2);
 if(stadium==='Sky Field'){add(S,4);add(G,1);}
 return result;
}
function damage(energy,{fairy=false,glasses=false,reduction=0}={}){return Math.max(0,(30+30*energy)*(fairy?(glasses?3:2):1)-reduction);}
function installLunar(ai,seat,{trolley=true,v2=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {StateUtils}=native('game/store/state-utils');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage,SuperType}=native('game/store/card/card-types');
 const old=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const tar=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const boardTarget={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const rows=p=>[{x:p.active,t:tar(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tar(SlotType.BENCH,i),active:false}))].filter(r=>occupied(r.x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board=p=>rows(p).map(r=>name(r.x));
 const held=(p,n)=>arr(p.hand).find(c=>c.name===n);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(stadium(s)==='Sky Field'?8:5)&&!occupied(x)&&arr(x).length===0);
 const spaces=(s,p)=>p.bench.filter((x,i)=>i<(stadium(s)==='Sky Field'?8:5)&&!occupied(x)&&arr(x).length===0).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false;}};
 let turn=-1,pending=null,attempts=new Set(),spentCards=new Set();
 const emit=(s,a,why)=>{if(valid(s,a)){audit.push({turn:s.turn,why});return a;}};
 const play=(s,p,n,why,t=boardTarget)=>{const c=held(p,n);return c&&emit(s,new PlayCardAction(id,arr(p.hand).indexOf(c),t),why);};
 const opp=(s,p)=>s.players.find(x=>x.id!==p.id);
 const isDragon=n=>/Regidrago|Dragapult|Dragonite|Goodra|Giratina VSTAR|Noivern|Kyurem|Salamence|Raging Bolt/.test(n);
 const isThorns=p=>board(p).includes('Iron Thorns ex');
 function plan(s,p){const o=opp(s,p),b=board(p),a=name(p.active),f=spaces(s,p);if(v2){const out=[],add=(n,max)=>{if(out.length<f&&count(b.concat(out),n)<max)out.push(n);};add(L,1);if(board(o).some(isDragon))add(C,1);add(S,1);if(a!==L&&abilityLive(s,p.active,p,o)&&!['Iron Thorns ex','Galarian Weezing','Klefki'].includes(name(o.active))&&stadium(s)!=='Silent Lab')add(T,1);add(S,2);add(S,3);add(L,2);if(stadium(s)==='Sky Field')add(S,4);return out;}return priorities({board:b,hand:arr(p.hand).map(c=>c.name),opponent:board(o),free:f,active:a,stadium:stadium(s),wantWall:isThorns(o)});}
 function abilityLive(s,x,p,o){
  const n=name(x),st=stadium(s);
  if(x.noAbilities||st==='Silent Lab')return false;
  if(v2){if(st==='Path to the Peak'&&[C,T,G,LE].includes(n))return false;if(st==='Power Plant'&&n===LE)return false;if(name(o.active)==='Wobbuffet'&&[S,G].includes(n))return false;if(name(o.active)==='Empoleon V'&&[S,W,M].includes(n))return false;if(name(o.active)==='Iron Thorns ex'&&[C,T,G,LE].includes(n))return false;if(['Galarian Weezing','Klefki'].includes(name(o.active)))return false;if([...rows(p),...rows(o)].some(r=>pk(r.x)?.powers?.some(a=>a.name==='Garbotoxin'&&tools(r.x).length||a.name==='Power of Alchemy')))return false;return true;}
  if((n===C||n===T||n===G||n===LE)&&['Path to the Peak','Power Plant'].includes(st)&&n!==G)return false;
  if(n===G&&st==='Path to the Peak')return false;
  if(['Galarian Weezing','Klefki'].includes(name(o.active)))return false;
  if(name(o.active)==='Iron Thorns ex'&&[C,T,G,LE].includes(n)&&n!==G)return false;
  if([...rows(p),...rows(o)].some(r=>pk(r.x)?.powers?.some(a=>a.name==='Garbotoxin')&&tools(r.x).length))return false;
  return true;
 }
 function bestMoon(s,p){return rows(p).filter(r=>name(r.x)===L).sort((a,b)=>(nE(b.x)*10+Number(b.active))-(nE(a.x)*10+Number(a.active)))[0];}
 function targetWanted(s,p){let ns=plan(s,p);return [...(v2&&bestMoon(s,p)&&manual(s,p)&&!held(p,E)?[E]:[]),...ns.filter(n=>!held(p,n)),...ns, ...(!held(p,E)&&manual(s,p)?[E]:[]),L,S,E,LE];}
 function discardScore(p,c){const n=c.name;if(n===E)return arr(p.hand).filter(x=>x.name===E).length>1?160:60;
  if(n==='Precious Trolley'&&!trolley)return 150;
  if([C,T,G,W,M,LE].includes(n)&&board(p).includes(n))return 100;
  if(n===S&&count(board(p),S)>=3)return 90;
  if(n===L&&count(board(p),L)>=2)return 90;
  if(['Level Ball','Fog Crystal','Nest Ball','Ultra Ball','Battle Compressor'].includes(n))return arr(p.hand).filter(x=>x.name===n).length>1?75:15;
  if(['Iono','Lillie\'s Determination','Arven','Brigette','Guzma'].includes(n))return arr(p.hand).filter(x=>['Iono','Lillie\'s Determination','Arven','Brigette','Guzma'].includes(x.name)).length>1?65:5;
  if(n==='Supereffective Glasses'&&arr(p.hand).filter(x=>x.name===n).length>1)return 80;
  if([S,L,C,T].includes(n)&&!board(p).includes(n))return -120;
  return 35;
 }
 function pick(q,s,order,max=q.options.max){
  const selected=[];
  for(const n of order){if(selected.length>=max)break;const c=arr(q.cards).find(c=>c.name===n&&!selected.includes(c)&&q.validate([...selected,c],s));if(c)selected.push(c);}
  return q.validate(selected,s)?selected:null;
 }
 function resolve(s,p,q){
  if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   const bs=arr(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
   const start=[L,W,T,C,S,G,M,LE].map(n=>bs.find(c=>c.name===n)).find(Boolean);
   if(start){let selected=[start];for(const n of [S,S,L]){if(selected.length>=Math.min(4,q.options.max))break;const c=bs.find(x=>x.name===n&&!selected.includes(x));if(c&&q.validate([...selected,c],s))selected.push(c);}
   if(q.validate(selected,s))return new ResolvePromptAction(q.id,selected);}
  }
  if(q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&pending?.kind==='sun'){
   const moon=bestMoon(s,p);if(moon){const c=arr(q.cardList).find(c=>c.name===E&&q.validate([{to:moon.t,card:c}],s));if(c)return new ResolvePromptAction(q.id,[{to:moon.t,card:c}]);}
  }
  if(q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER){
   if(pending?.kind==='sun'){const moon=bestMoon(s,p);if(moon&&q.validate([moon.x],s))return new ResolvePromptAction(q.id,[moon.x]);}
   if([GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_SWITCH].includes(q.message)){
    let rs=rows(p).filter(r=>!r.active&&q.validate([r.x],s));
    rs.sort((a,b)=>promoteScore(s,p,b.x)-promoteScore(s,p,a.x));
    if(rs.length)return new ResolvePromptAction(q.id,[rs[0].x]);
   }
  }
  if(!(q instanceof ChooseCardsPrompt))return;
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending){
   let xs=arr(q.cards).slice().sort((a,b)=>discardScore(p,b)-discardScore(p,a)),sel=[];
   for(const c of xs){if(sel.length>=q.options.min)break;sel.push(c);}
   if(q.validate(sel,s))return new ResolvePromptAction(q.id,sel);
  }
  if(q.cards===p.discard&&pending?.kind==='sun'){
   const c=arr(q.cards).find(c=>c.name===E&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);
  }
  if(q.cards===p.discard&&['Rescue Carrier','Night Stretcher'].includes(pending?.kind)){
   const xs=pick(q,s,targetWanted(s,p));if(xs)return new ResolvePromptAction(q.id,xs);
  }
  if(q.cards!==p.deck||!pending)return;
  if(pending.kind==='compressor'&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const n=Math.max(0,Math.min(3,Math.max(1,3-arr(p.discard).filter(c=>c.name===E).length)));
   const xs=pick(q,s,Array(n).fill(E));if(xs)return new ResolvePromptAction(q.id,xs);
  }
  if(pending.kind==='arven'&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const o=opp(s,p),needs=plan(s,p).length>0,spent=arr(p.discard).some(c=>c.name==='Precious Trolley');
   let names=[...(trolley&&needs&&!spent&&!held(p,'Precious Trolley')?['Precious Trolley']:[]),
   ...(!held(p,'Battle Compressor')&&arr(p.discard).filter(c=>c.name===E).length<2?['Battle Compressor']:[]),'Level Ball','Fog Crystal','Nest Ball','Ultra Ball','Rescue Carrier','Night Stretcher','Prime Catcher'];
   const glass=arr(q.cards).find(c=>c.name==='Supereffective Glasses');
   for(const n of names){const c=arr(q.cards).find(c=>c.name===n);if(c&&glass&&q.validate([c,glass],s))return new ResolvePromptAction(q.id,[c,glass]);if(c&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);}
  }
  if(q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
   const ns=plan(s,p),xs=pick(q,s,ns);if(xs)return new ResolvePromptAction(q.id,xs);
  }
  if(q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const ns=pending.kind==='wonder'?['Arven','Brigette',"Lillie's Determination",'Iono','Guzma']:targetWanted(s,p);
   const xs=pick(q,s,ns);if(xs&&xs.length)return new ResolvePromptAction(q.id,xs);
  }
 }
 function promoteScore(s,p,x){
  const n=name(x),o=opp(s,p),en=nE(x);
  if(n===L)return 100+25*en;
  if(n===W&&isThorns(o)&&abilityLive(s,x,p,o))return 180;
  if(n===C)return 60+20*en;
  if(n===T)return 50;
  if(n===W)return 45+10*en;
  return 10+10*en;
 }
 function use(s,p,n,why,kind,t=boardTarget){
  const key=why+':'+t.slot+':'+t.index,c=held(p,n);if(v2?spentCards.has(c):attempts.has(key))return;
  const a=play(s,p,n,why,t);if(a){attempts.add(key);spentCards.add(c);pending={kind};return a;}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=p&&opp(s,p);if(!p||!o)return old(s);
  if(s.turn!==turn){turn=s.turn;pending=null;attempts=new Set();spentCards=new Set();}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const st=stadium(s),ns=plan(s,p),moon=bestMoon(s,p),d=arr(p.discard).filter(c=>c.name===E).length,active=name(p.active);
  // Before any new resource spending, close an actual lethal Moon Kinesis.
  const projected=r=>damage(nE(r.x),{fairy:isDragon(name(o.active))&&rows(p).some(x=>name(x.x)===C&&abilityLive(s,x.x,p,o))&&!o.active.noWeaknessNextTurn,glasses:st!=='Jamming Tower'&&tools(r.x).some(x=>x.name==='Supereffective Glasses'),reduction:Math.max(0,Number(o.active.damageReductionNextTurn)||0)});
  const remaining=Math.max(0,(pk(o.active)?.hp??Infinity)+(Number(o.active.hpBonus)||0)-(Number(o.active.damage)||0));
  const attackMoon=()=>emit(s,new AttackAction(id,'Moon Kinesis'),'moon-kinesis');
  if(moon?.active&&projected(moon)>=remaining&&!o.active.preventDamageNextTurn&&name(o.active)!==W&&s.turn>1){const a=attackMoon();if(a)return a;}
  // Establish only missing functional bodies, not arbitrary bench fillers.
  const slot=free(s,p);
  if(slot>=0)for(const n of ns){if(!held(p,n))continue;const a=play(s,p,n,'bench-'+n,tar(SlotType.BENCH,slot));if(a)return a;}
  // Remove lock stadium or open the capacity needed for three Solrock + Clefairy.
  if((['Silent Lab','Path to the Peak','Power Plant','Wondrous Labyrinth Prism Star'].includes(st)||st!=='Sky Field'&&spaces(s,p)===0)&&held(p,'Sky Field')){
   const a=use(s,p,'Sky Field','capacity-stadium','stadium');if(a)return a;
  }
  if(st!=='Dimension Valley'&&st!=='Sky Field'&&held(p,'Dimension Valley')&&(moon||st==='Silent Lab')){
   const a=use(s,p,'Dimension Valley','valley','stadium');if(a)return a;
  }
  if(ns.length&&slot>=0&&!p.cannotPlayItemCards){
   if(trolley&&ns.length>=2){const a=use(s,p,'Precious Trolley','trolley','trolley');if(a)return a;}
   for(const n of ['Level Ball','Fog Crystal','Nest Ball','Ultra Ball']){
    if(n==='Fog Crystal'&&ns.every(n=>n===S))continue;
    const a=use(s,p,n,'search-'+n,n);if(a)return a;
   }
   for(const n of ['Rescue Carrier','Night Stretcher'])if(arr(p.discard).some(c=>ns.includes(c.name))){const a=use(s,p,n,'recover-'+n,n);if(a)return a;}
  }
  if(moon&&d<2&&count(board(p),S)>0&&!p.cannotPlayItemCards){const a=use(s,p,'Battle Compressor','compress-energy','compressor');if(a)return a;}
  if(moon&&manual(s,p)&&held(p,E)){const a=play(s,p,E,'manual-moon',moon.t);if(a)return a;}
  if(moon&&d>0){
   const desired=isDragon(name(o.active))?4:3;
   if(nE(moon.x)<desired||projected(moon)<remaining)for(const r of rows(p).filter(r=>name(r.x)===S&&abilityLive(s,r.x,p,o))){
    const key='sun:'+r.t.slot+':'+r.t.index;if(attempts.has(key))continue;
    const a=emit(s,new UseAbilityAction(id,'Sun Energy',r.t),'sun-energy');if(a){attempts.add(key);pending={kind:'sun'};return a;}
   }
  }
  if(moon&&isDragon(name(o.active))&&!tools(moon.x).length&&held(p,'Supereffective Glasses')&&st!=='Jamming Tower'){const a=play(s,p,'Supereffective Glasses','glasses',moon.t);if(a)return a;}
  if(s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards){
   if(ns.length>=2&&!p.cannotPlayItemCards&&held(p,'Arven')){const a=use(s,p,'Arven','arven','arven');if(a)return a;}
   if(ns.length>=2&&held(p,'Brigette')){const a=use(s,p,'Brigette','brigette','brigette');if(a)return a;}
   if(moon&&d<2&&held(p,'Arven')&&!p.cannotPlayItemCards){const a=use(s,p,'Arven','arven','arven');if(a)return a;}
   if(arr(p.hand).length<=5||!moon||ns.length>=2){
    for(const n of ["Lillie's Determination",'Iono']){const a=use(s,p,n,'draw-'+n,n);if(a)return a;}
    if(slot>=0&&!board(p).includes(LE)&&held(p,LE)&&abilityLive(s,p.active,p,o)){const a=use(s,p,LE,'wonder','wonder',tar(SlotType.BENCH,slot));if(a)return a;}
   }
  }
  for(const r of rows(p).filter(r=>name(r.x)===G&&abilityLive(s,r.x,p,o))){
   if(arr(p.hand).filter(c=>c.name===E).length<=Number(manual(s,p)))continue;
   const key='greninja';if(attempts.has(key))continue;
   const a=emit(s,new UseAbilityAction(id,'Concealed Cards',r.t),'concealed-cards');if(a){attempts.add(key);pending={kind:'greninja'};return a;}
  }
  if(moon&&!moon.active&&s.turn>1&&nE(moon.x)>=(st==='Dimension Valley'?2:3)&&p.retreatedTurn!==s.turn&&!(active===W&&isThorns(o))){
   const a=emit(s,new RetreatAction(id,moon.t.index),'pivot-moon');if(a)return a;
  }
  if(moon?.active&&s.turn>1){const a=attackMoon();if(a)return a;if(arr(p.hand).length<5){const x=emit(s,new AttackAction(id,'Cycle Draw'),'cycle-draw');if(x)return x;}}
  return old(s);
 };
 return audit;
}
module.exports={installLunar,priorities,damage};
