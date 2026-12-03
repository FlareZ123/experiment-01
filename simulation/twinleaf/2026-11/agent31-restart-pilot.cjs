'use strict';
// Mew ex MEW151: low-hand repeatable draw and free pivot. All choices use
// own visible zones, public opponent board, and native authorized prompts.
const path=require('node:path');
const {controlSeen}=require('./agent48-stall-resilience.cjs');
const {toolCards}=require('./agent48-control-mobility.cjs');
const M='Mew ex MEW',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',LELE='Tapu Lele-GX GRI';
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function restartPlan({turn,hand,deck,control,live,inPlay,held,known,free,engineCount,heldV,heldVMAX,heldFog,liveDraw,energy}){
  if(control||!live||turn>12||deck<5)return null;
  if(inPlay)return hand<3?'restart':null;
  // Don't fill the bench simply to add a Rule Box liability.
  if(turn>6||free<1||liveDraw||hand>3||engineCount>=2&&energy>0)return null;
  if(heldV&&free<2)return null;
  if(held)return 'bench';
  if(!known&&heldFog&&hand<=3&&(engineCount>=1||heldV)&&(!heldVMAX||engineCount||heldV))return 'fog';
  return null;
}
function chooseStarter(basics){
  const priority=[V,'Mimikyu PAL',"Lillie's Clefairy ex JTG",M,'Wobbuffet PHF','Mimikyu GRI','Girafarig LOT','Latias ex SSP',LELE];
  return priority.map(n=>basics.find(c=>c.fullName===n)).find(Boolean)??basics[0];
}
function installRestartPilot(ai,seat){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {UseAbilityAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {SuperType,Stage}=engine('game/store/card/card-types');
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai),audit=[];
  const pokemon=x=>x?.getPokemonCard?.(),full=x=>pokemon(x)?.fullName;
  const cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const get=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
  const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const free=p=>p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
  const countFree=p=>p.bench.filter(x=>!pokemon(x)&&!cards(x).length).length;
  const canSupport=(s,p)=>s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
  const live=(s,p,o)=>!['Path to the Peak','Silent Lab'].includes(StateUtils.getStadiumCard(s)?.name??'')&&
    !['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pokemon(o.active)?.name)&&pokemon(p.active)?.name!=='Klefki'&&
    ![...rows(p),...rows(o)].some(x=>pokemon(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
  const emit=(s,a,why,extra={})=>{try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,why:'restart-'+why,...extra});return a;}}catch{}};
  const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),t),why,{card:c.fullName});};
  let turn=-1,pending=false,attempted=false,used=false;
  function choose(s,p,q){
    if(q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.options.min>=1){
      const bs=cards(p.hand).filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
      if(bs.some(c=>c.fullName===M)){
        const active=chooseStarter(bs),choice=[active,...bs.filter(c=>c!==active&&c.fullName===V)].slice(0,q.options.max);
        if(q.validate(choice,s)){audit.push({turn:s.turn,why:'restart-start',active:active.fullName,bench:choice.slice(1).map(c=>c.fullName)});return new ResolvePromptAction(q.id,choice);}
      }
    }
    if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
      pending=false;
      const chosen=[M,V,'Psychic Energy'].map(n=>cards(q.cards).find(c=>(c.fullName===n||c.name===n)&&q.validate([c],s))).find(Boolean);
      if(chosen){audit.push({turn:s.turn,why:'restart-fog-search',selected:[chosen.fullName]});return new ResolvePromptAction(q.id,[chosen]);}
      if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
    }
  }
  function root(s,p,o){
    const own=rows(p),inPlay=own.find(x=>full(x)===M),held=!!get(p,M),known=held||[...cards(p.discard),...cards(p.lostzone)].some(c=>c.fullName===M);
    const liveDraw=canSupport(s,p)&&(cards(p.hand).some(c=>["Lillie's Determination",'Iono','Arven','Raihan'].includes(c.name))||!!get(p,LELE));
    const plan=restartPlan({turn:s.turn,hand:cards(p.hand).length,deck:cards(p.deck).length,control:controlSeen(s,p),live:live(s,p,o),inPlay:!!inPlay,held,known,free:countFree(p),engineCount:own.filter(x=>[V,MAX].includes(full(x))).length,heldV:!!get(p,V),heldVMAX:!!get(p,MAX),heldFog:!!get(p,'Fog Crystal')&&!p.cannotPlayItemCards,liveDraw,energy:cards(p.hand).filter(c=>c.name==='Psychic Energy').length});
    if(plan==='restart'&&!used){
      used=true;
      const t=inPlay===p.active?target(SlotType.ACTIVE):target(SlotType.BENCH,p.bench.indexOf(inPlay));
      return emit(s,new UseAbilityAction(id,'Restart',t),'ability',{hand:cards(p.hand).length});
    }
    if(plan==='bench'){
      if(get(p,V)&&countFree(p)>=2){
        const a=play(s,p,V,'bench-engine',target(SlotType.BENCH,free(p)));if(a)return a;
      }
      return play(s,p,M,'bench',target(SlotType.BENCH,free(p)));
    }
    if(plan==='fog'&&!attempted){
      attempted=true;
      const a=play(s,p,'Fog Crystal','fog');if(a){pending=true;return a;}
    }
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return choose(s,p,q)||original(s);
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    if(turn!==s.turn){turn=s.turn;pending=false;attempted=false;used=false;}
    if(pending)pending=false;
    return root(s,p,o)||original(s);
  };
  return audit;
}
module.exports={restartPlan,chooseStarter,installRestartPilot};
