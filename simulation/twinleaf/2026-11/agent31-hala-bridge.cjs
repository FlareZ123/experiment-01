'use strict';
// A three-axis turn-conversion route. Exact two-card payment; native
// prompt validates Stadium, Special Energy and Tool, not just names.
const path=require('node:path');
const CLEF="Lillie's Clefairy ex JTG",WALL='Mimikyu PAL',DV='Dimension Valley',GH='Guzma & Hala',ME='Mystery Energy',P='Psychic Energy',FLOAT='Float Stone';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),DRAGO=/^Regidrago V(?:STAR)?$/;
function safePayment(hand,{wall=false,engineCount=0,needValley=false}={}){
 const counts={};for(const c of hand)counts[c.name]=(counts[c.name]??0)+1;
 const scores=hand.map((c,i)=>{
  let v=-1;
  if(c.name==='Shadow Rider Calyrex VMAX'&&(wall||counts[c.name]>Math.max(1,engineCount)))v=90;
  if(wall&&['Sky Field','Stealthy Hood'].includes(c.name))v=70;
  if(['Guzma & Hala',"Lillie's Determination",'Mysterious Treasure','Fog Crystal','Stealthy Hood','Dimension Valley','Tag Call'].includes(c.name)&&counts[c.name]>=2)v=Math.max(v,50);
  if(c.name===P&&counts[c.name]>=3)v=30;
  if(c.name===DV&&needValley&&counts[c.name]===1)v=-1;
  return {c,i,v};
 }).filter(x=>x.v>=0).sort((a,b)=>b.v-a.v||a.i-b.i);
 const out=[],used={};
 for(const x of scores){
  const n=x.c.name,allow=n==='Shadow Rider Calyrex VMAX'?(wall?counts[n]:Math.max(0,counts[n]-Math.max(1,engineCount))):n===P?counts[n]-2:wall&&['Sky Field','Stealthy Hood'].includes(n)?counts[n]:counts[n]-1;
  if((used[n]??0)>=allow)continue;
  out.push(x.c);used[n]=(used[n]??0)+1;if(out.length===2)return out;
 }
 return [];
}
function bridgeRoute({turn,stadium,energy,energyHeld,manual,valleyHeld,stadiumPlayable,pivot,canToolPivot,floatHeld,support,halaHeld,tagHeld,canItem,costs,lethal,wall,blocked}){
 if(turn<=1||blocked||(!lethal&&!wall)||(!pivot&&!canToolPivot))return null;
 const needValley=stadium!==DV&&energy<2; 
 if(needValley&&!stadiumPlayable)return null;
 const needEnergy=energy<1;if(needEnergy&&!manual)return null;
 const needFloat=!pivot;if(needFloat&&!canToolPivot)return null;
 const searchValley=needValley&&!valleyHeld,searchEnergy=needEnergy&&!energyHeld,searchFloat=needFloat&&!floatHeld;
 const search=searchValley||searchEnergy||searchFloat,mode=searchEnergy||searchFloat?1:0;
 if(search&&(!support||!halaHeld&&!(tagHeld&&canItem)||mode===1&&costs<2))return null;
 return {needValley,needEnergy,needFloat,search,mode,searchValley,searchEnergy,searchFloat};
}
function searchSelection(xs,validate,{wantValley=true,wantFloat=true,mode=1}={}){
 const valid=a=>{try{return validate(a)}catch{return false}};
 const priority=(ns)=>ns.flatMap(n=>xs.filter(c=>c.name===n).slice(0,1));
 const stad=priority(wantValley?[DV,'Temple of Sinnoh','Sky Field']:['Temple of Sinnoh','Sky Field',DV]);
 const tools=priority(wantFloat?[FLOAT,'Forest Seal Stone','Stealthy Hood']:['Forest Seal Stone','Stealthy Hood',FLOAT]),e=priority([ME]);
 if(mode===1){
  for(const s of stad)for(const t of tools)for(const p of e)if(valid([s,t,p]))return [s,t,p];
  for(const [a,b] of [[stad,e],[stad,tools],[tools,e]])for(const x of a)for(const y of b)if(valid([x,y]))return [x,y];
 }
 for(const x of [...stad,...(mode===1?[...e,...tools]:[])])if(valid([x]))return [x];
 return valid([])?[]:null;
}
function installHalaBridge(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {SelectOptionPrompt}=native('game/store/prompts/select-option-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {templeDenialValue}=require('./agent48-regidrago-tempo-v17.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const wallMode=o=>pk(o.active)?.name==='Iron Thorns ex'&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 const dragonMode=o=>rows(o).some(x=>DRAGO.test(pk(x)?.name??''));
 const energy=x=>cards(x?.energies).filter(c=>[P,ME].includes(c.name)).length;
 const basicP=x=>cards(x?.energies).filter(c=>c.name===P).length;
 const payoff=(s,p,o,r,wall)=>{
  if(wall)return true;
  const n=pk(o.active)?.name;if(!DRAGO.test(n??'')&&n!=='Budew')return false;
  if(o.active.preventDamageNextTurn||o.active.noWeaknessNextTurn&&n!=='Budew'||toolCards(o.active).some(c=>!['Float Stone','Forest Seal Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt'].includes(c.name)))return false;
  const count=p.bench.filter(pk).length+o.bench.filter(pk).length;
  if(st(s)==='Sky Field'&&(p.bench.filter(pk).length>5||o.bench.filter(pk).length>5))return false;
  return (20+20*count)*(DRAGO.test(n)?2:1)-Math.max(0,Number(o.active.damageReductionNextTurn)||0)>=(pk(o.active)?.hp??Infinity)+Math.max(0,o.active.hpBonus??0)-(o.active.damage??0);
 };
 const payContext=(p,o)=>({wall:wallMode(o),engineCount:rows(p).filter(x=>/^Shadow Rider Calyrex V(?:MAX)?$/.test(pk(x)?.name??'')).length,needValley:!hand(p,DV)});
 function plan(s,p,o){
  const wall=wallMode(o),dragon=dragonMode(o);
  if(!wall&&!dragon)return null;
  if(dragon&&(['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0))))return null;
  const exposed=rows(p).some(x=>full(x)!==WALL);
  if(wall&&exposed&&support(s,p)&&['Penny','Acerola','Cassius'].some(n=>hand(p,n)))return null;
  if(wall&&exposed&&st(s)==='Temple of Sinnoh')return null;
  if(dragon&&st(s)==='Temple of Sinnoh'&&!DRAGO.test(pk(o.active)?.name??'')&&templeDenialValue(rows(o).filter(x=>DRAGO.test(pk(x)?.name??'')).map(x=>cards(x.energies).map(c=>c.name))))return null;
  for(const r of loc(p).filter(r=>full(r.x)===(wall?WALL:CLEF))){
   const pivot=r.active||p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,r.t.index));
   const canToolPivot=!r.active&&p.retreatedTurn!==s.turn&&!toolCards(p.active).length&&!(p.active.specialConditions?.length)&&!p.active.cannotRetreatNextTurn&&st(s)!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0);
   const costs=safePayment(cards(p.hand).filter(c=>c!==hand(p,GH)&&c!==hand(p,'Tag Call')),payContext(p,o));
   const input={turn:s.turn,stadium:st(s),energy:energy(r.x),energyHeld:!!hand(p,P)||!!hand(p,ME),manual:manual(s,p),valleyHeld:!!hand(p,DV),stadiumPlayable:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,pivot,canToolPivot,floatHeld:!!hand(p,FLOAT),support:support(s,p),halaHeld:!!hand(p,GH),tagHeld:!!hand(p,'Tag Call'),canItem:!p.cannotPlayItemCards,costs:costs.length,lethal:dragon&&payoff(s,p,o,r,wall),wall,blocked:false};
   // Mystery attached under Temple has no Psychic type until we replace it.
   if(st(s)==='Temple of Sinnoh'&&basicP(r.x)===0&&energy(r.x)>=2)continue;
   const q=bridgeRoute(input);
   if(q)return {...r,...q,wall,attack:wall?'Ghost Eye':'Full Moon Rondo'};
  }
  return null;
 }
 let turn=-1,pending=null,converted=false,tried=new Set();
 function resolve(s,p,o,q){
  if(!pending)return;
  if(pending.kind==='tag'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const h=cards(q.cards).filter(c=>c.name===GH),m=cards(q.cards).find(c=>c.name==='Mallow & Lana');
   const choices=[...(h[0]&&h[1]?[[h[0],h[1]]]:[]),...(h[0]&&m?[[h[0],m]]:[]),...(h[0]?[[h[0]]]:[]),[]];
   const selected=choices.find(a=>q.validate(a,s));pending=null;if(selected){audit.push({turn:s.turn,why:'hala-tag-result',selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
  }
  if(pending.kind==='hala'&&q instanceof SelectOptionPrompt&&q.message===GameMessage.CHOOSE_OPTION){
   const mode=pending.plan.mode;
   if(q.options.disabled?.[mode]!==true&&q.validate(mode,s)){audit.push({turn:s.turn,why:'hala-mode',mode});return new ResolvePromptAction(q.id,mode);}
  }
  if(pending.kind==='hala'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const selected=safePayment(cards(q.cards),payContext(p,o));
   if(selected.length===2&&q.validate(selected,s)){audit.push({turn:s.turn,why:'hala-exact-payment',selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
  }
  if(pending.kind==='hala'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const selected=searchSelection(cards(q.cards),a=>q.validate(a,s),{wantValley:pending.plan.searchValley,wantFloat:pending.plan.searchFloat,mode:pending.plan.mode});
   if(selected){audit.push({turn:s.turn,why:'hala-search-result',selected:selected.map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}
  }
 }
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
   if(turn!==s.turn){turn=s.turn;pending=null;converted=false;tried=new Set();}
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||old(s);
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
   pending=null;
   const r=plan(s,p,o);
   if(r){
    if(r.search&&!tried.has(GH)&&hand(p,GH)){
     const a=play(s,p,GH,'hala-three-axis');if(a){pending={kind:'hala',plan:r};tried.add(GH);converted=true;return a;}
    }
    if(r.search&&!hand(p,GH)&&!tried.has('tag')){
     const a=play(s,p,'Tag Call','hala-tag-connector');if(a){pending={kind:'tag'};tried.add('tag');return a;}
    }
    if(!r.search){
     if(r.needValley){const a=play(s,p,DV,'hala-valley');if(a){converted=true;return a;}}
     if(r.needEnergy){const a=play(s,p,P,'hala-manual',r.t)||play(s,p,ME,'hala-special-manual',r.t);if(a){converted=true;return a;}}
     if(r.needFloat){const a=play(s,p,FLOAT,'hala-float',tgt(SlotType.ACTIVE));if(a){converted=true;return a;}}
     if(converted&&!r.needFloat&&!r.active&&p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,r.t.index),'hala-pivot');if(a)return a;}
     if(converted&&r.active){const a=emit(s,new AttackAction(id,r.attack),'hala-converted-attack',{target:full(o.active)});if(a)return a;}
    }
   }
   return old(s);
 };
 return audit;
}
module.exports={safePayment,bridgeRoute,searchSelection,installHalaBridge};
