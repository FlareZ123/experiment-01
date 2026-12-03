'use strict';
// Preserve an exit from the one-shot GX attacker before lower policies
// occupy its Tool slot. No retreat or attack is forced by this overlay.
const path=require('node:path');
const TREV='Trevenant & Dusknoir-GX SMP',MAX='Shadow Rider Calyrex VMAX CRE';
function preferExitTool({visibleDrago,active,toolFree,floatHeld,retreatCost,activeEnergy,activePsychic,benchMaxPsychic,valley,latias,jammer,tower}) {
  return visibleDrago&&active===TREV&&toolFree&&floatHeld&&retreatCost>activeEnergy&&activePsychic<=1&&
    benchMaxPsychic.some(n=>n>=(valley?2:3))&&!latias&&!jammer&&!tower;
}
function installExitToolPriority(ai,seat,audit=[]){
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {GamePhase}=engine('game/store/state/state');
  const {StateUtils}=engine('game/store/state-utils');
  const {toolCards}=require('./agent48-control-mobility.cjs');
  const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
  const cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const psy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai);
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
    if(!p||!o||s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    const st=StateUtils.getStadiumCard(s)?.name??'',held=cards(p.hand).find(c=>c.name==='Float Stone');
    const es=cards(p.active.energies);
    const retreatCost=pokemon(p.active)?.retreat?.length??0;
    const benchMaxPsychic=p.bench.filter(x=>full(x)===MAX).map(psy);
    const valley=st==='Dimension Valley'||(p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&cards(p.hand).some(c=>c.name==='Dimension Valley'));
    if(preferExitTool({visibleDrago:rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pokemon(x)?.name??'')),active:full(p.active),toolFree:!toolCards(p.active).length,floatHeld:!!held,retreatCost,activeEnergy:es.length,activePsychic:psy(p.active),benchMaxPsychic,valley,latias:rows(p).some(x=>full(x)==='Latias ex SSP'),jammer:toolCards(o.active).some(c=>c.name==='Tool Jammer'),tower:st==='Jamming Tower'})){
      const a=new PlayCardAction(id,p.hand.cards.indexOf(held),{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0});
      try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'exit-tool-active-float',active:full(p.active),retreatCost,activePsychic:psy(p.active),benchMaxPsychic,valley});return a;}}catch{}
    }
    return original(s);
  };
  return audit;
}
module.exports={preferExitTool,installExitToolPriority};
