'use strict';
// A pass is not equivalent to a useful defensive position. Only replace a
// native pass at a narrow, actor-visible, free-pivot frontier; no rank/seed.
const path=require('node:path');
const {toolCards}=require('./agent48-control-mobility.cjs');
const MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const SUPPORT_HP={'Crobat V DAA':180,'Eldegoss V RCL':180,'Tapu Lele-GX GRI':170,'Dedenne-GX UNB':160};
function shouldRescue(x){
  const hp=SUPPORT_HP[x.target];
  return x.temple&&x.dragoBench&&x.active===MAX&&x.activeDamage>=220&&
    x.activePsychic<3&&x.activeFree&&x.retreatUnused&&x.clefPsychic>=2&&
    !x.activeAttackLegal&&hp!==undefined&&x.targetEnergy===0&&x.targetTools===0&&
    x.targetDamage<hp&&x.rondoDamage>0&&2*x.rondoDamage>=hp-x.targetDamage;
}
function installRondoPassRescue(ai,seat){
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {RetreatAction,AttackAction}=engine('game/store/actions/game-actions');
  const {GamePhase}=engine('game/store/state/state');
  const {StateUtils}=engine('game/store/state-utils');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
  const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
  const cards=x=>x?.cards??[],energy=x=>cards(x?.energies);
  const psychic=x=>energy(x).filter(c=>c.name==='Psychic Energy').length;
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
  let pivotTurn=-1;
  ai.decodeNextAction=function(s){
    const a=original(s);
    if(a?.constructor.name!=='PassTurnAction'||s.phase!==GamePhase.PLAYER_TURN||
       s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id)return a;
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
    if(!p||!o)return a;
    if(pivotTurn===s.turn&&full(p.active)===CLEF){
      const attack=new AttackAction(id,'Full Moon Rondo');
      if(valid(s,attack)){audit.push({turn:s.turn,why:'rondo-pass-rescue-attack',target:full(o.active)});return attack;}
      return a;
    }
    const stadium=StateUtils.getStadiumCard(s)?.name;
    const idx=p.bench.findIndex(x=>full(x)===CLEF&&psychic(x)>=2);
    if(idx<0)return a;
    const input={temple:stadium==='Temple of Sinnoh',dragoBench:o.bench.some(x=>/^Regidrago V(?:STAR)?$/.test(pokemon(x)?.name??'')),
      active:full(p.active),activeDamage:p.active.damage??0,activePsychic:psychic(p.active),
      activeFree:toolCards(p.active).some(c=>c.name==='Float Stone'),retreatUnused:p.retreatedTurn!==s.turn,
      clefPsychic:psychic(p.bench[idx]),activeAttackLegal:(pokemon(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),
      target:full(o.active),targetEnergy:energy(o.active).length,targetTools:toolCards(o.active).length,targetDamage:o.active.damage??0,
      rondoDamage:20+20*(p.bench.filter(pokemon).length+o.bench.filter(pokemon).length)};
    if(!shouldRescue(input))return a;
    const retreat=new RetreatAction(id,idx);
    if(!valid(s,retreat))return a;
    pivotTurn=s.turn;
    audit.push({turn:s.turn,why:'rondo-pass-rescue-pivot',index:idx,...input});
    return retreat;
  };
  return audit;
}
module.exports={shouldRescue,installRondoPassRescue};
