'use strict';
// Research-owned opt-in interventions, no rank, seed, opponent hand/deck reads.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
const psychic=x=>cards(x?.energies).filter(c=>/^(Basic )?Psychic Energy$/.test(c.name)).length;
const BASIC=/^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
function benchCore({turn,heldV,coreCount,freeSlots,action,optionalBasic}){
  return turn<=4&&heldV&&coreCount===0&&freeSlots>0&&
    (['PassTurnAction','AttackAction'].includes(action)||(freeSlots===1&&optionalBasic));
}
function evolveCore({turn,heldMax,hasMax,eligible,action}){
  return turn<=6&&heldMax&&!hasMax&&eligible&&['PassTurnAction','AttackAction'].includes(action);
}
function preferPressure({visibleBasic,visibleSpecial,visibleDrago,remaining,prevented,freePivot,damage}){
  // Absence of visible Special Energy alone is not proof of its absence.
  // Require positive basic-energy evidence and a materially stronger attack.
  return visibleBasic>=2&&!visibleSpecial&&!visibleDrago&&remaining>30&&
    !prevented&&freePivot&&damage>=60;
}
function installCommonLossRescue(ai,seat,mode){
  if(mode==='wallFrontier')return require('./agent45-wall-frontier.cjs').installWallFrontier(ai,seat);
  if(['leleTax-retreat','leleTax-penny'].includes(mode))return require('./agent45-lele-tax.cjs').installLeleTax(ai,seat,mode.split('-')[1]);
  if(mode==='girafarigPromotion')return require('./agent45-girafarig-promotion.cjs').installGirafarigPromotion(ai,seat);
  if(mode==='templePass')return require('./agent45-pass-temple.cjs').installPassTemple(ai,seat);
  if(mode==='boardInsurance')return require('./agent45-board-insurance.cjs').installBoardInsurance(ai,seat);
  if(!['engine','pressure','combined'].includes(mode))throw Error('unknown common-loss mode');
  const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
  const {GamePhase}=native('game/store/state/state');
  const {SuperType,Stage}=native('game/store/card/card-types');
  const {StateUtils}=native('game/store/state-utils');
  const {toolCards}=require('./agent48-control-mobility.cjs');
  const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
  const tgt=(slot,index)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
  const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
  let pivot=null;
  ai.decodeNextAction=function(s){
    if(s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id)return old(s);
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
    if(!p||!o)return old(s);
    const a=old(s),kind=a?.constructor.name,h=cards(p.hand),own=rows(p),enemy=rows(o);
    const stadium=StateUtils.getStadiumCard(s)?.name??'';
    const slots=p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(stadium==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
    if(mode!=='pressure'){
      const v=h.findIndex(c=>c.fullName===V),max=h.findIndex(c=>c.fullName===MAX);
      const proposed=kind==='PlayCardAction'?h[a.handIndex]:null;
      const optionalBasic=proposed?.stage===Stage.BASIC&&proposed.fullName!==V&&a.target?.slot===SlotType.BENCH;
      if(benchCore({turn:s.turn,heldV:v>=0,coreCount:own.filter(x=>[V,MAX].includes(full(x))).length,freeSlots:slots.length,action:kind,optionalBasic})){
        const b=emit(s,new PlayCardAction(id,v,tgt(SlotType.BENCH,slots[0].i)),'establish-held-core',{replaced:kind,proposed:proposed?.fullName??null});if(b)return b;
      }
      const mature=p.bench.map((x,i)=>({x,i})).filter(({x})=>full(x)===V&&x.pokemonPlayedTurn<s.turn&&!x.cannotEvolveNextTurn);
      if(evolveCore({turn:s.turn,heldMax:max>=0,hasMax:own.some(x=>full(x)===MAX),eligible:mature.length>0,action:kind})&&p.canEvolve!==false&&!p.cannotEvolvePokemonCards){
        for(const {i} of mature){const b=emit(s,new PlayCardAction(id,max,tgt(SlotType.BENCH,i)),'evolve-held-core',{replaced:kind,index:i});if(b)return b;}
      }
    }
    if(mode==='engine')return a;
    if(pivot&&pivot.turn===s.turn&&full(p.active)===pivot.name){
      const b=emit(s,new AttackAction(id,pivot.attack),'converted-pressure-attack',{attack:pivot.attack});
      pivot=null;if(b)return b;
    }else if(pivot&&pivot.turn!==s.turn)pivot=null;
    if(kind!=='AttackAction'||a.attackName!=='Shadow Mist'||full(p.active)!==V)return a;
    const knownEnergy=[...enemy.flatMap(x=>cards(x.energies)),...cards(o.discard).filter(c=>c.superType===SuperType.ENERGY)];
    const remaining=(pk(o.active)?.hp??0)+(o.active?.hpBonus??0)-(o.active?.damage??0);
    // Keep Mist against dragons even before DDE is public; no opponent-list knowledge.
    const visibleDrago=enemy.some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''))||cards(o.discard).some(c=>/^Regidrago V(?:STAR)?$/.test(c.name??''));
    const visibleSpecial=knownEnergy.some(c=>!BASIC.test(c.name)),visibleBasic=knownEnergy.filter(c=>BASIC.test(c.name)).length;
    const prevented=!!o.active?.preventDamageNextTurn||Number(o.active?.damageReductionNextTurn)>0||
      !!pk(o.active)?.powers?.length||toolCards(o.active).length>0;
    // Explicit zero retreat or unsuppressed Float Stone only. No sacrifice of fuel.
    const freePivot=p.retreatedTurn!==s.turn&&((pk(p.active)?.retreat?.length===0)||
      (stadium!=='Jamming Tower'&&!(p.stadiumAndToolHaveNoEffectTurnsRemaining>0)&&toolCards(p.active).some(c=>c.name==='Float Stone')));
    if(stadium.startsWith('Wondrous Labyrinth'))return a;
    const discount=stadium==='Dimension Valley'?1:0;
    const choices=p.bench.map((x,i)=>{
      const name=full(x),n=psychic(x),attack=name===CLEF?'Full Moon Rondo':name===MAX?'Max Geist':null;
      const damage=name===CLEF?20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length):name===MAX?10+30*own.reduce((sum,y)=>sum+psychic(y),0):0;
      const need=name===CLEF?2-discount:3-discount;
      return {i,name,attack,damage,ready:!!attack&&n>=need};
    }).filter(x=>x.ready&&preferPressure({visibleBasic,visibleSpecial,visibleDrago,remaining,prevented,freePivot,damage:x.damage}))
      .sort((a,b)=>b.damage-a.damage||a.i-b.i);
    for(const x of choices){
      const b=emit(s,new RetreatAction(id,x.i),'convert-mist-to-pressure',{...x,visibleBasic,visibleSpecial,remaining});
      if(b){pivot={turn:s.turn,name:x.name,attack:x.attack};return b;}
    }
    return a;
  };
  return audit;
}
module.exports={benchCore,evolveCore,preferPressure,installCommonLossRescue};
