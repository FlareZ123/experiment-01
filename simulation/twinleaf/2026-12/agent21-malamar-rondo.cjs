'use strict';
// A separate architecture. No Shadow Rider V/VMAX policy. Own hand, public
// board, authorized native choices only; all commitments through Store.
const path=require('node:path');
const INK='Inkay FLI',MAL='Malamar FLI',MEW='Mew FCO',CLEF="Lillie's Clefairy ex JTG",GIRA='Giratina LOT',WOB='Wobbuffet PHF',WALL='Mimikyu PAL',LAT='Latias ex SSP';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const pEnergy=x=>cards(x?.energies).filter(c=>/^(?:Basic )?Psychic Energy$/.test(c.name)).length;
const rows=p=>[p.active,...p.bench].filter(pk);
function attackCost(attack,stadium){const printed={'Full Moon Rondo':2,'Shadow Impact':3,'Psychic Assault':2,'Ghost Eye':2,'Encounter':1}[attack]??99;const colored={'Full Moon Rondo':1,'Shadow Impact':2,'Psychic Assault':1,'Ghost Eye':2,'Encounter':0}[attack]??99;return Math.max(colored,printed-(stadium==='Dimension Valley'?1:0)+(stadium==='Wondrous Labyrinth Prism Star'?1:0));}
function attackOptions({attacker,donors,energy,stadium,benchCount,targetDamage,dragon,weaknessLive,glasses=false}){
 const choices=[];
 const available=attacker===MEW?donors:[attacker];
 const add=(donor,attack,base)=>{if(available.includes(donor)){const cost=attackCost(attack,stadium);choices.push({donor,attack,cost,damage:base*(dragon&&weaknessLive?(glasses?3:2):1),missing:Math.max(0,cost-energy)});}};
 add(CLEF,'Full Moon Rondo',20+20*benchCount);
 add(GIRA,'Shadow Impact',130);
 add(WOB,'Psychic Assault',10+targetDamage);
 return choices.sort((a,b)=>a.missing-b.missing||b.damage-a.damage||a.cost-b.cost);
}
function pickDiscard(names,wanted){
 const count=n=>names.filter(x=>x===n).length;
 // Acceleration fuel is a productive discard, but preserve last manual
 // Energy before engine development. Excess copies are alternative fuel.
 const energy=names.find(n=>n==='Psychic Energy'||n==='Psychic Energy CRE');
 if(energy&&names.filter(n=>/^Psychic Energy(?: CRE)?$/.test(n)).length>=2)return energy;
 const excess=names.find(n=>n!==wanted&&((n===MAL||n===INK||n===MEW)&&count(n)>=3||n===CLEF&&count(n)>=2||n==='Dimension Valley PHF'&&count(n)>=2||n==='Mysterious Treasure FLI'&&count(n)>=2||n==='Stealthy Hood UNB'&&count(n)>=2));
 return excess??null;
}
function installMalamarRondo(ai,seat,{v2=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseAttackPrompt}=native('game/store/prompts/choose-attack-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {SuperType,Stage}=native('game/store/card/card-types');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'',get=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),active=tgt(SlotType.ACTIVE),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=p=>[{x:p.active,t:active,active:true},...p.bench.map((x,index)=>({x,t:tgt(SlotType.BENCH,index),active:false}))].filter(r=>pk(r.x));
 const free=p=>p.bench.findIndex(x=>!pk(x)&&cards(x).length===0);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const support=(s,p)=>s.turn>1&&p.supporterTurn===0&&!p.cannotPlaySupporterCards;
 const tools=x=>toolCards(x);
 const dragon=x=>pk(x)?.cardType?.includes(require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output/game/store/card/card-types')).CardType.DRAGON)??false;
 const publicLock=(s,p,o,x)=>['Galarian Weezing','Klefki'].includes(pk(o.active)?.name)||pk(p.active)?.name==='Klefki'||rows(o).some(y=>pk(y)?.powers?.some(a=>a.name==='Garbotoxin'&&tools(y).length>0||a.name==='Power of Alchemy'&&pk(x)?.stage===Stage.BASIC));
 const basicLock=(s,p,o,x)=>st(s)==='Silent Lab'||publicLock(s,p,o,x);
 const fairyLive=(s,p,o)=>rows(p).some(x=>full(x)===CLEF&&!basicLock(s,p,o,x)&&st(s)!=='Path to the Peak'&&pk(o.active)?.name!=='Iron Thorns ex')&&!o.active.noWeaknessNextTurn&&!tools(o.active).some(c=>c.name==='Stealthy Hood');
 const opts=(s,p,o,r)=>attackOptions({attacker:full(r.x),donors:rows(p).map(full),energy:pEnergy(r.x),stadium:st(s),benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length,targetDamage:o.active.damage??0,dragon:dragon(o.active),weaknessLive:fairyLive(s,p,o),glasses:tools(r.x).some(c=>c.name==='Supereffective Glasses')&&st(s)!=='Jamming Tower'});
 let turn=-1,tried=new Set(),pending=null,failedSearch=new Set();
 function search(s,p,wanted){
  if(p.cannotPlayItemCards||failedSearch.has(wanted))return;
  for(const n of wanted===MAL?['Mysterious Treasure']:['Fog Crystal','Mysterious Treasure']){
   const c=get(p,n);if(!c||tried.has(c))continue;
   let discard=null;
   if(n==='Mysterious Treasure'){
    const rest=cards(p.hand).filter(x=>x!==c);
    const d=pickDiscard(rest.map(x=>x.fullName),wanted);
    discard=rest.find(x=>x.fullName===d);
    if(!discard&&rows(p).some(x=>full(x)===MAL)&&cards(p.hand).some(x=>/^Psychic Energy/.test(x.name)))discard=rest.find(x=>x.name==='Psychic Energy');
    if(!discard)continue;
   }
   tried.add(c);const a=play(s,p,n,'malamar-search');if(a){pending={kind:'search',wanted,discard};return a;}
  }
 }
 function choose(s,p,o,q){
  if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   const b=cards(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
   const prefer=[MEW,WOB,WALL,CLEF,GIRA,INK,LAT,'Tapu Lele-GX GRI'];
   const a=prefer.map(n=>b.find(c=>c.fullName===n)).find(Boolean)??b[0];
   if(a){const selected=[a,...b.filter(c=>c!==a&&c.fullName===INK).slice(0,(v2?a.fullName:full(a))===INK?1:2)].slice(0,q.options.max);if(q.validate(selected,s)){audit.push({turn:s.turn,why:'malamar-start',active:a.fullName,bench:selected.slice(1).map(c=>c.fullName)});return new ResolvePromptAction(q.id,selected);}}
  }
  if(v2&&pending?.kind==='compress'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   pending=null;const fuel=cards(q.cards).filter(c=>c.name==='Psychic Energy').slice(0,Math.max(0,3-cards(p.discard).filter(c=>c.name==='Psychic Energy').length));
   if(q.validate(fuel,s)){audit.push({turn:s.turn,why:'malamar-compressor-result',count:fuel.length});return new ResolvePromptAction(q.id,fuel);}
  }
  if(pending?.kind==='search'&&q instanceof ChooseCardsPrompt){
   if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending.discard&&q.validate([pending.discard],s)){audit.push({turn:s.turn,why:'malamar-search-discard',card:pending.discard.fullName});return new ResolvePromptAction(q.id,[pending.discard]);}
   if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const wanted=pending.wanted;pending=null;
    const c=cards(q.cards).find(c=>(c.fullName===wanted||c.name===wanted)&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'malamar-search-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    failedSearch.add(wanted);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
  }
  if(pending?.kind==='recharge'&&q instanceof AttachEnergyPrompt&&q.cardList===p.discard&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
   const to=pending.to;pending=null;
   for(const e of cards(p.discard).filter(c=>c.name==='Psychic Energy')){const v=[{to,card:e}];if(q.validate(v,s)){audit.push({turn:s.turn,why:'malamar-recharge-result',index:to.index});return new ResolvePromptAction(q.id,v);}}
  }
  if(pending?.kind==='copy'&&q instanceof ChooseAttackPrompt){
   const choices=pending.choices;pending=null;
   for(const c of choices){const donor=q.cards.find(x=>x.fullName===c.donor),a=donor?.attacks?.find(x=>x.name===c.attack);if(a&&q.validate(a,s)){audit.push({turn:s.turn,why:'malamar-copy-selected',donor:c.donor,attack:c.attack});return new ResolvePromptAction(q.id,a);}}
   if(q.validate(null,s))return new ResolvePromptAction(q.id,null);
  }
  if(pending?.kind==='encounter'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){const want=pending.wanted;pending=null;for(const n of want){const c=cards(q.cards).find(c=>c.fullName===n&&q.validate([c],s));if(c)return new ResolvePromptAction(q.id,[c]);}if(q.validate([],s))return new ResolvePromptAction(q.id,[]);}
  if(q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_DAMAGE&&q.playerType===PlayerType.BOTTOM_PLAYER){
   // Shadow Impact self-damage: preserve 50-HP Mew and 60-HP Inkay.
   const target=rows(p).filter(x=>(pk(x).hp??0)-(x.damage??0)>40&&q.validate([x],s)).sort((a,b)=>Number([INK,MAL,MEW].includes(full(a)))-Number([INK,MAL,MEW].includes(full(b)))||((pk(b).hp??0)-(b.damage??0))-((pk(a).hp??0)-(a.damage??0)))[0];
   if(target)return new ResolvePromptAction(q.id,[target]);
  }
 }
 function root(s,p,o){
  const rs=loc(p),all=rs.map(r=>full(r.x)),engine=all.filter(n=>[INK,MAL].includes(n)).length;
  const deploy=n=>free(p)>=0&&play(s,p,n,'malamar-deploy',tgt(SlotType.BENCH,free(p)));
  for(const r of rs.filter(r=>full(r.x)===INK)){const a=play(s,p,MAL,'malamar-evolve',r.t);if(a)return a;}
  if(engine<2){const a=deploy(INK);if(a)return a;if(!engine||s.turn<=5){const x=search(s,p,INK);if(x)return x;}}
  if(s.turn>=3&&all.includes(INK)&&!get(p,MAL)&&(v2?all.filter(n=>n===MAL).length<2:!all.includes(MAL))){const a=search(s,p,MAL);if(a)return a;}
  if(!all.includes(CLEF)&&free(p)>=0&&(all.includes(MEW)||rows(o).some(dragon))){const a=deploy(CLEF)||search(s,p,CLEF);if(a)return a;}
  if(!all.includes(MEW)&&free(p)>=0){const a=deploy(MEW)||search(s,p,MEW);if(a)return a;}
  if(all.filter(n=>n===MEW).length<2&&engine>=1&&free(p)>=0){const a=deploy(MEW);if(a)return a;}
  if(v2&&all.includes(MAL)&&!p.cannotPlayItemCards&&cards(p.discard).filter(c=>c.name==='Psychic Energy').length<2){
   const c=get(p,'Battle Compressor');if(c&&!tried.has(c)){tried.add(c);const a=play(s,p,'Battle Compressor','malamar-compressor');if(a){pending={kind:'compress'};return a;}}
  }
  if(!all.includes(GIRA)&&free(p)>=0&&all.includes(MAL)&&!all.includes(CLEF)){const a=deploy(GIRA);if(a)return a;}
  // Use Valley only when needed and no active Temple suppression is being
  // sacrificed. Preserve Sky Field when its extra bench drives Rondo.
  if(st(s)===''&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&all.some(n=>[MEW,CLEF,GIRA].includes(n))){const a=play(s,p,'Dimension Valley','malamar-valley');if(a)return a;}
  let attackers=rs.filter(r=>[MEW,CLEF,GIRA,WOB].includes(full(r.x))&&(full(r.x)!==MEW||!basicLock(s,p,o,r.x))).map(r=>({...r,choices:opts(s,p,o,r)})).filter(r=>r.choices.length);
  const ranked=attackers.sort((a,b)=>a.choices[0].missing-b.choices[0].missing||Number(full(b.x)===MEW)-Number(full(a.x)===MEW)||b.choices[0].damage-a.choices[0].damage||Number(b.active)-Number(a.active));
  const bench=ranked.filter(r=>!r.active&&r.choices[0].missing>0).sort((a,b)=>Number(full(b.x)===MEW)-Number(full(a.x)===MEW)||a.choices[0].missing-b.choices[0].missing)[0];
  if(bench&&cards(p.discard).some(c=>c.name==='Psychic Energy')){
   for(const r of rs.filter(r=>full(r.x)===MAL&&!publicLock(s,p,o,r.x))){
    const c=pk(r.x);if(tried.has(c)||p.marker?.hasMarker?.('PSYCHIC_RECHARGE_MARKER',c))continue;
    tried.add(c);const a=emit(s,new UseAbilityAction(id,'Psychic Recharge',r.t),'malamar-recharge',{recipient:full(bench.x),index:bench.t.index});if(a){pending={kind:'recharge',to:bench.t};return a;}
   }
  }
  const funded=ranked.find(r=>r.choices[0].missing===0&&(r.active||valid(s,new RetreatAction(id,r.t.index))));
  const candidate=funded??ranked.find(r=>r.active&&r.choices[0].missing<=1)??ranked.find(r=>!r.active&&r.choices[0].missing<=1&&valid(s,new RetreatAction(id,r.t.index)))??ranked[0];
  if(candidate){
   const top=candidate.choices[0];
   if(dragon(o.active)&&fairyLive(s,p,o)&&!tools(candidate.x).length&&get(p,'Supereffective Glasses')&&top.damage<(pk(o.active).hp??0)-(o.active.damage??0)&&top.damage*1.5>=(pk(o.active).hp??0)-(o.active.damage??0)){const a=play(s,p,'Supereffective Glasses','malamar-glasses',candidate.t);if(a)return a;}
   if(top.missing&&manual(s,p)){
    const a=play(s,p,'Psychic Energy','malamar-manual',candidate.t);if(a)return a;
    if(!get(p,'Psychic Energy')){const a=search(s,p,'Psychic Energy');if(a)return a;}
   }
   if(top.missing===0&&!candidate.active&&s.turn>1){const a=emit(s,new RetreatAction(id,candidate.t.index),'malamar-pivot',{recipient:full(candidate.x)});if(a)return a;}
  }
  if(support(s,p)&&cards(p.hand).length<=(v2?4:3)){const a=play(s,p,"Lillie's Determination",'malamar-draw')||play(s,p,'Iono','malamar-draw');if(a)return a;}
  if(v2&&s.turn>1&&st(s)!=='Dimension Valley'&&st(s)!=='Temple of Sinnoh'&&p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&get(p,'Dimension Valley')){
   const r=ranked.find(r=>r.active);if(r&&r.choices[0].missing===1&&attackCost(r.choices[0].attack,'Dimension Valley')<=pEnergy(r.x)){
    const a=play(s,p,'Dimension Valley','malamar-valley-conversion');if(a)return a;
   }
  }
  if(s.turn>1){
   const r=ranked.find(r=>r.active);
   if(r){
    const choices=r.choices.filter(x=>x.missing===0).sort((a,b)=>b.damage-a.damage);
    if(choices.length){
     if(full(r.x)===MEW&&!tried.has('copy')){
      tried.add('copy');const a=emit(s,new UseAbilityAction(id,'Memories of Dawn',active),'malamar-copy',{choices});if(a){pending={kind:'copy',choices};return a;}
     }else if(full(r.x)!==MEW){for(const x of choices){const a=emit(s,new AttackAction(id,x.attack),'malamar-attack',{damage:x.damage});if(a)return a;}}
    }
   }
  }
 }
 for(const tactic of ai.tactics??[]){if(typeof tactic.useTactic!=='function')continue;const use=tactic.useTactic.bind(tactic);tactic.useTactic=function(s,p,...args){const a=use(s,p,...args);if(p?.id===id&&a?.constructor.name==='UseAbilityAction'&&['Memories of Dawn','Psychic Recharge'].includes(a.name))return;return a;};}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,o,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();failedSearch=new Set();}pending=null;
  const a=root(s,p,o);if(a)return a;
  const b=old(s);
  if(b?.constructor.name==='PassTurnAction'&&s.turn>1&&full(p.active)===MEW){
   const x=emit(s,new AttackAction(id,'Encounter'),'malamar-encounter');if(x){pending={kind:'encounter',wanted:[MAL,INK,CLEF,MEW]};return x;}
  }
  return b;
 };
 return audit;
}
module.exports={attackCost,attackOptions,pickDiscard,installMalamarRondo};
