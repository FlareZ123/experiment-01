'use strict';
// A separate root-first intervention. TM: Evolution offers a legal route to
// two benched VMAXs even when newly played Basics cannot evolve normally.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const TM='Technical Machine: Evolution',DV='Dimension Valley',P='Psychic Energy';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
function reserveCore({turn,heldV,core,engine,free,supportReady,heldLele,wallOnly}){
 return turn<=4&&heldV>0&&core<2&&!engine&&free>0&&!wallOnly&&(free>=2||core===0||!(supportReady&&heldLele));
}
function tmGoal({turn,benchV,engine,heldMax,knownMax,activeV,activeMax,activeEnergy,itemLock,readyPrize,wallOnly}){
 if(turn<=1||turn>4||!benchV||engine||knownMax>=4||activeMax||readyPrize||wallOnly)return false;
 if(turn>=3&&heldMax>0)return false;
 return benchV>=2||(!activeV||activeEnergy===0)&&(turn===2||itemLock);
}
function chooseTargets(xs,validate){
 const vs=xs.filter(x=>full(x)===V);
 for(let n=Math.min(2,vs.length);n>=1;n--)for(let i=0;i<=vs.length-n;i++){const c=vs.slice(i,i+n);if(validate(c))return c;}
 return null;
}
function chooseArven(xs,validate,{needFuel,needBench}){
 const t=xs.find(x=>x.name===TM);if(!t)return null;
 const names=needFuel||needBench?['Fog Crystal','Mysterious Treasure','Hisuian Heavy Ball']:['Mysterious Treasure','Fog Crystal','VS Seeker','Night Stretcher'];
 for(const n of names){const c=xs.find(x=>x.name===n);if(c&&validate([t,c]))return [t,c];}
 return validate([t])?[t]:null;
}
function installEarlyCoreTM(ai,seat,{tm=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {CardType}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const free=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone)].filter(c=>c.fullName===n).length;
 const countEnergy=x=>cards(x?.energies).filter(c=>c.name===P).length;
 const support=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const wallOnly=o=>rows(o).length>0&&rows(o).every(x=>pk(x)?.name==='Iron Thorns ex');
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,target,why)=>{const i=cards(p.hand).findIndex(c=>c.name===n||c.fullName===n);return i>=0?emit(s,new PlayCardAction(id,i,target),why,{card:cards(p.hand)[i].fullName}):null;};
 let turn=-1,pending=null,tried=new Set();
 if(tm)for(const tactic of ai.tactics??[]){
  if(typeof tactic.useTactic!=='function')continue;
  const use=tactic.useTactic.bind(tactic);
  tactic.useTactic=function(s,p,...args){
   const a=use(s,p,...args);
   if(p?.id===id&&(a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name===TM||a?.constructor.name==='AttackAction'&&a.attackName==='Evolution'))return;
   return a;
  };
 }
 function info(s,p,o){
  const h=cards(p.hand),r=rows(p),b=p.bench.filter(x=>full(x)===V),n=full(p.active),e=countEnergy(p.active);
  // If a straightforward Rondo KO is visible, do not sacrifice it for setup.
  const projected=n===CLEF&&e>=(st(s)===DV?1:2)?20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length):0;
  const targetHP=(pk(o.active)?.hp??Infinity)+(o.active?.hpBonus??0)-(o.active?.damage??0);
  const dragon=pk(o.active)?.cardType?.includes(CardType.DRAGON)&&st(s)!=='Silent Lab'&&!toolCards(o.active).some(c=>c.name==='Stealthy Hood');
  return {turn:s.turn,heldV:h.filter(x=>x.fullName===V).length,core:r.filter(x=>[V,MAX].includes(full(x))).length,engine:r.filter(x=>full(x)===MAX).length,free:free(s,p).length,supportReady:support(s,p),heldLele:h.some(c=>c.name==='Tapu Lele-GX'),benchV:b.length,heldMax:h.filter(x=>x.fullName===MAX).length,knownMax:known(p,MAX),activeV:n===V,activeMax:n===MAX,activeEnergy:e,itemLock:!!p.cannotPlayItemCards,readyPrize:projected*(dragon?2:1)>=targetHP,wallOnly:wallOnly(o)};
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   const validate=x=>{try{return q.validate(x,s)}catch{return false}};
   if(pending==='arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const c=chooseArven(cards(q.cards),validate,{needFuel:countEnergy(p.active)===0&&!cards(p.hand).some(x=>x.name===P),needBench:p.bench.filter(x=>full(x)===V).length<2});
    if(c){audit.push({turn:s.turn,why:'tm-arven-search',selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   if(pending==='evolution'&&q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
    const c=chooseTargets(p.bench,validate);
    if(c){audit.push({turn:s.turn,why:'tm-evolution-targets',selected:c.map(x=>p.bench.indexOf(x))});return new ResolvePromptAction(q.id,c);}
   }
   if(pending==='evolution'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const x=cards(q.cards).find(c=>c.fullName===MAX&&validate([c]));
    const c=x?[x]:validate([])?[]:null;
    if(c){audit.push({turn:s.turn,why:'tm-evolution-search',selected:c.map(x=>x.fullName)});return new ResolvePromptAction(q.id,c);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}
  pending=null;
  const x=info(s,p,o),h=cards(p.hand);
  if(reserveCore(x)&&!tried.has('core')){
   const f=free(s,p)[0],a=play(s,p,V,tgt(SlotType.BENCH,f.i),'root-priority-core');
   if(a)return a;
   tried.add('core');audit.push({turn:s.turn,why:'root-priority-validation-rejected',context:x});
  }
  if(tm&&tmGoal(x)){
   const active=p.active,hasTM=toolCards(active).some(c=>c.name===TM),toolOpen=!toolCards(active).length&&st(s)!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0);
   const zero=st(s)===DV&&pk(active)?.cardType?.includes(CardType.PSYCHIC);
   const canValley=st(s)!==DV&&st(s)!=='Temple of Sinnoh'&&pk(active)?.cardType?.includes(CardType.PSYCHIC)&&h.some(c=>c.name===DV)&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards;
   const manual=x.activeEnergy===0&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&h.some(c=>c.name===P);
   const funding=zero||x.activeEnergy>0||canValley||manual;
   if(hasTM){
    if(!zero&&x.activeEnergy===0&&canValley){const a=play(s,p,DV,board,'tm-cost-valley');if(a)return a;}
    if(!zero&&x.activeEnergy===0&&manual){const a=play(s,p,P,tgt(SlotType.ACTIVE),'tm-cost-energy');if(a)return a;}
    if(!tried.has('attack')){
     const a=emit(s,new AttackAction(id,'Evolution'),'tm-evolution-attack',{benchV:x.benchV,zero});tried.add('attack');
     if(a){pending='evolution';return a;}
     audit.push({turn:s.turn,why:'tm-attack-validation-rejected',context:x,zero});
    }
   }else if(toolOpen&&funding){
    if(h.some(c=>c.name===TM)&&!tried.has('tool')){
     const a=play(s,p,TM,tgt(SlotType.ACTIVE),'tm-attach');tried.add('tool');if(a)return a;
    }
    if(!h.some(c=>c.name===TM)&&support(s,p)&&h.some(c=>c.name==='Arven')&&!tried.has('arven')){
     const a=play(s,p,'Arven',board,'tm-arven-play');tried.add('arven');if(a){pending='arven';return a;}
    }
   }
  }
  const a=old(s);
  if(tm&&a?.constructor.name==='PlayCardAction'&&h[a.handIndex]?.name==='Arven'&&tmGoal(x)&&!toolCards(p.active).length)pending='arven';
  if(tm&&a?.constructor.name==='AttackAction'&&a.attackName==='Evolution')pending='evolution';
  return a;
 };
 return audit;
}
module.exports={reserveCore,tmGoal,chooseTargets,chooseArven,installEarlyCoreTM};
