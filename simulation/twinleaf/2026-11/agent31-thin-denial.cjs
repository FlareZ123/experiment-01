'use strict';
// A thin board with a held evolution and no immediate draw route should
// convert its live Fog+Energy+Prime into an actual Shadow Mist attack,
// not acquire a third Energy and expose the only Basic to a donk.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',LELE='Tapu Lele-GX GRI';
const DRAW=["Lillie's Determination",'Iono','Forest Seal Stone'];
function shouldThinDenial({turn,active,boardCount,visibleDragoV,dragoFunded,handNames,manual,itemFree,benchTarget,stadium}){
  return turn===2&&active===LELE&&boardCount===1&&visibleDragoV&&!dragoFunded&&
    manual&&itemFree&&benchTarget&&stadium!=='Wondrous Labyrinth Prism Star'&&
    [MAX,'Fog Crystal','Psychic Energy','Prime Catcher'].every(n=>handNames.includes(n))&&
    !DRAW.some(n=>handNames.includes(n));
}
function chooseGustTarget(rows){
  return rows.filter(x=>x.legal).sort((a,b)=>a.energy-b.energy||b.retreat-a.retreat||a.hp-b.hp||a.index-b.index)[0]?.index;
}
function installThinDenial(ai,seat,audit=[]){
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
  const cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const units=x=>cards(x?.energies).reduce((n,c)=>n+(['Double Dragon Energy','Double Colorless Energy','Double Turbo Energy'].includes(c.name)?2:1),0);
  const psy=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai);
  const emit=(s,a,why,extra={})=>{try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'thin-denial-'+why,...extra});return a;}}catch{}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  let active=false,finished=false,pending=null,fogTried=false,primeTried=false;
  function resolve(s,p,o,q){
    if(pending==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      const c=cards(q.cards).find(c=>c.fullName===V&&q.validate([c],s));
      pending=null;if(!c){finished=true;if(q.validate([],s))return new ResolvePromptAction(q.id,[]);return;}
      audit.push({turn:s.turn,why:'thin-denial-fog-search',selected:[c.fullName]});return new ResolvePromptAction(q.id,[c]);
    }
    if(pending==='prime'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
      if(q.playerType===PlayerType.TOP_PLAYER){
        const index=chooseGustTarget(o.bench.map((x,index)=>({index,legal:!!pokemon(x)&&q.validate([x],s),energy:units(x),retreat:pokemon(x)?.retreat?.length??0,hp:pokemon(x)?.hp??999})));
        if(index!==undefined){audit.push({turn:s.turn,why:'thin-denial-gust-target',index,card:full(o.bench[index])});return new ResolvePromptAction(q.id,[o.bench[index]]);}
      }
      if(q.playerType===PlayerType.BOTTOM_PLAYER){
        const x=p.bench.find(x=>full(x)===V&&psy(x)>=1&&q.validate([x],s));
        if(x){pending=null;audit.push({turn:s.turn,why:'thin-denial-promote-v'});return new ResolvePromptAction(q.id,[x]);}
      }
    }
  }
  function root(s,p,o){
    if(finished||s.turn!==2)return;
    const manual=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
    if(!active){
      const names=cards(p.hand).map(c=>c.fullName===MAX?MAX:c.name);
      const drago=rows(o).filter(x=>/^Regidrago V(?:STAR)?$/.test(pokemon(x)?.name??''));
      active=shouldThinDenial({turn:s.turn,active:full(p.active),boardCount:rows(p).length,visibleDragoV:drago.some(x=>pokemon(x)?.name==='Regidrago V'),dragoFunded:drago.some(x=>units(x)>=3),handNames:names,manual,itemFree:!p.cannotPlayItemCards,benchTarget:o.bench.some(x=>pokemon(x)),stadium:StateUtils.getStadiumCard(s)?.name??''});
      if(!active)return;
      audit.push({turn:s.turn,why:'thin-denial-route'});
    }
    if(full(p.active)===V&&psy(p.active)>=1){
      const a=emit(s,new AttackAction(id,'Shadow Mist'),'attack');finished=true;if(a)return a;
    }
    let i=p.bench.findIndex(x=>full(x)===V);
    if(i<0){
      const free=p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
      if(free>=0&&get(p,V)){const a=play(s,p,V,'bench-v',target(SlotType.BENCH,free));if(a)return a;}
      if(!fogTried&&!p.cannotPlayItemCards){fogTried=true;const a=play(s,p,'Fog Crystal','fog');if(a){pending='fog';return a;}}
      finished=true;return;
    }
    if(!psy(p.bench[i])&&manual){const a=play(s,p,'Psychic Energy','fund-v',target(SlotType.BENCH,i));if(a)return a;}
    if(psy(p.bench[i])>=1&&!primeTried&&!p.cannotPlayItemCards){
      primeTried=true;const a=play(s,p,'Prime Catcher','prime');if(a){pending='prime';return a;}
    }
    finished=true;
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,o,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(pending){pending=null;finished=true;}
    return root(s,p,o)||original(s);
  };
  return audit;
}
module.exports={shouldThinDenial,chooseGustTarget,installThinDenial};
