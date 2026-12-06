'use strict';
// Preserve an unfunded engine on the bench and turn a forced promotion
// into immediate public-discard denial. Never inspect hidden enemy zones.
const path=require('node:path');
const VMAX='Shadow Rider Calyrex VMAX CRE',GIR='Girafarig LOT';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const psychic=x=>cards(x?.energies).filter(c=>/^(Basic )?Psychic Energy$/.test(c.name)).length;
function shouldPromote({stadium,baseline,baselinePsychic,enemy,enemyDDE,discard,ownPsychic,ownPrizes,enemyPrizes,otherReady,girHP}){
  return stadium==='Dimension Valley'&&baseline===VMAX&&baselinePsychic===0&&
    enemy==='Regidrago VSTAR SIT'&&enemyDDE&&
    discard.filter(n=>n==='Dragapult ex').length===1&&discard.filter(n=>n==='Kyurem').length===1&&
    ownPsychic>=1&&ownPrizes>2&&enemyPrizes>1&&!otherReady&&girHP>0;
}
function installGirafarigPromotion(ai,seat){
  const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
  const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
  const {SlotType,PlayerType}=native('game/store/actions/play-card-action');
  const {GameMessage}=native('game/game-message');
  const {StateUtils}=native('game/store/state-utils');
  const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    const a=old(s);
    if(!p||!o||pk(p.active)||!(q instanceof ChoosePokemonPrompt)||q.message!==GameMessage.CHOOSE_NEW_ACTIVE_POKEMON||
       q.playerType!==PlayerType.BOTTOM_PLAYER||!q.slots.includes(SlotType.BENCH)||
       a?.constructor.name!=='ResolvePromptAction'||a.id!==q.id&&a.promptId!==q.id)return a;
    const b=a.result?.[0];
    if(!p.bench.includes(b)||full(b)!==VMAX)return a;
    const gir=p.bench.find(x=>full(x)===GIR&&q.validate([x],s));
    if(!gir)return a;
    const otherReady=p.bench.some(x=>x!==gir&&x!==b&&pk(x)&&q.validate([x],s)&&
      (full(x)===VMAX&&psychic(x)>=2||full(x)==="Lillie's Clefairy ex JTG"&&psychic(x)>=1||
       psychic(x)>=2));
    const input={stadium:StateUtils.getStadiumCard(s)?.name??'',baseline:full(b),baselinePsychic:psychic(b),
       enemy:full(o.active),enemyDDE:cards(o.active.energies).some(c=>c.name==='Double Dragon Energy'),
       discard:cards(o.discard).map(c=>c.name),ownPsychic:cards(p.hand).filter(c=>/^(Basic )?Psychic Energy$/.test(c.name)).length,
       ownPrizes:p.getPrizeLeft?.(),enemyPrizes:o.getPrizeLeft?.(),otherReady,girHP:(pk(gir)?.hp??0)-(gir.damage??0)};
    if(!shouldPromote(input))return a;
    audit.push({turn:s.turn,why:'girafarig-forced-promotion',...input});
    return new ResolvePromptAction(q.id,[gir]);
  };
  return audit;
}
module.exports={shouldPromote,installGirafarigPromotion};
