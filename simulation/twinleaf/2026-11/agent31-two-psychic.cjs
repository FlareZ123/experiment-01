'use strict';
// A direct two-Psychic Basic route around the VMAX engine's early tempo gap.
// Only public state, own hand, and an authorized Fog Crystal search.
const path=require('node:path');
const RAPID='Galarian Rapidash V CRE',JET='Dragapult V RCL',CLEF="Lillie's Clefairy ex JTG";
const DRAGO=/^Regidrago V(?:STAR)?$/;
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function energyUnits(names,temple=false){
 return names.reduce((n,name)=>n+(temple?1:['Double Dragon Energy','Double Colorless Energy','Double Turbo Energy'].includes(name)?2:1),0);
}
function projection({name,remaining,units=0,moved=false,fairy=false,prevented=false,reduction=0}){
 if(!fairy||prevented||!(remaining>0))return null;
 const base=name===RAPID?60+30*units:name===JET?60+80*Number(moved):null;
 if(base===null)return null;
 const damage=Math.max(0,base*2-Math.max(0,reduction));
 return {attack:name===RAPID?'Psychic':'Jet Assault',base,damage,lethal:damage>=remaining};
}
function ready({energy,manual,energyHeld,canPivot,active,labyrinth}){
 const missing=Math.max(0,2+Number(labyrinth)-energy);
 return (active||canPivot)&&missing<=1&&(!missing||manual&&energyHeld);
}
function shouldDeploy({turn,dragon,fairy,freeBench,heldEnergy,elixir,itemLock,manual,hasTech,alreadyLethal,labyrinth}){
 return turn<=4&&dragon&&fairy&&freeBench&&heldEnergy&&elixir&&!itemLock&&manual&&!hasTech&&!alreadyLethal&&!labyrinth;
}
function installTwoPsychic(ai,seat,{name}){
 if(![RAPID,JET].includes(name))throw Error('Unknown two-Psychic tech');
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],old=ai.decodeNextAction.bind(ai);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,t,why)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 function fairy(s,p,o){
  return rows(p).some(x=>full(x)===CLEF)&&!['Silent Lab','Path to the Peak'].includes(st(s))&&
   !['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)&&
   ![...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 }
 function targetContext(s,p,o){
  const x=o.active;
  if(!DRAGO.test(pk(x)?.name??''))return null;
  const safe=toolCards(x).every(c=>['Forest Seal Stone','Float Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses'].includes(c.name));
  return {remaining:(pk(x)?.hp??Infinity)+Math.max(0,x.hpBonus??0)-(x.damage??0),
   units:energyUnits(cards(x.energies).map(c=>c.name),st(s)==='Temple of Sinnoh'),
   fairy:fairy(s,p,o)&&!x.noWeaknessNextTurn&&safe,
   prevented:!!x.preventDamageNextTurn,reduction:Math.max(0,Number(x.damageReductionNextTurn)||0)};
 }
 function activeLethal(s,p,o,c){
  if(!c||!c.fairy||c.prevented||s.turn<=1)return false;
  const a=full(p.active),energies=rows(p).reduce((n,x)=>n+nP(x),0);
  let base=0,attack='';
  if(a===CLEF){base=20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length);attack='Full Moon Rondo';}
  if(a==='Shadow Rider Calyrex VMAX CRE'){base=10+30*energies;attack='Max Geist';}
  if(a==='Latias ex SSP'){base=200;attack='Eon Blade';}
  const mult=toolCards(p.active).some(x=>x.name==='Supereffective Glasses')?3:2;
  return !!attack&&base*mult-c.reduction>=c.remaining&&valid(s,new AttackAction(id,attack));
 }
 let turn=-1,moved=false,lastActive=null,lastBench=false,search=false,triedFog=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;moved=false;lastActive=null;lastBench=false;search=false;triedFog=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(search&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    search=false;const c=cards(q.cards).find(x=>x.fullName===name&&q.validate([x],s));
    if(c){audit.push({turn:s.turn,why:'two-psychic-fog-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    // An absent/prized singleton does not justify peeking at hidden information
    // earlier. Delegate the now-authorized search to the ordinary pilot.
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const a=full(p.active),onBench=p.bench.some(x=>full(x)===name);
  if(a===name&&lastActive!==null&&lastActive!==name&&lastBench)moved=true;
  lastActive=a;lastBench=onBench;search=false;
  const ctx=targetContext(s,p,o),labyrinth=st(s).startsWith('Wondrous Labyrinth');
  if(ctx&&s.turn>1&&!activeLethal(s,p,o,ctx)){
   const eligible=[{x:p.active,t:target(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i),active:false}))].filter(r=>full(r.x)===name);
   for(const r of eligible){
    const est=projection({...ctx,name,moved:r.active?moved:true});
    const pivot=r.active||p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,r.t.index));
    if(!est?.lethal||!ready({energy:nP(r.x),manual:manual(s,p),energyHeld:!!hand(p,'Psychic Energy'),canPivot:pivot,active:r.active,labyrinth}))continue;
    const cost=2+Number(labyrinth);
    if(nP(r.x)<cost){const x=play(s,p,'Psychic Energy',r.t,'two-psychic-manual');if(x)return x;}
    else if(r.active){const x=emit(s,new AttackAction(id,est.attack),'two-psychic-attack',{name,...est,target:pk(o.active)?.name,units:ctx.units,moved});if(x)return x;}
    else{const x=emit(s,new RetreatAction(id,r.t.index),'two-psychic-pivot',{name,...est,target:pk(o.active)?.name});if(x)return x;}
   }
  }
  const hasTech=a===name||onBench,slot=free(s,p);
  // Only invest in a new Basic when the extra-attachment route is actually
  // in hand, the public Fairy Zone exists and there is room on the Bench.
  // An existing lethal attacker wins priority. No estimate of hidden Elixir
  // hit or future prize configuration is used.
  if(shouldDeploy({turn:s.turn,dragon:rows(o).some(x=>DRAGO.test(pk(x)?.name??'')),fairy:fairy(s,p,o),freeBench:slot>=0,heldEnergy:!!hand(p,'Psychic Energy'),elixir:!!hand(p,'Max Elixir'),itemLock:!!p.cannotPlayItemCards,manual:manual(s,p),hasTech,alreadyLethal:activeLethal(s,p,o,ctx),labyrinth})){
   const deploy=play(s,p,name,target(SlotType.BENCH,slot),'two-psychic-deploy');if(deploy)return deploy;
   if(!triedFog&&hand(p,'Fog Crystal')){triedFog=true;const x=play(s,p,'Fog Crystal',board,'two-psychic-fog');if(x){search=true;return x;}}
  }
  return old(s);
 };
 return audit;
}
module.exports={RAPID,JET,energyUnits,projection,ready,shouldDeploy,installTwoPsychic};
