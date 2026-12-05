'use strict';
// Candidate-only actor-visible targeted tax setup. Generic arm retains same fixed list.
// No rank/seed, opponent hand, deck or prize access. Search only native authorized prompts.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const same=(c,n)=>c?.fullName===n||c?.name===n;
const CONFIG={ariados:{basic:'Spinarak SIT 3',evo:'Ariados SIT 4',searchBasic:'Level Ball',searchEvo:'Level Ball'},espathra:{basic:'Flittle PAR',evo:'Espathra ex PAF',searchBasic:'Fog Crystal',searchEvo:'Evolution Incense'}};
function targetTax(mode,{enemyNames,grassWeak,turn,blocked}){
 if(blocked)return false;
 return mode==='ariados'?turn<=6&&enemyNames.some(n=>/Regidrago V(?:STAR)?$| VSTAR$/.test(n)):
 turn<=6&&(grassWeak||enemyNames.some(n=>/Regidrago V(?:STAR)?$/.test(n)));
}
function chooseSearch(x,mode){const c=CONFIG[mode];if(!c||!x.want||!x.core||!x.space)return null;
 if(!x.basic&&!x.evo&&!x.heldBasic&&x.basicUnknown>0)return {card:c.searchBasic,target:c.basic};
 if(x.basic&&!x.evo&&!x.heldEvo&&x.evoUnknown>0)return {card:c.searchEvo,target:c.evo};
 return null;
}
function activeTaxPivot({pass,visibleDrago,sourceUnits,free,activeTax,benchTax,benchBasic,shake,firstOwn}){
 if(!pass||!visibleDrago||sourceUnits>3||!free||activeTax)return null;
 return benchTax?'evolved':benchBasic&&shake&&firstOwn?'shake':null;
}
function installTax(ai,seat,mode,{copies=2,compact=false,activeTax=false}={}){
 const cfg=CONFIG[mode];if(!cfg)throw Error('tax mode');
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {CardType,Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const placements=p=>[{x:p.active,t:loc(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:loc(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const open=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(StateUtils.getStadiumCard(s)?.name==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const hand=(p,n)=>cards(p.hand).find(c=>same(c,n));
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone??p.lostZone)].filter(c=>same(c,n)).length;
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const weak=x=>(pk(x)?.weakness??[]).some(w=>w.type===CardType.GRASS);
 const energy=x=>cards(x?.energies).length;
 let turn=-1,tried=new Set(),pending=null;
 function emit(s,a,key,why,k=null,extra={}){if(tried.has(key))return null;tried.add(key);if(!valid(s,a))return null;pending=k;audit.push({turn:s.turn,why,...extra});return a;}
 function play(s,p,n,t,why,k=null){const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),n+':'+JSON.stringify(t),why,k,{card:c.fullName,target:t});}
 function view(s,p,o){
  const rs=rows(p),enemy=rows(o);
  const blocked=[...rs,...enemy].some(y=>pk(y)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(y).length)||['Galarian Weezing','Wobbuffet','Klefki'].includes(pk(o.active)?.name)||mode==='espathra'&&pk(o.active)?.name==='Iron Thorns ex';
  const core=rs.filter(r=>[V,MAX].includes(full(r))).length;
  return {want:compact?(!blocked&&s.turn<=8&&enemy.some(weak)):targetTax(mode,{enemyNames:enemy.map(y=>pk(y).name),grassWeak:enemy.some(weak),turn:s.turn,blocked}),core:core>0,space:open(s,p).length>=(core>1?1:2),basic:rs.some(r=>full(r)===cfg.basic),evo:rs.some(r=>full(r)===cfg.evo),heldBasic:!!hand(p,cfg.basic),heldEvo:!!hand(p,cfg.evo),basicUnknown:copies-known(p,cfg.basic),evoUnknown:copies-known(p,cfg.evo)};
 }
 function resolve(s,p,q){
  if(!pending)return null;
  const validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
  let chosen=null;
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck){
   const c=cards(q.cards).find(c=>same(c,pending.target)&&validate([c]));if(c)chosen=[c];else if(validate([]))chosen=[];
  }else if(q instanceof ChoosePokemonPrompt&&pending.kind==='shake'){
   const base=pending.target===cfg.evo?cfg.basic:V;
   const r=rows(p).filter(x=>full(x)===base).sort((a,b)=>energy(b)-energy(a)).find(x=>validate([x]));if(r)chosen=[r];
  }
  if(chosen!==null){audit.push({turn:s.turn,why:'tax-prompt',kind:pending.kind,selected:chosen.map(c=>c.fullName??full(c))});return new ResolvePromptAction(q.id,chosen);}
 }
 // Preserve turn-ending Shake until the common policy has no further play.
 for(const t of ai.tactics??[]){if(typeof t.useTactic!=='function')continue;const use=t.useTactic.bind(t);t.useTactic=function(s,p,...a){const r=use(s,p,...a);if(p?.id===id&&r?.constructor.name==='PlayCardAction'&&cards(p.hand)[r.handIndex]?.name==='Boost Shake')return;return r;};}
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
  const x=view(s,p,o),items=!p.cannotPlayItemCards,rs=placements(p);
  if(x.want&&x.core){
   if(x.basic&&!x.evo&&x.heldEvo)for(const r of rs.filter(r=>full(r.x)===cfg.basic&&r.x.pokemonPlayedTurn<s.turn)){
    const a=play(s,p,cfg.evo,r.t,'tax-natural-evolve');if(a)return a;}
   if(x.space&&!x.basic&&!x.evo&&x.heldBasic){const a=play(s,p,cfg.basic,loc(SlotType.BENCH,open(s,p)[0].i),'tax-deploy-basic');if(a)return a;}
   // Search only when the stage is absent from both board and hand.
   const goal=chooseSearch({...x,space:x.space||x.basic},mode);
   if(items&&goal){const a=play(s,p,goal.card,board,'tax-search',{kind:'search',target:goal.target});if(a)return a;}
  }
  if(mode==='espathra'&&s.turn>1&&weak(o.active)&&!o.active.preventDamageNextTurn&&!o.active.noWeaknessNextTurn&&!(o.active.damageReductionNextTurn>0)&&toolCards(o.active).every(c=>['Float Stone','Forest Seal Stone','Stealthy Hood','Air Balloon','Muscle Band','Choice Band','Choice Belt'].includes(c.name))){
   // Counting physical Energy cards underestimates multi-unit Energy; only
   // force a conversion when that conservative estimate is already lethal.
   for(const r of rs.filter(r=>full(r.x)===cfg.evo)){
    const hasEnergy=cards(r.x.energies).some(c=>c.name==='Psychic Energy'),canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&!!hand(p,'Psychic Energy');
    const dmg=2*(30+30*(energy(o.active)+energy(r.x)+(hasEnergy?0:canAttach?1:0)));
    if(dmg<(pk(o.active)?.hp??Infinity)+(o.active.hpBonus??0)-(o.active.damage??0)||!hasEnergy&&!canAttach)continue;
    if(!r.active&&(p.retreatedTurn===s.turn||!valid(s,new RetreatAction(id,r.t.index))))continue;
    if(!hasEnergy){const a=play(s,p,'Psychic Energy',r.t,'tax-grass-lethal-energy');if(a)return a;}
    if(r.active){const a=emit(s,new AttackAction(id,'Psy Ball'),'psyball','tax-grass-lethal',{},{damageLowerBound:dmg});if(a)return a;}
    else{const a=emit(s,new RetreatAction(id,r.t.index),'retreat-espathra','tax-grass-lethal-pivot');if(a)return a;}
   }
  }
  const a=old(s);
  if(activeTax&&mode==='espathra'&&x.want&&x.core&&a?.constructor.name==='PassTurnAction'){
   const stadium=StateUtils.getStadiumCard(s)?.name??'',activeTools=toolCards(p.active);
   const enemy=rows(o).filter(y=>/^Regidrago V(?:STAR)?$/.test(pk(y)?.name??''));
   const units=y=>cards(y.energies).reduce((n,c)=>n+(c.name==='Double Dragon Energy'&&stadium!=='Temple of Sinnoh'?2:1),0);
   const freeRetreat=p.retreatedTurn!==s.turn&&!(p.active?.cannotRetreatNextTurn||p.active?.specialConditions?.length)&&!toolCards(o.active).some(c=>c.name==='Tool Jammer')&&((pk(p.active)?.retreat?.length??99)===0||(stadium!=='Jamming Tower'&&activeTools.some(c=>c.name==='Float Stone'))||(pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(stadium)&&rows(p).some(y=>full(y)==='Latias ex SSP')));
   const benchEvo=rs.find(r=>!r.active&&full(r.x)===cfg.evo),benchBase=rs.find(r=>!r.active&&full(r.x)===cfg.basic);
   const plan=activeTaxPivot({pass:true,visibleDrago:enemy.length>0,sourceUnits:enemy.length?Math.max(...enemy.map(units)):99,free:freeRetreat,activeTax:full(p.active)===cfg.evo,benchTax:!!benchEvo,benchBasic:!!benchBase,shake:items&&!!hand(p,'Boost Shake')&&x.evoUnknown>0,firstOwn:s.turn<=2});
   const r=plan==='evolved'?benchEvo:plan==='shake'?benchBase:null;
   if(r){const b=emit(s,new RetreatAction(id,r.t.index),'active-tax-pivot','tax-active-before-pass',null,{mode:plan,sourceUnits:Math.max(...enemy.map(units))});if(b)return b;}
  }
  if(a?.constructor.name==='PassTurnAction'&&s.turn<=2&&items&&hand(p,'Boost Shake')){
   const target=x.want&&x.core&&x.basic&&!x.evo&&x.evoUnknown>0?cfg.evo:rs.some(r=>full(r.x)===V)&&!rs.some(r=>full(r.x)===MAX)&&known(p,MAX)<4?MAX:null;
   if(target){const b=play(s,p,'Boost Shake',board,'tax-shake',{kind:'shake',target});if(b)return b;}
  }
  return a;
 };
 return audit;
}
function observeTax(store,seat,ordinal,action,turnBefore,out,mode){
 const s=store.state,p=s.players?.[seat],o=s.players?.[1-seat];if(!p||!o)return;
 const x={tax:rows(p).filter(r=>full(r)===CONFIG[mode].evo).length,active:full(p.active),sourceActive:full(o.active),sourceEnergy:rows(o).map(r=>[full(r),cards(r.energies).map(c=>c.fullName)])};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,turnAfter:s.turn,action:action?.constructor.name,public:x});
}
module.exports={targetTax,chooseSearch,activeTaxPivot,installTax,observeTax,CONFIG};
