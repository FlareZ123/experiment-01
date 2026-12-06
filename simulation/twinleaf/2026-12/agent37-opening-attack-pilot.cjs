'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
const {GamePhase}=native('game/store/state/state');
const {StateUtils}=native('game/store/state-utils');
const {Stage,CardTag}=native('game/store/card/card-types');
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const techs={leanSmoochum:{full:'Smoochum SSP',attack:'Happy Kiss'},leanSigilyph:{full:'Sigilyph SIT 75',attack:'Warning'}};
const row=p=>[p.active,...p.bench].filter(pk),energy=x=>cards(x.energies).length;
const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
const isV=c=>!!c&&[CardTag.POKEMON_V,CardTag.POKEMON_VMAX,CardTag.POKEMON_VSTAR].some(t=>c.hasTag(t));
function chooseSameTarget(q,s,p){
 const pool=cards(q.cardList).filter(x=>x.name==='Psychic Energy'),targets=p.bench.map((x,i)=>({x,i})).filter(({x})=>[V,MAX,CLEF].includes(full(x)));
 // Prefer the energy threshold of a ready attacker over flooding a single host.
 targets.sort((a,b)=>{const score=r=>full(r.x)===CLEF&&energy(r.x)<2?30:full(r.x)===V&&energy(r.x)<3?20:full(r.x)===MAX&&energy(r.x)<3?25:5;return score(b)-score(a);});
 for(const n of [2,1])for(const {i} of targets){if(pool.length<n)continue;const a=pool.slice(0,n).map(card=>({card,to:loc(SlotType.BENCH,i)}));if(q.validate(a,s))return a;}
 return [];
}
function chooseWarning(q,s,p,o){
 const pool=cards(q.cards),existing=row(p),free=p.bench.filter((x,i)=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length).length;
 const max=Math.min(free,isV(pk(o.active))?5:1);
 const desired=[...Array(Math.max(0,2-existing.filter(x=>[V,MAX].includes(full(x))).length)).fill(V),...(existing.some(x=>full(x)===CLEF)?[]:[CLEF]),...(existing.some(x=>pk(x)?.name==='Latias ex')?[]:['Latias ex SSP'])];
 let selected=[];
 for(const n of desired){if(selected.length>=max)break;const c=pool.find(x=>x.fullName===n&&!selected.includes(x));if(c&&q.validate([...selected,c],s))selected.push(c);}
 return selected;
}
function installOpeningAttack(ai,seat,arm){
 const tech=techs[arm],id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 let turn=-1,tried=new Set(),pending=false,attackTurn=-1;
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const hand=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const emit=(s,a,why)=>{if(tried.has(why)||!valid(s,a))return null;tried.add(why);audit.push({turn:s.turn,why});return a};
 const play=(s,p,c,t,why)=>c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why);
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();pending=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){pending=false;const c=cards(q.cards).find(x=>x.fullName===tech.full);if(c&&q.validate([c],s)){audit.push({turn:s.turn,why:'search-tech'});return new ResolvePromptAction(q.id,[c]);}if(q.validate([],s))return new ResolvePromptAction(q.id,[]);}
   if((attackTurn===s.turn||full(p.active)===tech.full)&&arm==='leanSmoochum'&&q instanceof AttachEnergyPrompt&&q.cardList===p.deck){
    const a=chooseSameTarget(q,s,p);if(q.validate(a,s)){audit.push({turn:s.turn,why:'same-target-charge',n:a.length});return new ResolvePromptAction(q.id,a);}
    throw Error('Smoochum prompt has no paper-legal choice');
   }
   if((attackTurn===s.turn||full(p.active)===tech.full)&&arm==='leanSigilyph'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){const a=chooseWarning(q,s,p,o);if(q.validate(a,s)&&a.length){audit.push({turn:s.turn,why:'warning-bench',n:a.length});return new ResolvePromptAction(q.id,a);}}
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const x=p.active,active=full(x)===tech.full,core=row(p).filter(x=>[V,MAX].includes(full(x))),eligible=s.turn===2&&!core.some(x=>full(x)===MAX);
  const benchTargets=p.bench.filter(x=>[V,MAX,CLEF].includes(full(x))),wanted=arm==='leanSmoochum'?benchTargets.some(x=>energy(x)<2):isV(pk(o.active))&&core.length<2;
  if(!eligible||!wanted)return old(s);
  if(active){
   // Exhaust ordinary setup before using the attack. No gratuitous attachment to Smoochum.
   const a=old(s),kind=a?.constructor.name;
   if(['AttackAction','PassTurnAction','RetreatAction'].includes(kind)){
    const n=emit(s,new AttackAction(id,tech.attack),'setup-attack');if(n){attackTurn=s.turn;return n;}
    if(arm==='leanSigilyph'&&p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){const n=play(s,p,hand(p,'Psychic Energy'),loc(SlotType.ACTIVE),'fund-warning');if(n)return n;}
   }
   return a;
  }
  // Do not sacrifice a funded Shadow Mist or Rondo line.
  if([V,CLEF].includes(full(x))&&energy(x)>0)return old(s);
  const stadium=StateUtils.getStadiumCard(s)?.name;
  const free=pk(x)?.retreat?.length===0||cards(x.tools).some(t=>t.name==='Float Stone')&&stadium!=='Jamming Tower'||pk(x)?.stage===Stage.BASIC&&row(p).some(y=>pk(y)?.name==='Latias ex')&&!['Silent Lab','Path to the Peak'].includes(stadium)&&!['Iron Thorns ex','Wobbuffet','Galarian Weezing'].includes(pk(o.active)?.name);
  if(!free||p.retreatedTurn>=s.turn)return old(s);
  const i=p.bench.findIndex(x=>full(x)===tech.full),j=p.bench.findIndex(x=>!pk(x)&&!cards(x).length);
  if(i>=0){const n=emit(s,new RetreatAction(id,i),'pivot-tech');if(n)return n;}
  if(j>=0){
   const c=hand(p,tech.full);if(c){const n=play(s,p,c,loc(SlotType.BENCH,j),'bench-tech');if(n)return n;}
   if(!c&&!p.cannotPlayItemCards&&core.length>0&&hand(p,'Fog Crystal')&&(arm==='leanSmoochum'||hand(p,'Psychic Energy')||stadium==='Dimension Valley')){const n=play(s,p,hand(p,'Fog Crystal'),board,'search-opening-tech');if(n){pending=true;return n;}}
  }
  return old(s);
 };
 return audit;
}
module.exports={installOpeningAttack,chooseSameTarget,chooseWarning};
